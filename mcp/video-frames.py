#!/usr/bin/env python3
"""Inspect selected frames or stream/audio metadata from a project-local MP4 without following path symlinks."""

import base64
from contextlib import contextmanager
import hashlib
import json
import math
import os
import re
import resource
import signal
import stat
import subprocess
import sys
import tempfile

MAX_LOG = 4 * 1024 * 1024
MAX_IMAGE_BYTES = 12 * 1024 * 1024
IMAGE_LIMIT_ERROR = 'Selected images exceed the 12 MiB output limit; reduce max_dimension or frame count.'
MAX_CHILD_FILE = 16 * 1024 * 1024
SILENCE_THRESHOLD_DB = -50
SILENCE_MIN_DURATION_SECONDS = 0.5


def limit_child_files():
    resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_CHILD_FILE, MAX_CHILD_FILE))


def media_command(command, fd, scratch, *, image_output=False):
    # Bound both captured streams and each generated file without buffering untrusted logs in memory.
    with tempfile.TemporaryFile(dir=scratch) as output, tempfile.TemporaryFile(dir=scratch) as errors:
        result = subprocess.run(command, stdin=subprocess.DEVNULL, stdout=output, stderr=errors,
                                pass_fds=(fd,), timeout=60, check=False, preexec_fn=limit_child_files)
        output.seek(0)
        errors.seek(0)
        stdout, stderr = output.read(MAX_LOG + 1), errors.read(MAX_LOG + 1)
        if len(stdout) > MAX_LOG or len(stderr) > MAX_LOG:
            raise ValueError('Media inspection log limit exceeded.')
        if image_output and result.returncode == -signal.SIGXFSZ:
            raise ValueError(IMAGE_LIMIT_ERROR)
        if result.returncode:
            raise ValueError(f'Media inspection failed (exit {result.returncode}): {stderr.decode(errors="replace")[-1500:]}')
        return stdout.decode(errors='replace'), stderr.decode(errors='replace')


def media_binaries():
    ffmpeg = os.environ.get('FFMPEG_PATH') or 'ffmpeg'
    ffprobe = os.environ.get('FFPROBE_PATH') or re.sub(r'ffmpeg$', 'ffprobe', ffmpeg)
    return ffmpeg, ffprobe


def _opt_int(value):
    if value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _opt_float(value):
    if value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None


@contextmanager
def open_project_mp4(root, video, *, hash_source=True):
    if os.name != 'posix' or not hasattr(os, 'O_NOFOLLOW') or not hasattr(os, 'O_DIRECTORY') or not os.path.isdir('/dev/fd'):
        raise ValueError('Saved-video inspection requires POSIX openat and /dev/fd support.')
    if not video or '\x00' in video:
        raise ValueError('video must be a project-local MP4 path.')
    if '..' in video.split(os.sep):
        raise ValueError('video path must not contain .. components.')
    root = os.path.realpath(root)
    if os.path.isabs(video):
        requested = os.path.abspath(video)
        ancestor = os.path.dirname(requested)
        root_alias = None
        # Only resolve ancestors to identify a project-root alias. Pick the
        # outermost match so an internal symlink back to root remains in the
        # relative suffix and is rejected by the no-follow walk below.
        while True:
            if os.path.realpath(ancestor) == root:
                root_alias = ancestor
            parent = os.path.dirname(ancestor)
            if parent == ancestor:
                break
            ancestor = parent
        if root_alias is None:
            raise ValueError('video must be inside the project.')
        path = os.path.join(root, os.path.relpath(requested, root_alias))
    else:
        path = os.path.abspath(os.path.join(root, video))
    relative = os.path.relpath(path, root)
    if relative == '.' or relative == '..' or relative.startswith('..' + os.sep) or os.path.isabs(relative):
        raise ValueError('video must be inside the project.')
    if os.path.splitext(path)[1].lower() != '.mp4':
        raise ValueError('video must be an MP4 file.')
    opened = []
    try:
        # openat on every component prevents a concurrent parent-directory symlink swap from escaping the project.
        directory = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        opened.append(directory)
        original_root = os.fstat(directory)
        parts = relative.split(os.sep)
        for part in parts[:-1]:
            directory = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=directory)
            opened.append(directory)
        fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
        opened.append(fd)
        before = os.fstat(fd)
        if not stat.S_ISREG(before.st_mode):
            raise ValueError('video must be a regular MP4 file.')
        sha256 = None
        if hash_source:
            digest = hashlib.sha256()
            with os.fdopen(os.dup(fd), 'rb') as source:
                for chunk in iter(lambda: source.read(1024 * 1024), b''):
                    digest.update(chunk)
            os.lseek(fd, 0, os.SEEK_SET)
            sha256 = digest.hexdigest()
        yield fd, path, before, sha256
        after = os.fstat(fd)
        if (after.st_size, after.st_mtime_ns, after.st_ctime_ns) != (before.st_size, before.st_mtime_ns, before.st_ctime_ns):
            raise ValueError('video changed during inspection.')
        # Reopen the current root first: walking only the original root descriptor
        # would miss replacement of the directory named by the reported path.
        verify_directory = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        opened.append(verify_directory)
        verify_root = os.fstat(verify_directory)
        if (verify_root.st_dev, verify_root.st_ino) != (original_root.st_dev, original_root.st_ino):
            raise ValueError('project root changed during inspection.')
        # Walk from that verified root without following symlinks, then ensure
        # the reported path still identifies the file read by the decoder.
        for part in parts[:-1]:
            verify_directory = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=verify_directory)
            opened.append(verify_directory)
        verify_fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=verify_directory)
        opened.append(verify_fd)
        verified = os.fstat(verify_fd)
        if (verified.st_dev, verified.st_ino) != (before.st_dev, before.st_ino):
            raise ValueError('video path changed during inspection.')
    except OSError as error:
        raise ValueError(f'Cannot open project-local MP4 without following symlinks: {error.strerror}') from error
    finally:
        for fd in reversed(opened):
            os.close(fd)


