"""Fetch CC0 3D models, HDRIs and textures from Poly Haven for a film's Blender shots or <Model> scenes.

  npm run models -- examples/samples/<slug>/models.json [--force]
  python3 scripts/assets/models.py --self-check

models.json sits next to the film's audio.json:
  {"slug", "items": [{"name", "kind": model|hdri|texture, "query": "ceramic vase", "id"?: exact Poly Haven id, "resolution"?: "1k"}]}
The catalogue (https://api.polyhaven.com/assets?t=models|hdris|textures) has no search, so the pick is made here: the exact
`id` when given, else the first asset (ids sorted) whose id holds every query word, then whose name or tags do, then any word.
Files come from https://api.polyhaven.com/files/<id> at `resolution` (default 1k):
  model    <out>/models/<name>/<name>.gltf plus its .bin and textures/ as the manifest lists them (no .glb is offered)
  hdri     <out>/models/<name>.hdr
  texture  <out>/models/<name>.jpg (the diffuse map)
where <out> is public/assets/generated/<slug>/. Every download is checked against the API's md5. The pick is pinned in
models.lock.json next to models.json (id, kind, resolution, files with url and md5, license, authors); an item whose lock
entry matches and whose files exist is not fetched again, --force refetches. Poly Haven is CC0 so CREDITS.md stays absent;
it is written only if a licence other than CC0 ever appears in the lock. Offline or no match: a clear error and exit 1."""
import hashlib, json, os, re, sys, tempfile, urllib.error, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audio_guard import (  # noqa: E402
    _owner_of_spec, _same_entity, assert_safe_entry, ensure_safe_cache_dir,
    ensure_safe_dir, ensure_safe_subdir, is_engine_project,
    is_safe_regular_file, open_in_dir, remove_in_dir, replace_in_dir,
    reject_engine_generated_asset_read, reject_engine_generated_asset_request,
    resolve_assets_output, safe_generated_folder, safe_nested_file, safe_subdir,
    write_text_in_dir,
)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public', 'assets', 'generated')
SCANS_SPEC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scans', 'models.json')
SCANS_LOCK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scans', 'models.lock.json')
API = os.environ.get('POLYHAVEN_API', 'https://api.polyhaven.com')
LICENSE = 'CC0'
LICENSE_URL = 'https://polyhaven.com/license'
KINDS = {'model': 'models', 'hdri': 'hdris', 'texture': 'textures'}
TIMEOUT = 30
NAME = re.compile(r'[a-z0-9][a-z0-9-]*')


def fail(where, message):
    print(f'{where}: {message}', file=sys.stderr)
    sys.exit(1)


def get_json(url, allow_engine=True):
    request = urllib.request.Request(url, headers={'User-Agent': 'frameforge-models'})
    reject_engine_generated_asset_request(ROOT, request, allow_engine)
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        return json.load(response)


def download(url, models_dir, rel, md5, engine=None, project_root=None, allow_engine=True):
    dest_dir, filename, _ = safe_nested_file(
        models_dir, rel, engine=engine, project_root=project_root,
        allow_engine=allow_engine, create_dirs=True, category='assets',
    )
    request = urllib.request.Request(url, headers={'User-Agent': 'frameforge-models'})
    reject_engine_generated_asset_request(ROOT, request, allow_engine)
    digest = hashlib.md5()
    fd, tmp_path = tempfile.mkstemp(dir=dest_dir, prefix=f'.{filename}.part-')
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT * 4) as response, os.fdopen(fd, 'wb') as f:
            while chunk := response.read(1 << 16):
                f.write(chunk)
                digest.update(chunk)
        if md5 and digest.hexdigest() != md5:
            raise ValueError(f'{url}: md5 {digest.hexdigest()} does not match the manifest {md5}')
        replace_in_dir(tmp_path, dest_dir, filename, engine=engine, allow_engine=allow_engine, category='assets')
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise


def pick(catalog, item):
    """The asset id for `item`, or None. Ids are tried in sorted order so the same query always lands on the same asset."""
    if item.get('id'):
        return item['id'] if item['id'] in catalog else None
    words = [w for w in re.split(r'[^a-z0-9]+', str(item.get('query', '')).lower()) if w]
    if not words:
        return None
    text = lambda aid: ' '.join([aid, catalog[aid].get('name', '')] + list(catalog[aid].get('tags', []))).lower()
    for match in (lambda aid: all(w in aid.lower() for w in words), lambda aid: all(w in text(aid) for w in words), lambda aid: any(w in text(aid) for w in words)):
        found = next((aid for aid in sorted(catalog) if match(aid)), None)
        if found:
            return found
    return None


