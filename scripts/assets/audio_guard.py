"""Resolve and isolate generated audio and asset output paths between the engine and external projects.

All containment and identity checks use real filesystem entities ((st_dev, st_ino) ancestor walks)
rather than string path matching, matching scripts/audio-guard.mjs in Node.
"""
import errno
import os
import re
import stat
import sys
import tempfile
import unicodedata

SLUG_RE = re.compile(r'^[a-z0-9][a-z0-9-]*$')
GENERATED_SUBPATHS = {
    'audio': ('public', 'audio', 'generated'),
    'assets': ('public', 'assets', 'generated'),
}
SHARED_ASSET_CACHE_SLUGS = ('frameforge-scans',)
MAX_SYMLINK_HOPS = 40
_NOFOLLOW = getattr(os, 'O_NOFOLLOW', 0)
_CI_CACHE = {}


def _entity_key(path):
    """Return (st_dev, st_ino) following symlinks, or None if missing or unsupported."""
    try:
        st = os.stat(path)
    except OSError:
        return None
    return (st.st_dev, st.st_ino) if st.st_ino else None


def _is_case_insensitive_fs(directory):
    key = _entity_key(directory)
    cache_key = key[0] if key is not None else directory
    if cache_key in _CI_CACHE:
        return _CI_CACHE[cache_key]
    ci = sys.platform in ('darwin', 'win32')
    try:
        abs_dir = os.path.realpath(directory)
        flipped = ''.join(ch.upper() if ch.islower() else ch.lower() for ch in abs_dir)
        if flipped != abs_dir:
            k1, k2 = _entity_key(abs_dir), _entity_key(flipped)
            ci = k1 is not None and k2 is not None and k1 == k2
    except OSError:
        pass
    _CI_CACHE[cache_key] = ci
    return ci


def _deepest_existing_info(path):
    """Return (real_existing_path, non_existent_tail_segments, symlink_error), following valid and broken symlinks."""
    cur = os.path.abspath(path)
    tail = []
    seen = set()
    hops = 0
    symlink_error = False
    while True:
        if _entity_key(cur) is not None:
            return os.path.realpath(cur), tail, symlink_error
        if os.path.islink(cur):
            if cur in seen or hops >= MAX_SYMLINK_HOPS:
                symlink_error = True
            else:
                seen.add(cur)
                target = os.readlink(cur)
                cur = os.path.abspath(os.path.join(os.path.dirname(cur), target))
                hops += 1
                continue
        parent = os.path.dirname(cur)
        if parent == cur:
            return cur, tail, symlink_error
        tail.insert(0, os.path.basename(cur))
        cur = parent


def _deepest_existing(path):
    """Return (real_existing_path, non_existent_tail_segments), following valid and broken symlinks."""
    existing, tail, _ = _deepest_existing_info(path)
    return existing, tail


def _same_entity(a, b):
    ka, kb = _entity_key(a), _entity_key(b)
    if ka is not None and kb is not None:
        return ka == kb
    base_a, tail_a, err_a = _deepest_existing_info(a)
    base_b, tail_b, err_b = _deepest_existing_info(b)
    if err_a or err_b:
        return False
    if _entity_key(base_a) != _entity_key(base_b) or len(tail_a) != len(tail_b):
        return False
    ci = _is_case_insensitive_fs(base_a)
    norm = (lambda s: unicodedata.normalize('NFC', s).lower()) if ci else (lambda s: unicodedata.normalize('NFC', s))
    return all(norm(x) == norm(y) for x, y in zip(tail_a, tail_b))


def _is_within_entity(root_dir, candidate):
    """True iff `candidate` resolves to `root_dir` or inside `root_dir` on the real filesystem."""
    root_key = _entity_key(root_dir)
    if root_key is not None:
        existing, _ = _deepest_existing(candidate)
        cur = existing
        while True:
            k = _entity_key(cur)
            if k is not None and k == root_key:
                return True
            parent = os.path.dirname(cur)
            if parent == cur:
                return False
            cur = parent
    root_base, root_tail, root_err = _deepest_existing_info(root_dir)
    cand_base, cand_tail, cand_err = _deepest_existing_info(candidate)
    if root_err or cand_err:
        return False
    if not _same_entity(root_base, cand_base) or len(cand_tail) < len(root_tail):
        return False
    ci = _is_case_insensitive_fs(root_base)
    norm = (lambda s: unicodedata.normalize('NFC', s).lower()) if ci else (lambda s: unicodedata.normalize('NFC', s))
    return all(norm(a) == norm(b) for a, b in zip(root_tail, cand_tail))


