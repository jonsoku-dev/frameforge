"""Resolve and isolate generated audio output paths between the engine and external projects."""
import errno
import os
import re
import stat
import tempfile

SLUG_RE = re.compile(r'^[a-z0-9][a-z0-9-]*$')
_NOFOLLOW = getattr(os, 'O_NOFOLLOW', 0)


def _is_inside(parent, child):
    try:
        return os.path.commonpath([parent, child]) == parent
    except ValueError:  # Different drives on Windows are outside the parent.
        return False


def _has_symlink_between(root_real, path_abs):
    """Return True if path_abs or any ancestor below root_real is a symlink (or does not reach root_real)."""
    cur = os.path.abspath(path_abs)
    while True:
        if os.path.realpath(cur) == root_real:
            return False
        if os.path.islink(cur):
            return True
        parent = os.path.dirname(cur)
        if parent == cur:
            return True
        cur = parent


def _find_project_above(path_real, stop_at=None):
    """Find the nearest ancestor of path_real containing frameforge.json, stopping before stop_at."""
    folder = os.path.dirname(path_real)
    while True:
        if stop_at is not None and folder == stop_at:
            return None
        if os.path.lexists(os.path.join(folder, 'frameforge.json')):
            return folder
        parent = os.path.dirname(folder)
        if parent == folder:
            return None
        folder = parent


def _require_valid_project(folder):
    marker = os.path.join(folder, 'frameforge.json')
    if not os.path.isdir(folder) or os.path.islink(marker) or not os.path.isfile(marker):
        raise SystemExit(
            'External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.'
        )


def _validate_filename(name):
    if not isinstance(name, str) or not name or name in ('.', '..') or '/' in name or '\\' in name or '\0' in name:
        raise SystemExit(f'Invalid generated audio filename: {name!r}')


def _check_not_engine_output(engine, path):
    engine_out = os.path.join(os.path.realpath(engine), 'public', 'audio', 'generated')
    if _is_inside(engine_out, os.path.realpath(path)):
        raise SystemExit('External project generated audio cannot target the engine shared output.')


def is_engine_project(engine, project_root):
    return project_root is not None and os.path.realpath(project_root) == os.path.realpath(engine)


def resolve_audio_output(engine, spec, explicit_out=None):
    """Return (project_root, out_root) for generating audio from `spec`.

    Engine samples write under <engine>/public/audio/generated (project_root == engine_root).
    External or nested projects write under <project>/public/audio/generated and can never
    read specs from or write audio into another project or the engine's shared output.
    """
    engine_root = os.path.realpath(engine)
    engine_out = os.path.join(engine_root, 'public', 'audio', 'generated')
    spec_abs = os.path.abspath(spec)
    spec_real = os.path.realpath(spec_abs)
    env_project = os.environ.get('FRAMEFORGE_PROJECT')

    if env_project:
        project_root = os.path.realpath(env_project)
        if project_root != engine_root:
            _require_valid_project(project_root)
            if not _is_inside(project_root, spec_real) or _has_symlink_between(project_root, spec_abs):
                raise SystemExit(
                    'External project audio spec must stay within FRAMEFORGE_PROJECT and contain no symlinks.'
                )
            if _find_project_above(spec_real, stop_at=project_root) is not None:
                raise SystemExit(
                    'External project audio spec belongs to a nested project outside FRAMEFORGE_PROJECT.'
                )
            if explicit_out is not None:
                out_abs = os.path.abspath(explicit_out)
                if os.path.islink(out_abs):
                    raise SystemExit('External project generated audio output cannot be a symlink.')
                out_real = os.path.realpath(out_abs)
                if _is_inside(engine_out, out_real) or not _is_inside(project_root, out_real) or _has_symlink_between(project_root, out_abs):
                    raise SystemExit(
                        'External project generated audio output must stay within FRAMEFORGE_PROJECT and cannot target engine shared audio.'
                    )
                return project_root, out_real
            return project_root, os.path.join(project_root, 'public', 'audio', 'generated')

    if _is_inside(engine_root, spec_real):
        nested = _find_project_above(spec_real, stop_at=engine_root)
        if nested is not None:
            if env_project:
                raise SystemExit('Audio spec belongs to a nested project, not the engine.')
            _require_valid_project(nested)
            if _has_symlink_between(nested, spec_abs):
                raise SystemExit(
                    'External project audio spec must stay within its project and contain no symlinks.'
                )
            if explicit_out is not None:
                out_abs = os.path.abspath(explicit_out)
                if os.path.islink(out_abs):
                    raise SystemExit('External project generated audio output cannot be a symlink.')
                out_real = os.path.realpath(out_abs)
                if _is_inside(engine_out, out_real) or not _is_inside(nested, out_real) or _has_symlink_between(nested, out_abs):
                    raise SystemExit(
                        'External project generated audio output must stay within its project and cannot target engine shared audio.'
                    )
                return nested, out_real
            return nested, os.path.join(nested, 'public', 'audio', 'generated')
        if explicit_out is not None:
            return engine_root, os.path.abspath(explicit_out)
        return engine_root, engine_out

    # Spec is outside the engine repository.
    if env_project:
        raise SystemExit('External project audio spec is outside the engine.')

    found = _find_project_above(spec_real)
    if found is not None:
        _require_valid_project(found)
        if _has_symlink_between(found, spec_abs):
            raise SystemExit('External project audio spec must stay within its project and contain no symlinks.')
        if explicit_out is not None:
            out_abs = os.path.abspath(explicit_out)
            if os.path.islink(out_abs):
                raise SystemExit('External project generated audio output cannot be a symlink.')
            out_real = os.path.realpath(out_abs)
            if _is_inside(engine_out, out_real) or _is_inside(engine_root, out_real) or not _is_inside(found, out_real) or _has_symlink_between(found, out_abs):
                raise SystemExit(
                    'External project generated audio output must stay within its project and cannot target engine shared audio.'
                )
            return found, out_real
        return found, os.path.join(found, 'public', 'audio', 'generated')

    if explicit_out is not None:
        # Used by voice.py --self-check with a temporary directory that has no frameforge.json.
        out_abs = os.path.abspath(explicit_out)
        if os.path.islink(out_abs):
            raise SystemExit('External project generated audio output cannot be a symlink.')
        out_real = os.path.realpath(out_abs)
        if _is_inside(engine_out, out_real) or _is_inside(engine_root, out_real):
            raise SystemExit('External project generated audio cannot target the engine output.')
        return None, out_real

    raise SystemExit(
        'External project generated audio requires a Frameforge project (frameforge.json); refusing to write to the engine shared output.'
    )


