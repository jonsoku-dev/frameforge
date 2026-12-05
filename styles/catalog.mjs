import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../styles/', import.meta.url));

export function listStyles(query = '') {
  const term = query.trim().normalize('NFC').toLowerCase();
  return readdirSync(root, {withFileTypes: true})
    .filter(entry => entry.isDirectory() && /^[a-z]+(?:-[a-z]+)*$/.test(entry.name))
    .map(({name}) => JSON.parse(readFileSync(join(root, name, 'style.json'), 'utf8')))
    .filter(style => JSON.stringify(style).normalize('NFC').toLowerCase().includes(term))
    .sort((a, b) => a.number - b.number)
    .map(({id, number, name, pack, summary}) => ({id, number, name, pack, summary}));
}

export function getStyle(key) {
  const match = listStyles().find(style => key === style.id || (/^\d+$/.test(key) && Number(key) === style.number));
  if (!match) throw new Error(`스타일을 찾을 수 없습니다: ${key}`);
  const {id} = match;
  const folder = join(root, id);
  const importPath = `frameforge/styles/${id}/kit`;
  return {
    style: JSON.parse(readFileSync(join(folder, 'style.json'), 'utf8')),
    guide: readFileSync(join(folder, 'STYLE.md'), 'utf8'),
    kit: {
      importPath,
      example: `import {StyleCanvas} from '${importPath}';\n\nexport const Scene = () => <StyleCanvas />;`,
    },
    sample: {entry: `styles/${id}/sample/entry.tsx`, poster: `styles/${id}/sample.png`},
  };
}
