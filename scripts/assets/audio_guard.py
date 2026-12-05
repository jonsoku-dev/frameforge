"""Resolve and isolate generated audio output paths between the engine and external projects."""
import os
import re

SLUG_RE = re.compile(r'^[a-z0-9][a-z0-9-]*$')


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


def resolve_audio_output(engine, spec, explicit_out=None):
    """Return (project_root, out_root) for generating audio from `spec`.

    Engine samples write under <engine>/public/audio/generated.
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
    if explicit_out is not None:
        out_real = os.path.realpath(explicit_out)
        if _is_inside(engine_out, out_real) or _is_inside(engine_root, out_real):
            raise SystemExit('External project generated audio cannot target the engine output.')
        return None, os.path.abspath(explicit_out)

    found = _find_project_above(spec_real)
    if found is None:
        raise SystemExit(
            'External project generated audio requires a Frameforge project (frameforge.json); refusing to write to the engine shared output.'
        )
    _require_valid_project(found)
    if _has_symlink_between(found, spec_abs):
        raise SystemExit('External project audio spec must stay within its project and contain no symlinks.')
    return found, os.path.join(found, 'public', 'audio', 'generated')


def safe_generated_folder(engine, project_root, out_root, slug):
    """Validate and return the slug output directory, refusing symlinks or engine-shared escape for external projects."""
    if not SLUG_RE.fullmatch(str(slug)):
        raise SystemExit(f'Invalid generated audio slug: {slug!r}')
    engine_root = os.path.realpath(engine)
    engine_out = os.path.join(engine_root, 'public', 'audio', 'generated')
    if project_root is not None and os.path.realpath(project_root) != engine_root:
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
        if os.path.islink(target) or _is_inside(engine_out, os.path.realpath(target)) or not _is_inside(proj_real, os.path.realpath(target)):
            raise SystemExit('Project generated audio path must stay within the project and contain no symlinks.')
        return target
    return os.path.join(out_root, slug)


def assert_not_symlink(path, label='path'):
    if os.path.islink(path):
        raise SystemExit(f'Refusing to write through symlink {label}: {path}')


def require_local_output(engine, spec, output_is_shared=True):
    """Backward-compatible helper that validates spec/project isolation and returns the resolved output root."""
    if not output_is_shared:
        return None
    _, out_root = resolve_audio_output(engine, spec)
    return out_root
