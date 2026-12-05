import {constants, lstatSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../styles/', import.meta.url));

function assertLocalEntry(file, directory = false) {
  const entry = lstatSync(file);
  if (!(directory ? entry.isDirectory() : entry.isFile())) throw new Error(`유효한 스타일 경로가 아닙니다: ${file}`);
}

function readCatalogFile(file) {
  assertLocalEntry(file);
  return readFileSync(file, {encoding: 'utf8', flag: constants.O_RDONLY | constants.O_NOFOLLOW});
}

function styles() {
  assertLocalEntry(root, true);
  return readdirSync(root, {withFileTypes: true})
    .filter(entry => entry.isDirectory() && /^[a-z]+(?:-[a-z]+)*$/.test(entry.name))
    .map(({name}) => {
      const folder = join(root, name);
      if (!lstatSync(join(folder, 'style.json'), {throwIfNoEntry: false})?.isFile()) return null;
      const style = JSON.parse(readCatalogFile(join(folder, 'style.json')));
      if (style.id !== name) throw new Error(`스타일 ID와 폴더 이름이 다릅니다: ${name}`);
      return style;
    })
    .filter(Boolean)
    .sort((a, b) => a.number - b.number);
}

export function listStyles(query = '') {
  const term = query.trim().normalize('NFC').toLowerCase();
  const matches = value => value !== null && typeof value === 'object'
    ? Object.values(value).some(matches)
    : String(value).normalize('NFC').toLowerCase().includes(term);
  return styles()
    .filter(matches)
    .map(({id, number, name, pack, summary}) => ({id, number, name, pack, summary}));
}

export function getStyle(key) {
  const match = styles().find(style => key === style.id || (/^\d+$/.test(key) && Number(key) === style.number));
  if (!match) throw new Error(`스타일을 찾을 수 없습니다: ${key}`);
  const {id} = match;
  const folder = join(root, id);
  const guide = readCatalogFile(join(folder, 'STYLE.md'));
  assertLocalEntry(join(folder, 'kit.tsx'));
  assertLocalEntry(join(folder, 'sample'), true);
  assertLocalEntry(join(folder, 'sample/entry.tsx'));
  assertLocalEntry(join(folder, 'sample.png'));
  const importPath = `frameforge/styles/${id}/kit`;
  const exports = JSON.parse(readCatalogFile(join(root, 'kit-api.json')))[id];
  if (!exports) throw new Error(`스타일 키트 사용법이 없습니다: ${id}. npm run build:mcp`);
  return {
    style: match,
    guide,
    kit: {
      importPath,
      example: `import {StyleCanvas} from '${importPath}';\n\nexport const Scene = () => <StyleCanvas />;`,
      exports,
    },
    sample: {entry: `styles/${id}/sample/entry.tsx`, poster: `styles/${id}/sample.png`},
  };
}
