"""Cut a project-local PNG sheet by alpha and inspect the pieces over a plate."""
import argparse
from contextlib import suppress
from collections import deque
import hashlib
import json
import math
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile

from audio_guard import (_is_within_entity, authorize_destination, ensure_safe_dir,
                         is_engine_project, open_in_dir, reject_engine_generated_asset_read)

ENGINE = str(Path(__file__).resolve().parents[2])
FFMPEG = os.environ.get('FFMPEG_PATH') or 'ffmpeg'
PNG_HEADER = b'\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR'
MAX_BYTES = 64 * 1024 * 1024


def ffmpeg(args, data, operation):
    try:
        return subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', *args],
                              input=data, capture_output=True, check=True, timeout=45).stdout
    except FileNotFoundError:
        raise ValueError('FFmpeg was not found. Install it or set FFMPEG_PATH.') from None
    except subprocess.TimeoutExpired:
        raise ValueError(f'FFmpeg timed out while trying to {operation}.') from None
    except subprocess.CalledProcessError:
        raise ValueError(f'Could not {operation}.') from None


def load_png(project, relative):
    path = Path(relative)
    if (path.is_absolute() or '..' in path.parts or '\\' in relative
            or path.suffix.lower() != '.png'):
        raise ValueError('Use a project-relative PNG path without traversal.')
    folder = project / path.parent
    authorize_destination(ENGINE, project, folder, category='assets')
    allow_engine = is_engine_project(ENGINE, project)
    file = folder / path.name
    if not _is_within_entity(project, file):
        raise ValueError('PNG must stay inside the project.')
    reject_engine_generated_asset_read(ENGINE, file, allow_engine)
    with open_in_dir(folder, path.name, engine=ENGINE, allow_engine=allow_engine, category='assets') as source:
        data = source.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or len(data) < 24 or not data.startswith(PNG_HEADER):
        raise ValueError('Expected a standard PNG no larger than 64 MiB.')
    width, height = struct.unpack_from('>II', data, 16)
    if not (0 < width * height <= 16_777_216):
        raise ValueError('PNG must have 1–16,777,216 pixels.')
    rgba = ffmpeg(['-f', 'png_pipe', '-i', 'pipe:0', '-frames:v', '1',
                   '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], data, f'decode PNG "{relative}"')
    if len(rgba) != width * height * 4:
        raise ValueError('Could not decode the PNG at its advertised dimensions.')
    return width, height, rgba, hashlib.sha256(data).hexdigest()


def components(mask, width, height, min_pixels):
    """4-connected alpha islands. Mark each pixel on insertion so it's visited once."""
    boxes = []
    for index in range(len(mask)):
        if not mask[index]:
            continue
        mask[index] = 0
        queue = deque([index])
        left, top = index % width, index // width
        right, bottom = left + 1, top + 1
        count = 0
        while queue:
            i = queue.popleft()
            y, x = divmod(i, width)
            count += 1
            left, top = min(left, x), min(top, y)
            right, bottom = max(right, x + 1), max(bottom, y + 1)
            for neighbor in (i - 1 if x else -1, i + 1 if x + 1 < width else -1,
                             i - width if y else -1, i + width if y + 1 < height else -1):
                if neighbor >= 0 and mask[neighbor]:
                    mask[neighbor] = 0
                    queue.append(neighbor)
        if count >= min_pixels:
            boxes.append(((0, 0, width, height), (left, top, right, bottom)))
            if len(boxes) > 64:
                raise ValueError('More than 64 alpha islands. Use --grid or raise --min-pixels.')
    return sorted(boxes, key=lambda pair: (pair[1][1], pair[1][0]))


def grid_boxes(mask, width, height, columns, rows, min_pixels):
    for row in range(rows):
        top, bottom = height * row // rows, height * (row + 1) // rows
        for column in range(columns):
            left, right = width * column // columns, width * (column + 1) // columns
            x_min, y_min, x_max, y_max, count = right, bottom, left, top, 0
            for y in range(top, bottom):
                line = mask[y * width + left:y * width + right]
                first = line.find(1)
                if first >= 0:
                    x_min, y_min = min(x_min, left + first), min(y_min, y)
                    x_max, y_max = max(x_max, left + line.rfind(1) + 1), y + 1
                    count += line.count(1)
            if count >= min_pixels:
                yield (left, top, right, bottom), (x_min, y_min, x_max, y_max)


def crop(rgba, stride, box):
    left, top, right, bottom = box
    return b''.join(rgba[4 * (y * stride + left):4 * (y * stride + right)] for y in range(top, bottom))


def cuts_soft_edge(alpha, width, height, left, top, right, bottom):
    def crosses(start, stop, offset):
        return any(alpha[i] and alpha[i + offset]
                   and (alpha[i] < 255 or alpha[i + offset] < 255) for i in range(start, stop))

    if top and crosses(top * width + left, top * width + right, -width):
        return True
    if bottom < height and crosses((bottom - 1) * width + left, (bottom - 1) * width + right, width):
        return True
    return any(
        (left and crosses(y * width + left, y * width + left + 1, -1))
        or (right < width and crosses(y * width + right - 1, y * width + right, 1))
        for y in range(top, bottom)
    )


def encode(width, height, rgba):
    return ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{width}x{height}', '-i', 'pipe:0',
                   '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', 'pipe:1'], rgba, 'encode the output PNG')