def plan(kind, name, files, resolution):
    """[(relative path under models/, url, md5)] for one asset at `resolution`."""
    try:
        if kind == 'model':
            entry = files['gltf'][resolution]['gltf']
            return [(f'{name}/{name}.gltf', entry['url'], entry.get('md5'))] + [(f'{name}/{rel}', inc['url'], inc.get('md5')) for rel, inc in sorted(entry.get('include', {}).items())]
        if kind == 'hdri':
            entry = files['hdri'][resolution]['hdr']
            return [(f'{name}.hdr', entry['url'], entry.get('md5'))]
        entry = files['Diffuse'][resolution]['jpg']
        return [(f'{name}.jpg', entry['url'], entry.get('md5'))]
    except KeyError as missing:
        raise ValueError(f'no {kind} file at {resolution} (missing {missing}); resolutions offered: {", ".join(sorted(next((v for k, v in files.items() if isinstance(v, dict)), {})))}')


def _locked_files_present(models_dir, prior, engine=None, project_root=None, allow_engine=True):
    if not os.path.isdir(models_dir):
        return False
    for entry in prior.get('files', []):
        parent, filename, _ = safe_nested_file(
            models_dir, entry['path'], engine=engine, project_root=project_root,
            allow_engine=allow_engine, create_dirs=False, category='assets',
        )
        if parent is None or not is_safe_regular_file(parent, filename, engine=engine, allow_engine=allow_engine, category='assets'):
            return False
    return True


def resolve(item, folder, prior, catalogs, force, engine=None, project_root=None, allow_engine=True):
    """Download one item into <folder>/models/ and return its lock record."""
    kind, name = item.get('kind', 'model'), item['name']
    resolution = item.get('resolution', '1k')
    folder_real = os.path.realpath(folder)
    models_dir = safe_subdir(folder_real, 'models', engine=engine, project_root=project_root, allow_engine=allow_engine, category='assets')
    same = prior and prior.get('kind') == kind and prior.get('resolution') == resolution and (prior.get('id') == item.get('id') if item.get('id') else prior.get('query') == item.get('query'))
    if same and not force and _locked_files_present(models_dir, prior, engine=engine, project_root=project_root, allow_engine=allow_engine):
        return prior
    if kind not in catalogs:
        catalogs[kind] = get_json(f'{API}/assets?t={KINDS[kind]}', allow_engine=allow_engine)
    asset_id = pick(catalogs[kind], item)
    if asset_id is None:
        raise LookupError(f"{name}: no Poly Haven {kind} matches {item.get('id') or item.get('query')!r}")
    files = plan(kind, name, get_json(f'{API}/files/{asset_id}', allow_engine=allow_engine), resolution)
    models_dir = ensure_safe_subdir(folder_real, 'models', engine=engine, project_root=project_root, allow_engine=allow_engine, category='assets')
    for rel, url, md5 in files:
        download(url, models_dir, rel, md5, engine=engine, project_root=project_root, allow_engine=allow_engine)
    info = catalogs[kind][asset_id]
    return {'id': asset_id, 'kind': kind, 'query': item.get('query'), 'resolution': resolution, 'title': info.get('name'),
            'authors': sorted(info.get('authors', {})), 'license': LICENSE, 'license_url': LICENSE_URL, 'page': f'https://polyhaven.com/a/{asset_id}',
            'file': f"/assets/generated/{os.path.basename(folder_real)}/models/{files[0][0]}", 'files': [{'path': rel, 'url': url, 'md5': md5} for rel, url, md5 in files]}


def write_credits(folder, lock, engine=None, allow_engine=True):
    """Poly Haven is CC0, so this normally removes CREDITS.md; any other licence in the lock must be credited."""
    lines = [f"- `{r['file']}`: {r.get('title')} by {', '.join(r.get('authors') or [])} ({r.get('license')}, {r.get('page')})" for r in lock.values() if r.get('license') != LICENSE]
    folder_real = os.path.realpath(folder)
    if lines:
        write_text_in_dir(
            folder_real, 'CREDITS.md',
            '# Model credits\n\nCredit these wherever the video is published.\n\n' + '\n'.join(lines) + '\n',
            engine=engine, allow_engine=allow_engine, category='assets',
        )
    elif os.path.lexists(os.path.join(folder_real, 'CREDITS.md')):
        remove_in_dir(folder_real, 'CREDITS.md', engine=engine, allow_engine=allow_engine, category='assets')