def _has_symlink_between(root_dir, path_abs):
    """True if `path_abs` or any ancestor below `root_dir` is a symlink (valid or broken), or escapes `root_dir`."""
    root_key = _entity_key(root_dir)
    if root_key is None or _deepest_existing_info(path_abs)[2] or not _is_within_entity(root_dir, path_abs):
        return True
    cur = os.path.abspath(path_abs)
    while True:
        k = _entity_key(cur)
        if os.path.islink(cur):
            if k is not None and k == root_key:
                parent = os.path.dirname(cur)
                return parent == cur or _is_within_entity(root_dir, parent) or _find_project_at_or_above(parent, include_self=True) is not None
            return True
        if k is not None and k == root_key:
            return False
        parent = os.path.dirname(cur)
        if parent == cur:
            return True
        cur = parent


def _find_project_at_or_above(path, stop_at=None, include_self=True):
    """Find the nearest ancestor (or path itself when include_self=True) containing frameforge.json (lexists), stopping before stop_at."""
    existing, tail = _deepest_existing(path)
    if stop_at is not None and not tail and _same_entity(existing, stop_at):
        return None
    folder = existing if ((include_self or tail) and os.path.isdir(existing)) else os.path.dirname(existing)
    while True:
        if stop_at is not None and _same_entity(folder, stop_at):
            return None
        if os.path.lexists(os.path.join(folder, 'frameforge.json')):
            return folder
        parent = os.path.dirname(folder)
        if parent == folder:
            return None
        folder = parent


def _has_valid_project_marker(folder):
    marker = os.path.join(folder, 'frameforge.json')
    return os.path.isdir(folder) and not os.path.islink(marker) and os.path.isfile(marker)


def _require_valid_project(folder):
    if not _has_valid_project_marker(folder):
        raise SystemExit(
            'External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.'
        )


def _lexical_owner(engine_root, path_abs):
    prefixes = []
    cur = os.path.abspath(path_abs)
    while True:
        prefixes.append(cur)
        parent = os.path.dirname(cur)
        if parent == cur:
            break
        cur = parent
    prefixes.reverse()
    kind, root = 'orphan', None
    for p in prefixes:
        try:
            info = os.lstat(p)
        except OSError:
            break
        if stat.S_ISLNK(info.st_mode):
            if kind != 'orphan':
                break
            if _deepest_existing_info(p)[2] or not os.path.isdir(p):
                break
            real_p = os.path.realpath(p)
            if _same_entity(real_p, engine_root):
                kind, root = 'engine', engine_root
                continue
            if os.path.lexists(os.path.join(real_p, 'frameforge.json')):
                if _has_valid_project_marker(real_p):
                    kind, root = 'project', real_p
                else:
                    kind, root = 'invalid_project', real_p
                continue
            if _is_within_entity(engine_root, real_p) or _find_project_at_or_above(real_p, include_self=True) is not None:
                break
            continue
        if not stat.S_ISDIR(info.st_mode):
            continue
        if _same_entity(p, engine_root):
            kind, root = 'engine', engine_root
        elif os.path.lexists(os.path.join(p, 'frameforge.json')):
            if _has_valid_project_marker(p):
                kind, root = 'project', os.path.realpath(p)
            else:
                kind, root = 'invalid_project', p
    return kind, root


def _resolved_owner(engine_root, path_abs):
    if _deepest_existing_info(path_abs)[2]:
        return 'error', None
    if _is_within_entity(engine_root, path_abs):
        nested = _find_project_at_or_above(path_abs, stop_at=engine_root, include_self=True)
        if nested is not None:
            if _has_valid_project_marker(nested):
                return 'project', os.path.realpath(nested)
            return 'invalid_project', nested
        return 'engine', engine_root
    found = _find_project_at_or_above(path_abs, include_self=True)
    if found is not None:
        if _has_valid_project_marker(found):
            return 'project', os.path.realpath(found)
        return 'invalid_project', found
    return 'orphan', None


