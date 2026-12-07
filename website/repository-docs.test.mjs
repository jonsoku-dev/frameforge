import assert from 'node:assert/strict';
import {existsSync, globSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {docsInclude, repository, repositoryLinks} from './repository-docs.mjs';

function linksFrom(file, urls) {
  const children = urls.map(url => ({type: 'link', url}));
  const path = fileURLToPath(new URL(`../${file}`, import.meta.url));
  repositoryLinks()({type: 'root', children}, {path});
  return children.map(child => child.url);
}

test('repository Markdown resolves to site pages, with code and license links on GitHub', () => {
  assert.deepEqual(linksFrom('docs/README.md', [
    '../README.md',
    'install.md?source=index#요구-사항',
    './samples/',
    '../LICENSE',
    '../examples/samples/cafe-morning/',
    'https://grok.com/builders',
    '#samples',
  ]), [
    '/website/docs/index.md',
    '/docs/install.md?source=index#요구-사항',
    '/docs/samples/README.md',
    `${repository}/blob/main/LICENSE`,
    `${repository}/tree/main/examples/samples/cafe-morning`,
    'https://grok.com/builders',
    '#samples',
  ]);
});

test('translated pages resolve their peers and the original repository docs', () => {
  assert.deepEqual(linksFrom('website/i18n/ja/docusaurus-plugin-content-docs/current/website/docs/grok-build.md', [
    './quickstart.md',
    `${repository}/blob/main/docs/reference/api.md`,
  ]), ['/website/docs/quickstart.md', '/docs/reference/api.md']);
});

test('each localized entry point has a translation and every translation has a source', () => {
  const root = new URL('../', import.meta.url);
  const sources = new Set(globSync(docsInclude, {cwd: fileURLToPath(root)}));
  for (const locale of ['en', 'ko', 'ja']) {
    const localized = new URL(`website/i18n/${locale}/docusaurus-plugin-content-docs/current/`, root);
    const required = ['docs/README.md'];
    if (locale !== 'en') required.push(...globSync('website/docs/*.md', {cwd: fileURLToPath(root)}));
    assert.deepEqual(required.filter(file => !existsSync(new URL(file, localized))), [], `Missing ${locale} entry points`);
    const orphaned = globSync('**/*.md', {cwd: fileURLToPath(localized)}).filter(file => !sources.has(file));
    assert.deepEqual(orphaned, [], `Orphaned ${locale} translations`);
  }
});