def validate(spec, path):
    need = lambda ok, message: ok or fail(path, message)
    need(isinstance(spec, dict) and NAME.fullmatch(str(spec.get('slug', ''))), 'slug must be lowercase letters, digits and dashes')
    need(isinstance(spec.get('items'), list) and spec['items'], 'items must be a non-empty list')
    for item in spec['items']:
        need(isinstance(item, dict) and NAME.fullmatch(str(item.get('name', ''))), f'item name must be lowercase letters, digits and dashes: {item}')
        need(item.get('kind', 'model') in KINDS, f"{item['name']}: kind must be model, hdri or texture")
        need(isinstance(item.get('query') or item.get('id'), str), f"{item['name']}: needs a query or an id")
        need(re.fullmatch(r'[1248]k|16k', str(item.get('resolution', '1k'))), f"{item['name']}: resolution must be 1k, 2k, 4k, 8k or 16k")
    names = [item['name'] for item in spec['items']]
    need(len(names) == len(set(names)), 'item names must be unique')


def ensure_scan_cache(engine=ROOT, allow_engine=True):
    """Populate the shared CC0 scan cache under `<engine>/.cache/frameforge-scans/` without modifying tracked files."""
    spec_dir, spec_name = os.path.split(os.path.realpath(SCANS_SPEC))
    with open_in_dir(spec_dir, spec_name, 'r', encoding='utf-8', reject_hardlinks=False) as f:
        spec = json.load(f)
    validate(spec, SCANS_SPEC)
    pinned = {}
    if is_safe_regular_file(spec_dir, 'models.lock.json', reject_hardlinks=False):
        with open_in_dir(spec_dir, 'models.lock.json', 'r', encoding='utf-8', reject_hardlinks=False) as f:
            pinned = json.load(f)
    cache_dir = ensure_safe_cache_dir(engine, spec['slug'])
    models_dir = ensure_safe_subdir(cache_dir, 'models', category='assets')
    lock, catalogs = {}, {}
    changed = False
    for item in spec['items']:
        prior = pinned.get(item['name'])
        kind = item.get('kind', 'model')
        resolution = item.get('resolution', '1k')
        same = prior and prior.get('kind') == kind and prior.get('resolution') == resolution and (prior.get('id') == item.get('id') if item.get('id') else prior.get('query') == item.get('query'))
        if same and prior.get('files'):
            if not _locked_files_present(models_dir, prior):
                for entry in prior['files']:
                    parent, filename, _ = safe_nested_file(models_dir, entry['path'], create_dirs=False, category='assets')
                    if parent is None or not is_safe_regular_file(parent, filename, category='assets'):
                        download(entry['url'], models_dir, entry['path'], entry.get('md5'), allow_engine=allow_engine)
                        changed = True
            lock[item['name']] = prior
        else:
            lock[item['name']] = resolve(item, cache_dir, prior, catalogs, force=False, allow_engine=allow_engine)
            changed = True
    if changed or not is_safe_regular_file(cache_dir, 'models.lock.json', category='assets'):
        write_text_in_dir(cache_dir, 'models.lock.json', json.dumps(lock, indent=1, ensure_ascii=False), category='assets')
    write_credits(cache_dir, lock)
    return cache_dir