def _same_owner(a, b):
    if a[0] != b[0]:
        return False
    if a[0] in ('engine', 'orphan'):
        return True
    if a[0] == 'project':
        return a[1] is not None and b[1] is not None and _same_entity(a[1], b[1])
    return False


def _engine_generated_root(engine, category='audio'):
    if category not in GENERATED_SUBPATHS:
        raise ValueError(f'Unknown generated output category: {category!r}')
    return os.path.join(os.path.realpath(engine), *GENERATED_SUBPATHS[category])


def is_shared_asset_cache_slug(slug):
    return str(slug) in SHARED_ASSET_CACHE_SLUGS


def shared_cache_dir(engine, name):
    """Return the validated engine-level shared cache directory `<engine>/.cache/<name>` without creating it."""
    if not is_shared_asset_cache_slug(name):
        raise SystemExit(f'Unknown shared asset cache name: {name!r}')
    engine_root = os.path.realpath(engine)
    cache_root = os.path.join(engine_root, '.cache')
    if os.path.islink(cache_root):
        raise SystemExit(f'Refusing to use symlinked shared cache root: {cache_root}')
    if os.path.lexists(cache_root) and not os.path.isdir(cache_root):
        raise SystemExit(f'Expected directory for shared cache root: {cache_root}')
    target = os.path.join(cache_root, name)
    if os.path.islink(target):
        raise SystemExit(f'Refusing to use symlinked shared cache directory: {target}')
    if os.path.lexists(target) and not os.path.isdir(target):
        raise SystemExit(f'Expected directory for shared cache: {target}')
    if not _is_within_entity(engine_root, target):
        raise SystemExit(f'Shared cache directory escapes engine root: {target}')
    return target


def reject_engine_generated_asset_read(engine, path, allow_engine):
    """Reject engine-generated asset inputs for external specs, using the file's real location."""
    if allow_engine:
        return
    target = os.path.realpath(path)
    if not _is_within_entity(_engine_generated_root(engine, 'assets'), target):
        return
    for name in SHARED_ASSET_CACHE_SLUGS:
        try:
            cache = shared_cache_dir(engine, name)
        except SystemExit:
            continue
        if _is_within_entity(cache, target):
            return
    raise SystemExit(f'External project access to engine public/assets/generated/ is disabled: {path}')


def reject_engine_generated_asset_request(engine, request, allow_engine):
    """Check the filesystem path that urllib would open for a file request."""
    if not allow_engine and request.type == 'file':
        from urllib.request import url2pathname
        reject_engine_generated_asset_read(engine, url2pathname(request.selector), allow_engine)


def ensure_safe_cache_dir(engine, name):
    """Create `<engine>/.cache/<name>` step-by-step without following symlinks and return its real path."""
    target = shared_cache_dir(engine, name)
    cache_root = os.path.dirname(target)
    for folder in (cache_root, target):
        if os.path.islink(folder):
            raise SystemExit(f'Refusing to use symlinked shared cache directory: {folder}')
        if not os.path.lexists(folder):
            try:
                os.mkdir(folder)
            except FileExistsError:
                pass
        if os.path.islink(folder) or not os.path.isdir(folder):
            raise SystemExit(f'Expected non-symlink directory for shared cache: {folder}')
    return os.path.realpath(shared_cache_dir(engine, name))


def shared_scan_gltf(engine):
    """Canonical path to the cached CC0 scanned bust glTF under `<engine>/.cache/frameforge-scans/`."""
    return os.path.join(shared_cache_dir(engine, 'frameforge-scans'), 'models', 'head', 'head.gltf')


def has_safe_shared_scan(engine):
    """True iff the shared CC0 scan glTF exists under `<engine>/.cache/frameforge-scans/` with no symlinks or hard links."""
    cache = shared_cache_dir(engine, 'frameforge-scans')
    if not os.path.isdir(cache):
        return False
    cur = os.path.realpath(cache)
    for part in ('models', 'head'):
        nxt = os.path.join(cur, part)
        if os.path.islink(nxt) or not os.path.isdir(nxt):
            return False
        cur = os.path.realpath(nxt)
    return is_safe_regular_file(cur, 'head.gltf')