def inspect(root, video, frames, max_dimension, scratch):
    if not isinstance(frames, list) or not 1 <= len(frames) <= 8 or any(type(n) is not int or n < 0 or n > 1_000_000 for n in frames):
        raise ValueError('frames must contain 1–8 integers from 0 to 1000000.')
    if type(max_dimension) is not int or max_dimension < 64:
        raise ValueError('max_dimension must be an integer of at least 64.')
    frames = sorted(set(frames))
    ffmpeg, ffprobe = media_binaries()
    input_options = ['-protocol_whitelist', 'file,pipe', '-f', 'mov', '-enable_drefs', '0']
    with open_project_mp4(root, video) as (fd, path, before, sha256):
        descriptor_path = f'/dev/fd/{fd}'
        stdout, _ = media_command([ffprobe, '-v', 'error', *input_options, '-select_streams', 'v:0', '-show_entries',
                                   'stream=width,height,avg_frame_rate', '-of', 'json', descriptor_path], fd, scratch)
        streams = json.loads(stdout).get('streams', [])
        if not streams or not streams[0].get('width') or not streams[0].get('height'):
            raise ValueError('No video stream found.')
        stream = streams[0]
        scale = f',scale={max_dimension}:{max_dimension}:force_original_aspect_ratio=decrease' if max_dimension < max(stream['width'], stream['height']) else ''
        os.lseek(fd, 0, os.SEEK_SET)
        with tempfile.TemporaryDirectory(prefix='decoded-', dir=scratch) as directory:
            select = '+'.join(f'eq(n\\,{frame})' for frame in frames)
            _, stderr = media_command([ffmpeg, '-hide_banner', '-nostdin', '-v', 'info', *input_options, '-copyts', '-i', descriptor_path,
                                       '-map', '0:v:0', '-an', '-sn', '-dn', '-vf',
                                       f'select={select},showinfo{scale}',
                                       '-vsync', '0', '-frames:v', str(len(frames)), os.path.join(directory, 'frame-%03d.png')], fd, scratch,
                                      image_output=True)
            times = re.findall(r'\bn:\s*\d+\s+pts:\s*(?:-?\d+|NOPTS)\s+pts_time:\s*([-+\d.eE]+|N/A)', stderr)
            if len(times) != len(frames):
                raise ValueError('One or more requested frames were not decoded, or their timestamps could not be read.')
            images, total = [], 0
            for index, (frame, timestamp) in enumerate(zip(frames, times), start=1):
                with open(os.path.join(directory, f'frame-{index:03}.png'), 'rb') as image:
                    data = image.read(MAX_IMAGE_BYTES + 1)
                total += len(data)
                if total > MAX_IMAGE_BYTES:
                    raise ValueError(IMAGE_LIMIT_ERROR)
                images.append({'frame': frame, 'timestampSeconds': None if timestamp == 'N/A' else float(timestamp),
                               'data': base64.b64encode(data).decode('ascii')})
        result = {'source': {'path': path, 'sha256': sha256, 'bytes': before.st_size,
                             'width': stream['width'], 'height': stream['height'], 'averageFrameRate': stream.get('avg_frame_rate')}, 'images': images}
    return result


def parse_volumedetect(stderr):
    samples = re.findall(r'\bn_samples:\s*(\d+)', stderr)
    means = re.findall(r'\bmean_volume:\s*([-+\d.eE]+|[-+]?inf)\s*dB', stderr, flags=re.IGNORECASE)
    maxes = re.findall(r'\bmax_volume:\s*([-+\d.eE]+|[-+]?inf)\s*dB', stderr, flags=re.IGNORECASE)
    integrated = re.search(r'Integrated loudness:\s*I:\s*(\S+)\s+LUFS', stderr)
    true_peak = re.search(r'True peak:\s*Peak:\s*(\S+)\s+dBFS', stderr)
    return {
        'integratedLufs': _opt_float(integrated[1]) if integrated else None,
        'truePeakDbtp': _opt_float(true_peak[1]) if true_peak else None,
        'meanVolumeDb': _opt_float(means[-1]) if means else None,
        'maxVolumeDb': _opt_float(maxes[-1]) if maxes else None,
        'samples': int(samples[-1]) if samples else None,
    }