def generate(path, force=False, explicit_out=None):
    owner_kind, _ = _owner_of_spec(ROOT, path)
    is_scan_spec = owner_kind == 'engine' and explicit_out is None and _same_entity(os.path.abspath(path), SCANS_SPEC)
    if is_scan_spec:
        project_root, allow_engine = os.path.realpath(ROOT), True
    else:
        project_root, out_root = resolve_assets_output(ROOT, path, explicit_out=explicit_out)
        allow_engine = is_engine_project(ROOT, project_root)
    spec_dir, spec_name = os.path.split(os.path.realpath(path))
    reject_engine_generated_asset_read(ROOT, os.path.join(spec_dir, spec_name), allow_engine)
    try:
        with open_in_dir(spec_dir, spec_name, 'r', encoding='utf-8', reject_hardlinks=False) as f:
            spec = json.load(f)
    except ValueError as error:
        fail(path, f'not JSON: {error}')
    validate(spec, path)
    if is_scan_spec:
        folder = ensure_safe_cache_dir(ROOT, spec['slug'])
        guard_engine, guard_project = None, None
    else:
        folder = safe_generated_folder(ROOT, project_root, out_root, spec['slug'], category='assets')
        folder = ensure_safe_dir(ROOT, project_root, folder, category='assets')
        guard_engine, guard_project = ROOT, project_root
    prior = {}
    if is_safe_regular_file(spec_dir, 'models.lock.json', reject_hardlinks=False):
        reject_engine_generated_asset_read(ROOT, os.path.join(spec_dir, 'models.lock.json'), allow_engine)
        with open_in_dir(spec_dir, 'models.lock.json', 'r', encoding='utf-8', reject_hardlinks=False) as f:
            prior = json.load(f)
    lock, catalogs = {}, {}
    for item in spec['items']:
        try:
            lock[item['name']] = resolve(
                item, folder, prior.get(item['name']), catalogs, force,
                engine=guard_engine, project_root=guard_project, allow_engine=allow_engine,
            )
        except (urllib.error.URLError, OSError, ValueError, LookupError) as error:
            fail(path, f"{item['name']}: {error}" if not isinstance(error, LookupError) else str(error))
    write_text_in_dir(spec_dir, 'models.lock.json', json.dumps(lock, indent=1, ensure_ascii=False), reject_hardlinks=False)
    write_credits(folder, lock, engine=guard_engine, allow_engine=allow_engine)
    print(json.dumps({'slug': spec['slug'], 'items': {name: r['file'] for name, r in lock.items()}, 'ids': {name: r['id'] for name, r in lock.items()}}, ensure_ascii=False))