def safe_generated_folder(engine, project_root, out_root, slug):
    """Validate and return the slug output directory, refusing symlinks or engine-shared escape for any non-engine run."""
    if not SLUG_RE.fullmatch(str(slug)):
        raise SystemExit(f'Invalid generated audio slug: {slug!r}')
    engine_root = os.path.realpath(engine)
    engine_out = os.path.join(engine_root, 'public', 'audio', 'generated')
    if is_engine_project(engine, project_root):
        target = os.path.join(out_root, slug)
        if os.path.islink(out_root) or os.path.islink(target):
            raise SystemExit('Refusing to use symlinked generated audio directory.')
        return target

    if project_root is not None:
        proj_real = os.path.realpath(project_root)
        default_out = os.path.join(proj_real, 'public', 'audio', 'generated')
        if os.path.normpath(out_root) == os.path.normpath(default_out):
            cur = proj_real
            for part in ('public', 'audio', 'generated', slug):
                cur = os.path.join(cur, part)
                if os.path.islink(cur):
                    raise SystemExit('Project generated audio path must stay within public/audio/generated and contain no symlinks.')
                if os.path.exists(cur) and not _is_inside(proj_real, os.path.realpath(cur)):
                    raise SystemExit('Project generated audio path must stay within public/audio/generated and contain no symlinks.')
            if _is_inside(engine_out, os.path.realpath(cur)):
                raise SystemExit('External project generated audio cannot target the engine shared output.')
            return cur
        target = os.path.join(out_root, slug)
        if os.path.islink(out_root) or os.path.islink(target) or _has_symlink_between(proj_real, target):
            raise SystemExit('Project generated audio path must stay within the project and contain no symlinks.')
        target_real = os.path.realpath(target)
        if _is_inside(engine_out, target_real) or _is_inside(engine_root, target_real) or not _is_inside(proj_real, target_real):
            raise SystemExit('Project generated audio path must stay within the project and cannot target engine shared audio.')
        return target

    # Non-engine spec with explicit --out and no project_root (e.g. voice.py --self-check):
    # still refuse any symlink or engine target at out_root or out_root/<slug>.
    if os.path.islink(out_root):
        raise SystemExit('External project generated audio output cannot be a symlink.')
    out_real = os.path.realpath(out_root)
    if _is_inside(engine_out, out_real) or _is_inside(engine_root, out_real):
        raise SystemExit('External project generated audio cannot target the engine output.')
    target = os.path.join(out_real, slug)
    if os.path.islink(target):
        raise SystemExit('External project generated audio directory cannot be a symlink.')
    target_real = os.path.realpath(target)
    if _is_inside(engine_out, target_real) or _is_inside(engine_root, target_real) or not _is_inside(out_real, target_real):
        raise SystemExit('External project generated audio cannot escape its output directory or target engine shared audio.')
    return target