def _validate_filename(name):
    if not isinstance(name, str) or not name or name in ('.', '..') or '/' in name or '\\' in name or '\0' in name:
        raise SystemExit(f'Invalid generated filename: {name!r}')


def _check_not_engine_output(engine, path, category='audio'):
    engine_audio = _engine_generated_root(engine, 'audio')
    if _is_within_entity(engine_audio, path):
        raise SystemExit('External project generated audio cannot target the engine shared output.')
    if category == 'assets':
        engine_assets = _engine_generated_root(engine, 'assets')
        if _is_within_entity(engine_assets, path):
            raise SystemExit('External project generated assets cannot target the engine shared output.')


def is_engine_project(engine, project_root):
    return project_root is not None and _same_entity(project_root, engine)


def _owner_of_spec(engine, spec):
    """Classify the owning project of `spec`: ('engine', engine_root), ('project', project_root), or ('orphan', None)."""
    engine_root = os.path.realpath(engine)
    spec_abs = os.path.abspath(spec)
    env_project = os.environ.get('FRAMEFORGE_PROJECT')

    if _deepest_existing_info(spec_abs)[2]:
        raise SystemExit('Audio spec path contains a symlink loop or excessive symlink chain.')

    if env_project:
        env_existing, env_tail, env_err = _deepest_existing_info(env_project)
        if env_err or env_tail:
            raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')
        env_lex = _lexical_owner(engine_root, env_project)
        env_real = _resolved_owner(engine_root, env_project)
        if env_lex[0] == 'invalid_project' or env_real[0] == 'invalid_project' or not _same_owner(env_lex, env_real):
            raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')
        if env_real[0] == 'engine':
            if not _same_entity(env_existing, engine_root) or _has_symlink_between(engine_root, env_project):
                raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')
        elif env_real[0] == 'project':
            project_root = env_real[1]
            if project_root is None or not _same_entity(env_existing, project_root) or _has_symlink_between(project_root, env_project):
                raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')
            _require_valid_project(project_root)
            lex = _lexical_owner(engine_root, spec_abs)
            real = _resolved_owner(engine_root, spec_abs)
            if lex[0] == 'invalid_project' or real[0] == 'invalid_project':
                raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')
            if not _same_owner(lex, real) or real[0] != 'project' or _has_symlink_between(project_root, spec_abs):
                raise SystemExit('External project audio spec must stay within FRAMEFORGE_PROJECT and contain no symlinks.')
            if _find_project_at_or_above(spec_abs, stop_at=project_root, include_self=False) is not None or not _same_entity(real[1], project_root):
                if _is_within_entity(project_root, spec_abs):
                    raise SystemExit('External project audio spec belongs to a nested project outside FRAMEFORGE_PROJECT.')
                raise SystemExit('External project audio spec must stay within FRAMEFORGE_PROJECT and contain no symlinks.')
            return 'project', project_root
        else:
            raise SystemExit('External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.')

    lex = _lexical_owner(engine_root, spec_abs)
    real = _resolved_owner(engine_root, spec_abs)
    if lex[0] == 'invalid_project' or real[0] == 'invalid_project':
        raise SystemExit(
            'External project generated audio requires a valid Frameforge project directory with a non-symlink frameforge.json.'
        )
    if not _same_owner(lex, real):
        raise SystemExit('Audio spec path crosses a symlink into a different project or engine.')

    if real[0] == 'engine':
        if _has_symlink_between(engine_root, spec_abs):
            raise SystemExit('Engine audio spec must stay within the engine and contain no symlinks.')
        return 'engine', engine_root

    if real[0] == 'project':
        if env_project:
            if _is_within_entity(engine_root, spec_abs):
                raise SystemExit('Audio spec belongs to a nested project, not the engine.')
            raise SystemExit('External project audio spec is outside the engine.')
        if _has_symlink_between(real[1], spec_abs):
            raise SystemExit('External project audio spec must stay within its project and contain no symlinks.')
        return 'project', real[1]

    if env_project:
        raise SystemExit('External project audio spec is outside the engine.')
    if os.path.islink(spec_abs):
        raise SystemExit('Audio spec path cannot be a symlink.')
    return 'orphan', None