def parse_silencedetect(stderr, duration_seconds):
    segments = []
    for line in stderr.splitlines():
        start_match = re.search(r'\bsilence_start:\s*([-+\d.eE]+)', line)
        end_match = re.search(r'\bsilence_end:\s*([-+\d.eE]+)\s*\|\s*silence_duration:\s*([-+\d.eE]+)', line)
        if start_match:
            start = _opt_float(start_match.group(1))
            if start is not None:
                segments.append({'startSeconds': round(start, 6), 'endSeconds': None, 'durationSeconds': None})
        elif end_match and segments and segments[-1]['endSeconds'] is None:
            end = _opt_float(end_match.group(1))
            dur = _opt_float(end_match.group(2))
            if end is not None and dur is not None:
                segments[-1]['endSeconds'] = round(end, 6)
                segments[-1]['durationSeconds'] = round(dur, 6)
    for segment in segments:
        if segment['endSeconds'] is None and duration_seconds is not None and duration_seconds >= segment['startSeconds']:
            segment['endSeconds'] = round(duration_seconds, 6)
            segment['durationSeconds'] = round(max(0.0, duration_seconds - segment['startSeconds']), 6)
    return segments


def inspect_media_info(root, video, scratch):
    ffmpeg, ffprobe = media_binaries()
    input_options = ['-protocol_whitelist', 'file,pipe', '-f', 'mov', '-enable_drefs', '0']
    with open_project_mp4(root, video) as (fd, path, before, sha256):
        descriptor_path = f'/dev/fd/{fd}'
        stdout, _ = media_command([ffprobe, '-v', 'error', *input_options, '-show_format', '-show_streams',
                                   '-of', 'json', descriptor_path], fd, scratch)
        probed = json.loads(stdout)
        fmt = probed.get('format') or {}
        streams = probed.get('streams') or []
        vstream = next((stream for stream in streams if stream.get('codec_type') == 'video'), None)
        astream = next((stream for stream in streams if stream.get('codec_type') == 'audio'), None)
        if not vstream and not astream:
            raise ValueError('No video or audio stream found.')
        format_duration = _opt_float(fmt.get('duration'))
        video_info = None
        if vstream:
            video_info = {
                'codec': vstream.get('codec_name'),
                'width': _opt_int(vstream.get('width')),
                'height': _opt_int(vstream.get('height')),
                'frames': _opt_int(vstream.get('nb_frames')),
                'averageFrameRate': vstream.get('avg_frame_rate'),
                'durationSeconds': _opt_float(vstream.get('duration')) if vstream.get('duration') is not None else format_duration,
            }
        if astream:
            audio_duration = _opt_float(astream.get('duration')) if astream.get('duration') is not None else format_duration
            os.lseek(fd, 0, os.SEEK_SET)
            _, stderr = media_command([
                ffmpeg, '-hide_banner', '-nostdin', '-v', 'info', *input_options, '-i', descriptor_path,
                '-map', '0:a:0', '-vn', '-sn', '-dn',
                '-af', f'ebur128=peak=true:framelog=verbose,volumedetect,silencedetect=noise={SILENCE_THRESHOLD_DB}dB:d={SILENCE_MIN_DURATION_SECONDS}',
                '-f', 'null', '-',
            ], fd, scratch)
            audio_info = {
                'present': True,
                'codec': astream.get('codec_name'),
                'channels': _opt_int(astream.get('channels')),
                'channelLayout': astream.get('channel_layout'),
                'sampleRate': _opt_int(astream.get('sample_rate')),
                'frames': _opt_int(astream.get('nb_frames')),
                'durationSeconds': audio_duration,
                'loudness': parse_volumedetect(stderr),
                'silence': {
                    'thresholdDb': SILENCE_THRESHOLD_DB,
                    'minDurationSeconds': SILENCE_MIN_DURATION_SECONDS,
                    'segments': parse_silencedetect(stderr, audio_duration),
                },
            }
        else:
            audio_info = {
                'present': False,
                'codec': None,
                'channels': None,
                'channelLayout': None,
                'sampleRate': None,
                'frames': None,
                'durationSeconds': None,
                'loudness': None,
                'silence': None,
            }
        result = {
            'source': {
                'path': path,
                'sha256': sha256,
                'bytes': before.st_size,
                'durationSeconds': format_duration,
            },
            'video': video_info,
            'audio': audio_info,
        }
    return result


if __name__ == '__main__':
    try:
        if len(sys.argv) >= 2 and sys.argv[1] == '--media-info':
            result = inspect_media_info(sys.argv[2], sys.argv[3], sys.argv[4])
        elif len(sys.argv) >= 2 and sys.argv[1] == '--resolve-path':
            with open_project_mp4(sys.argv[2], sys.argv[3], hash_source=False) as (_, path, _, _):
                result = path
        else:
            result = inspect(sys.argv[1], sys.argv[2], json.loads(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
        print(json.dumps(result, allow_nan=False))
    except (ValueError, OSError, subprocess.SubprocessError, IndexError, json.JSONDecodeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