def self_check():
    import http.server, tempfile, threading
    global API, OUT
    blob = {'vase.gltf': b'{"asset":{"version":"2.0"}}', 'vase.bin': b'\x00' * 64, 'textures/vase_diff_1k.jpg': b'\xff\xd8jpeg', 'sky_1k.hdr': b'#?RADIANCE\n'}
    md5 = lambda key: hashlib.md5(blob[key]).hexdigest()
    hits = []
    class Mock(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            hits.append(self.path)
            url = urllib.parse.urlparse(self.path)
            if url.path == '/assets':
                kind = urllib.parse.parse_qs(url.query)['t'][0]
                body = {'models': {'ceramic_vase_01': {'name': 'Ceramic Vase 01', 'tags': ['pot', 'clean'], 'authors': {'Someone': 'All'}},
                                   'brass_vase_02': {'name': 'Brass Vase 02', 'tags': ['metal'], 'authors': {'A': 'All', 'B': 'Textures'}}},
                        'hdris': {'studio_small_09': {'name': 'Studio Small 09', 'tags': ['studio', 'indoor'], 'authors': {'Light Person': 'All'}}}}[kind]
            elif url.path == '/files/ceramic_vase_01':
                body = {'gltf': {'1k': {'gltf': {'url': f'{base}/dl/vase.gltf', 'md5': md5('vase.gltf'), 'include': {
                    'ceramic_vase_01.bin': {'url': f'{base}/dl/vase.bin', 'md5': md5('vase.bin')},
                    'textures/ceramic_vase_01_diff_1k.jpg': {'url': f'{base}/dl/textures/vase_diff_1k.jpg', 'md5': md5('textures/vase_diff_1k.jpg')}}}}}}
            elif url.path == '/files/brass_vase_02':
                body = {'gltf': {'2k': {'gltf': {'url': f'{base}/dl/vase.gltf', 'md5': 'not-the-real-md5'}}}}
            elif url.path == '/files/studio_small_09':
                body = {'hdri': {'1k': {'hdr': {'url': f'{base}/dl/sky_1k.hdr', 'md5': md5('sky_1k.hdr')}}}}
            elif url.path.startswith('/dl/'):
                data = blob[url.path[4:]]
                self.send_response(200); self.send_header('Content-Type', 'application/octet-stream'); self.end_headers(); self.wfile.write(data); return
            else:
                self.send_response(404); self.end_headers(); return
            data = json.dumps(body).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(data)
        log_message = lambda *a: None
    server = http.server.HTTPServer(('127.0.0.1', 0), Mock)
    base = f'http://127.0.0.1:{server.server_port}'
    threading.Thread(target=server.serve_forever, daemon=True).start()
    catalog = {'ceramic_vase_01': {'name': 'Ceramic Vase 01', 'tags': ['pot', 'clean']}, 'brass_vase_02': {'name': 'Brass Vase 02', 'tags': ['metal']}}
    assert pick(catalog, {'query': 'ceramic vase'}) == 'ceramic_vase_01' and pick(catalog, {'query': 'metal'}) == 'brass_vase_02'
    assert pick(catalog, {'query': 'vase'}) == 'brass_vase_02' and pick(catalog, {'query': 'zebra'}) is None and pick(catalog, {'id': 'nope'}) is None
    API = base
    with tempfile.TemporaryDirectory() as folder:
        open(os.path.join(folder, 'frameforge.json'), 'w').write(json.dumps({'engine': ROOT, 'films': 'films'}))
        OUT = os.path.join(folder, 'public', 'assets', 'generated')
        spec = os.path.join(folder, 'models.json')
        json.dump({'slug': 'fixture', 'items': [{'name': 'vase', 'query': 'ceramic vase'}, {'name': 'sky', 'kind': 'hdri', 'id': 'studio_small_09'}]}, open(spec, 'w'))
        import io, contextlib
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            generate(spec)
        lock = json.load(open(os.path.join(folder, 'models.lock.json')))
        assert lock['vase']['id'] == 'ceramic_vase_01' and lock['vase']['license'] == 'CC0' and lock['vase']['authors'] == ['Someone'], lock['vase']
        assert lock['vase']['file'] == '/assets/generated/fixture/models/vase/vase.gltf' and lock['sky']['file'] == '/assets/generated/fixture/models/sky.hdr'
        models = os.path.join(OUT, 'fixture', 'models')
        assert open(os.path.join(models, 'vase', 'vase.gltf'), 'rb').read() == blob['vase.gltf']
        assert open(os.path.join(models, 'vase', 'ceramic_vase_01.bin'), 'rb').read() == blob['vase.bin']
        assert os.path.isfile(os.path.join(models, 'vase', 'textures', 'ceramic_vase_01_diff_1k.jpg')) and os.path.isfile(os.path.join(models, 'sky.hdr'))
        assert not os.path.exists(os.path.join(OUT, 'fixture', 'CREDITS.md'))
        printed = json.loads(out.getvalue()); assert printed['ids'] == {'vase': 'ceramic_vase_01', 'sky': 'studio_small_09'}, printed
        before = len(hits)
        with contextlib.redirect_stdout(io.StringIO()):
            generate(spec)
        assert len(hits) == before, 'a locked item with its files present must not touch the network'
        write_credits(os.path.join(OUT, 'fixture'), {'x': {**lock['vase'], 'license': 'CC BY 4.0'}})
        assert 'Ceramic Vase 01 by Someone (CC BY 4.0' in open(os.path.join(OUT, 'fixture', 'CREDITS.md')).read()
        for items, expected in (([{'name': 'bad', 'query': 'zebra'}], 'no Poly Haven model matches'), ([{'name': 'brass', 'query': 'metal', 'resolution': '2k'}], 'md5'),
                                ([{'name': 'brass', 'query': 'metal', 'resolution': '4k'}], 'resolutions offered: 2k')):
            json.dump({'slug': 'fixture', 'items': items}, open(spec, 'w'))
            err = io.StringIO()
            try:
                with contextlib.redirect_stderr(err):
                    generate(spec)
                raise AssertionError(f'accepted {items}')
            except SystemExit as stop:
                assert stop.code == 1 and expected in err.getvalue(), (expected, err.getvalue())
        server.shutdown(); server.server_close()
        json.dump({'slug': 'fixture', 'items': [{'name': 'late', 'query': 'metal'}]}, open(spec, 'w'))
        err = io.StringIO()
        try:
            with contextlib.redirect_stderr(err):
                generate(spec)
            raise AssertionError('offline must fail')
        except SystemExit as stop:
            assert stop.code == 1 and 'late:' in err.getvalue(), err.getvalue()
    print('models self-check ok (pick order, glTF with includes, hdri, md5, lock skip, credits, no match, bad resolution, offline)')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args == ['--self-check']:
        self_check()
    elif args and not args[0].startswith('--') and set(args[1:]) <= {'--force'}:
        generate(args[0], '--force' in args)
    else:
        fail('models.py', 'usage: models.py <models.json> [--force] | --self-check')