def authorize_destination(engine, project_root, target_dir, category='audio'):
    """Single policy authority for whether `target_dir` is an allowed generated output directory.

    Rules:
    - Engine sample (project_root == engine): may write to <engine>/public/<category>/generated or a non-symlink
      --out directory that does not target a separate Frameforge project.
    - Frameforge project (external or nested inside engine): target_dir must stay inside project_root without
      symlinks, outside <engine>/public/<category>/generated, and not inside a child nested project.
    - Orphan spec (project_root is None, --out only): target_dir must not be symlinked, must not lie inside
      the engine, and must not lie inside ANY Frameforge project.
    """
    label = 'generated audio' if category == 'audio' else 'generated assets'
    engine_root = os.path.realpath(engine)
    engine_out = _engine_generated_root(engine_root, category)
    engine_audio_out = _engine_generated_root(engine_root, 'audio')
    target_abs = os.path.abspath(target_dir)

    if _deepest_existing_info(target_abs)[2]:
        raise SystemExit(f'Generated {category} destination contains a symlink loop or excessive symlink chain.')

    if is_engine_project(engine_root, project_root):
        if os.path.islink(target_abs):
            raise SystemExit(f'Refusing to use symlinked {label} directory.')
        if _is_within_entity(engine_root, target_abs) and _has_symlink_between(engine_root, target_abs):
            raise SystemExit(f'Refusing to use symlinked {label} directory.')
        if not _is_within_entity(engine_out, target_abs):
            other_project = _find_project_at_or_above(target_abs, stop_at=engine_root, include_self=True)
            if other_project is not None:
                raise SystemExit(f'Generated {category} output cannot target another Frameforge project.')
        return target_abs

    if project_root is not None:
        proj_real = os.path.realpath(project_root)
        lex = _lexical_owner(engine_root, target_abs)
        real = _resolved_owner(engine_root, target_abs)
        if (
            not _same_owner(lex, real)
            or real[0] != 'project'
            or not _same_entity(real[1], proj_real)
            or _has_symlink_between(proj_real, target_abs)
        ):
            raise SystemExit(f'Project {label} path must stay within the project and contain no symlinks.')
        if _is_within_entity(engine_out, target_abs) or _is_within_entity(engine_audio_out, target_abs):
            raise SystemExit(f'External project {label} cannot target the engine shared output.')
        if _find_project_at_or_above(target_abs, stop_at=proj_real, include_self=True) is not None:
            raise SystemExit(f'Project {label} path cannot target a nested child project.')
        return target_abs

    # Orphan spec (--out only): must not be a symlink, must not enter engine, and must not enter any project.
    if os.path.islink(target_abs):
        raise SystemExit(f'External project {label} output cannot be a symlink.')
    if _is_within_entity(engine_root, target_abs) or _is_within_entity(engine_out, target_abs) or _is_within_entity(engine_audio_out, target_abs):
        raise SystemExit(f'External project {label} cannot target the engine output.')
    if _find_project_at_or_above(target_abs, include_self=True) is not None:
        raise SystemExit(f'External project {label} --out cannot target another Frameforge project.')
    return target_abs


def resolve_generated_output(engine, spec, category='audio', explicit_out=None):
    """Return (project_root, out_root) for generating audio or assets from `spec` using the single destination policy."""
    owner_kind, owner_root = _owner_of_spec(engine, spec)
    engine_out = _engine_generated_root(engine, category)

    if explicit_out is not None:
        out_abs = authorize_destination(engine, owner_root, explicit_out, category=category)
        return owner_root, out_abs

    if owner_kind == 'engine':
        return owner_root, authorize_destination(engine, owner_root, engine_out, category=category)
    if owner_kind == 'project':
        default_out = os.path.join(owner_root, *GENERATED_SUBPATHS[category])
        return owner_root, authorize_destination(engine, owner_root, default_out, category=category)

    label = 'generated audio' if category == 'audio' else 'generated assets'
    raise SystemExit(
        f'External project {label} requires a Frameforge project (frameforge.json); refusing to write to the engine shared output.'
    )


def resolve_audio_output(engine, spec, explicit_out=None):
    """Return (project_root, out_root) for generating audio from `spec` using the single destination policy."""
    return resolve_generated_output(engine, spec, category='audio', explicit_out=explicit_out)