def safe_subdir(parent, name, engine=None, allow_engine=True):
    """Validate and return a direct child directory `parent/name` without following symlinks."""
    _validate_filename(name)
    if os.path.islink(parent):
        raise SystemExit(f'Refusing to use symlinked audio directory: {parent}')
    parent_real = os.path.realpath(parent)
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, parent_real)
    child = os.path.join(parent_real, name)
    if os.path.islink(child):
        raise SystemExit(f'Refusing to follow symlinked audio subdirectory: {name}')
    if os.path.lexists(child) and not os.path.isdir(child):
        raise SystemExit(f'Expected directory inside generated audio folder: {name}')
    child_real = os.path.realpath(child)
    if not _is_inside(parent_real, child_real):
        raise SystemExit(f'Audio subdirectory escapes generated audio folder: {name}')
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, child_real)
    return child


def assert_safe_entry(folder, name, engine=None, allow_engine=True):
    """Ensure `folder/name` is not a symlink (valid or broken), is a regular file if present, and stays within `folder`."""
    _validate_filename(name)
    if os.path.islink(folder):
        raise SystemExit(f'Refusing to access symlinked audio directory: {folder}')
    folder_real = os.path.realpath(folder)
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, folder_real)
    target = os.path.join(folder_real, name)
    if os.path.islink(target):
        raise SystemExit(f'Refusing to follow symlink inside generated audio directory: {name}')
    if os.path.lexists(target):
        st = os.lstat(target)
        if not stat.S_ISREG(st.st_mode):
            raise SystemExit(f'Expected regular file inside generated audio directory: {name}')
        if not _is_inside(folder_real, os.path.realpath(target)):
            raise SystemExit(f'Generated audio file escapes its directory: {name}')
    return target


def is_safe_regular_file(folder, name, engine=None, allow_engine=True):
    """Validate `folder/name` (rejecting symlinks) and return True iff it exists as a regular file."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
    return os.path.lexists(target)


def open_in_dir(folder, name, mode='rb', encoding=None, engine=None, allow_engine=True):
    """Open an existing regular file inside `folder` without following symlinks (O_NOFOLLOW)."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
    flags = os.O_RDONLY | _NOFOLLOW
    try:
        fd = os.open(target, flags)
    except OSError as error:
        if error.errno == errno.ELOOP:
            raise SystemExit(f'Refusing to follow symlink inside generated audio directory: {name}')
        raise
    try:
        st = os.fstat(fd)
        if not stat.S_ISREG(st.st_mode):
            raise SystemExit(f'Expected regular file inside generated audio directory: {name}')
    except BaseException:
        os.close(fd)
        raise
    return os.fdopen(fd, mode, encoding=encoding)


def write_text_in_dir(folder, name, content, engine=None, allow_engine=True):
    """Atomically write UTF-8 text to `folder/name`, refusing symlinks (valid or broken) at `folder/name`."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
    fd, tmp_path = tempfile.mkstemp(dir=os.path.realpath(folder), prefix=f'.{name}.tmp-')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(content)
        assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
        os.replace(tmp_path, target)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise
    return target


def replace_in_dir(src_tmp, folder, name, engine=None, allow_engine=True):
    """Atomically move `src_tmp` to `folder/name`, refusing pre-existing symlinks at `folder/name`."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
    if os.path.islink(src_tmp):
        raise SystemExit(f'Refusing to publish symlink temporary file: {src_tmp}')
    os.replace(src_tmp, target)
    return target


def remove_in_dir(folder, name, engine=None, allow_engine=True):
    """Remove `folder/name` if it exists as a regular file, refusing symlinks (valid or broken)."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine)
    if os.path.lexists(target):
        os.unlink(target)


def assert_not_symlink(path, label='path'):
    if os.path.islink(path):
        raise SystemExit(f'Refusing to write through symlink {label}: {path}')


def require_local_output(engine, spec, output_is_shared=True):
    """Backward-compatible helper that validates spec/project isolation and returns the resolved output root."""
    if not output_is_shared:
        return None
    _, out_root = resolve_audio_output(engine, spec)
    return out_root