def sample(src, width, height, x, y):
    offset = (y * width + x) * 4
    return src[offset:offset + 4] if 0 <= x < width and 0 <= y < height else b'\0\0\0\0'


def thumbnails(pieces, side, plate=None):
    """Preserve the relative sizes of all pieces. Align center and ground line."""
    size = max(max(w, h) for w, h, _ in pieces) / (side * .78)
    results = []
    for width, height, rgba in pieces:
        thumb = bytearray()
        for y in range(side):
            for x in range(side):
                r, g, b, a = sample(rgba, width, height, math.floor((x - side / 2) * size + width / 2),
                                    math.floor((y - side * .90) * size + height))
                if plate:
                    pw, ph, src = plate
                    edge = min(pw, ph)
                    bg = sample(src, pw, ph, (pw - edge) // 2 + x * edge // side,
                                (ph - edge) // 2 + y * edge // side)
                else:
                    bg = (0, 0, 0, 255)
                thumb.extend((int((r * a + bg[0] * (255 - a)) / 255),
                              int((g * a + bg[1] * (255 - a)) / 255),
                              int((b * a + bg[2] * (255 - a)) / 255), 255 if plate else a))
        results.append(thumb)
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path)
    parser.add_argument('sheet')
    parser.add_argument('output', help='new folder below public/assets/host/')
    parser.add_argument('--grid', help='columns x rows, for example 4x2')
    parser.add_argument('--background', help='project-relative PNG for preview.png')
    parser.add_argument('--alpha', type=int, default=48)
    parser.add_argument('--min-pixels', type=int, default=32)
    parser.add_argument('--padding', type=int, default=2)
    args = parser.parse_args()
    project = args.project.resolve(strict=True)
    host = project / 'public/assets/host'
    output = Path(args.output)
    if (output.is_absolute() or not output.parts or '..' in output.parts or '\\' in args.output
            or not 0 < args.alpha <= 255 or args.min_pixels < 1 or not 0 <= args.padding <= 32):
        parser.error('Use a new relative host folder, alpha 1–255, positive min-pixels, and padding 0–32.')
    target = host / output
    authorize_destination(ENGINE, project, target, category='assets')
    if target.exists():
        raise ValueError(f'Output already exists: {target}')
    width, height, rgba, digest = load_png(project, args.sheet)
    alpha = rgba[3::4]
    table = bytes(int(i >= args.alpha) for i in range(256))
    mask = bytearray(alpha.translate(table))
    if all(mask):
        raise ValueError('Sheet has no transparent pixels at the chosen alpha threshold.')
    if args.grid is not None:
        try:
            columns, rows = (int(value) for value in args.grid.split('x'))
        except ValueError:
            raise ValueError('Use --grid CxR, for example --grid 4x2.') from None
        if not (0 < columns <= width and 0 < rows <= height and columns * rows <= 64):
            raise ValueError('Use a nonempty grid of at most 64 cells.')
        boxes = list(grid_boxes(mask, width, height, columns, rows, args.min_pixels))
    else:
        boxes = components(mask, width, height, args.min_pixels)
    if not boxes:
        raise ValueError('No alpha regions found.')
    if args.background:
        plate = load_png(project, args.background)[:3]
    else:
        plate = (2, 2, bytes([61, 68, 78, 255, 103, 114, 124, 255] * 2))
    manifest = {'source': args.sheet, 'sha256': digest, 'width': width, 'height': height,
                'alpha': args.alpha, 'pieces': [], 'similar': []}
    pieces = []
    parent = ensure_safe_dir(ENGINE, project, target.parent, category='assets')
    # Stage all outputs before reserving the destination. Never replace an existing directory.
    with tempfile.TemporaryDirectory(prefix='.raster-sheet-', dir=parent) as stage:
        for index, (cell, bounds) in enumerate(boxes, 1):
            left = max(cell[0], bounds[0] - args.padding)
            top = max(cell[1], bounds[1] - args.padding)
            right = min(cell[2], bounds[2] + args.padding)
            bottom = min(cell[3], bounds[3] + args.padding)
            w, h = right - left, bottom - top
            file = f'piece-{index:02d}.png'
            if cuts_soft_edge(alpha, width, height, left, top, right, bottom):
                print(f'Warning: {file} crops a soft alpha edge. Lower --alpha, increase --padding, or adjust the grid.',
                      file=sys.stderr)
            pixels = crop(rgba, width, (left, top, right, bottom))
            pieces.append((w, h, pixels))
            manifest['pieces'].append({'file': file, 'x': left, 'y': top, 'width': w, 'height': h,
                                       'pivot': {'x': w / 2, 'y': h / 2}})
            (Path(stage) / file).write_bytes(encode(w, h, pixels))

        probes = thumbnails(pieces, 32)
        for i, first in enumerate(probes):
            for j, other in enumerate(probes[:i]):
                difference = 0
                coverage = 0
                for pixel in range(0, len(first), 4):
                    coverage += max(first[pixel + 3], other[pixel + 3])
                    difference += sum(abs(first[pixel+k] - other[pixel+k]) for k in range(4))
                if coverage and difference / (coverage * 4) < .06:
                    manifest['similar'].append({'pieces': [j + 1, i + 1],
                                                'difference': round(difference / (coverage * 4), 4)})
        side = 160
        previews = thumbnails(pieces, side, plate)
        columns = min(4, len(previews))
        rows = (len(previews) + columns - 1) // columns
        empty = bytes(side * side * 4)
        previews += [empty] * (columns * rows - len(previews))
        preview = b''.join(previews[row * columns + k][y * side * 4:(y + 1) * side * 4]
                           for row in range(rows) for y in range(side) for k in range(columns))
        (Path(stage) / 'preview.png').write_bytes(encode(columns * side, rows * side, preview))
        (Path(stage) / 'sheet.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
        authorize_destination(ENGINE, project, target, category='assets')
        target.mkdir()
        published = []
        try:
            # The manifest is the last file to appear.
            for name in [*(piece['file'] for piece in manifest['pieces']), 'preview.png', 'sheet.json']:
                file = target / name
                os.link(Path(stage) / name, file)
                published.append(file)
        except OSError:
            for file in published:
                file.unlink()
            with suppress(OSError):
                target.rmdir()
            raise
    print(json.dumps({'output': target.relative_to(project).as_posix(), **manifest}))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError) as error:
        raise SystemExit(str(error)) from None