def resolve_assets_output(engine, spec, explicit_out=None):
    """Return (project_root, out_root) for generating assets from `spec` using the single destination policy."""
    return resolve_generated_output(engine, spec, category='assets', explicit_out=explicit_out)


def safe_generated_folder(engine, project_root, out_root, slug, category='audio'):
    """Validate and return `<out_root>/<slug>` through the same single destination policy."""
    if not SLUG_RE.fullmatch(str(slug)):
        raise SystemExit(f'Invalid generated {category} slug: {slug!r}')
    if category == 'assets' and is_shared_asset_cache_slug(slug):
        raise SystemExit(f'Slug {slug!r} is reserved for the shared asset cache.')
    authorize_destination(engine, project_root, out_root, category=category)
    target = os.path.join(os.path.abspath(out_root), slug)
    return authorize_destination(engine, project_root, target, category=category)


def ensure_safe_dir(engine, project_root, target_dir, category='audio'):
    """Authorize and create `target_dir` step-by-step without following symlinks."""
    target_abs = authorize_destination(engine, project_root, target_dir, category=category)
    existing, tail, symlink_err = _deepest_existing_info(target_abs)
    if symlink_err:
        raise SystemExit(f'Generated {category} destination contains a symlink loop or excessive symlink chain.')
    cur = existing
    for part in tail:
        _validate_filename(part)
        nxt = os.path.join(cur, part)
        if os.path.islink(nxt):
            raise SystemExit(f'Refusing to follow symlinked generated {category} directory: {part}')
        if not os.path.lexists(nxt):
            try:
                os.mkdir(nxt)
            except FileExistsError:
                pass
        if os.path.islink(nxt) or not os.path.isdir(nxt):
            raise SystemExit(f'Expected directory inside generated {category} path: {part}')
        cur = os.path.realpath(nxt)
    authorize_destination(engine, project_root, cur, category=category)
    return cur


def safe_subdir(parent, name, engine=None, project_root=None, allow_engine=True, category='audio'):
    """Validate and return a direct child directory `parent/name` without following symlinks."""
    _validate_filename(name)
    if os.path.islink(parent):
        raise SystemExit(f'Refusing to use symlinked {category} directory: {parent}')
    parent_real = os.path.realpath(parent)
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, parent_real, category=category)
    child = os.path.join(parent_real, name)
    if os.path.islink(child):
        raise SystemExit(f'Refusing to follow symlinked {category} subdirectory: {name}')
    if os.path.lexists(child) and not os.path.isdir(child):
        raise SystemExit(f'Expected directory inside generated {category} folder: {name}')
    if not _is_within_entity(parent_real, child):
        raise SystemExit(f'Subdirectory escapes generated {category} folder: {name}')
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, child, category=category)
    if engine is not None:
        authorize_destination(engine, project_root, parent, category=category)
        authorize_destination(engine, project_root, child, category=category)
    return child


def ensure_safe_subdir(parent, name, engine=None, project_root=None, allow_engine=True, category='audio'):
    """Validate and create a direct child directory `parent/name` without following symlinks."""
    child = safe_subdir(parent, name, engine=engine, project_root=project_root, allow_engine=allow_engine, category=category)
    if not os.path.lexists(child):
        try:
            os.mkdir(child)
        except FileExistsError:
            pass
    return safe_subdir(parent, name, engine=engine, project_root=project_root, allow_engine=allow_engine, category=category)


def safe_nested_file(root_dir, rel_path, engine=None, project_root=None, allow_engine=True, create_dirs=False, reject_hardlinks=True, category='assets'):
    """Validate a POSIX relative file path inside `root_dir`, walking every segment without following symlinks.

    Returns (parent_dir, filename, target_path). When `create_dirs` is False and an intermediate directory does not
    exist yet, returns (None, filename, None) without creating anything (still rejecting any existing symlink along the prefix).
    """
    if not isinstance(rel_path, str) or not rel_path or rel_path.startswith('/') or '\\' in rel_path or '\0' in rel_path:
        raise SystemExit(f'Invalid relative path inside generated {category} folder: {rel_path!r}')
    parts = rel_path.split('/')
    if any(not p or p in ('.', '..') for p in parts):
        raise SystemExit(f'Invalid relative path inside generated {category} folder: {rel_path!r}')
    if os.path.islink(root_dir):
        raise SystemExit(f'Refusing to use symlinked {category} directory: {root_dir}')
    cur = os.path.realpath(root_dir)
    for part in parts[:-1]:
        if create_dirs:
            cur = ensure_safe_subdir(cur, part, engine=engine, project_root=project_root, allow_engine=allow_engine, category=category)
        else:
            cur = safe_subdir(cur, part, engine=engine, project_root=project_root, allow_engine=allow_engine, category=category)
            if not os.path.lexists(cur):
                return None, parts[-1], None
    filename = parts[-1]
    target = assert_safe_entry(cur, filename, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    return cur, filename, target


def assert_safe_entry(folder, name, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Ensure `folder/name` is not a symlink (valid or broken), is a regular file if present (optionally nlink==1), and stays within `folder`."""
    _validate_filename(name)
    if os.path.islink(folder):
        raise SystemExit(f'Refusing to access symlinked {category} directory: {folder}')
    folder_real = os.path.realpath(folder)
    if engine is not None and not allow_engine:
        _check_not_engine_output(engine, folder_real, category=category)
    target = os.path.join(folder_real, name)
    if os.path.islink(target):
        raise SystemExit(f'Refusing to follow symlink inside generated {category} directory: {name}')
    if os.path.lexists(target):
        st = os.lstat(target)
        if not stat.S_ISREG(st.st_mode):
            raise SystemExit(f'Expected regular file inside generated {category} directory: {name}')
        if reject_hardlinks and st.st_nlink > 1:
            raise SystemExit(f'Refusing to access hard-linked file inside generated {category} directory: {name}')
        if not _is_within_entity(folder_real, target):
            raise SystemExit(f'Generated {category} file escapes its directory: {name}')
    return target


def is_safe_regular_file(folder, name, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Validate `folder/name` (rejecting symlinks and optionally hard links) and return True iff it exists as a regular file."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    return os.path.lexists(target)


def open_in_dir(folder, name, mode='rb', encoding=None, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Open an existing regular file inside `folder` without following symlinks (O_NOFOLLOW)."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    flags = os.O_RDONLY | _NOFOLLOW
    try:
        fd = os.open(target, flags)
    except OSError as error:
        if error.errno == errno.ELOOP:
            raise SystemExit(f'Refusing to follow symlink inside generated {category} directory: {name}')
        raise
    try:
        st = os.fstat(fd)
        if not stat.S_ISREG(st.st_mode):
            raise SystemExit(f'Expected regular file inside generated {category} directory: {name}')
        if reject_hardlinks and st.st_nlink > 1:
            raise SystemExit(f'Refusing to access hard-linked file inside generated {category} directory: {name}')
    except BaseException:
        os.close(fd)
        raise
    return os.fdopen(fd, mode, encoding=encoding)


def write_text_in_dir(folder, name, content, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Atomically write UTF-8 text to `folder/name`, refusing symlinks (valid or broken) at `folder/name`."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    fd, tmp_path = tempfile.mkstemp(dir=os.path.realpath(folder), prefix=f'.{name}.tmp-')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(content)
        assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
        os.replace(tmp_path, target)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise
    return target


def write_bytes_in_dir(folder, name, content, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Atomically write raw bytes to `folder/name`, refusing symlinks (valid or broken) at `folder/name`."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    fd, tmp_path = tempfile.mkstemp(dir=os.path.realpath(folder), prefix=f'.{name}.tmp-')
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(content)
        assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
        os.replace(tmp_path, target)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise
    return target


def replace_in_dir(src_tmp, folder, name, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Atomically move `src_tmp` to `folder/name`, refusing pre-existing symlinks (or hard links) at `folder/name`."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
    if os.path.islink(src_tmp):
        raise SystemExit(f'Refusing to publish symlink temporary file: {src_tmp}')
    os.replace(src_tmp, target)
    return target


def remove_in_dir(folder, name, engine=None, allow_engine=True, reject_hardlinks=True, category='audio'):
    """Remove `folder/name` if it exists as a regular file, refusing symlinks (valid or broken)."""
    target = assert_safe_entry(folder, name, engine=engine, allow_engine=allow_engine, reject_hardlinks=reject_hardlinks, category=category)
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
