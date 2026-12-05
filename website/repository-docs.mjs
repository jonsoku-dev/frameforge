import {existsSync, statSync} from 'node:fs';
import {dirname, isAbsolute, join, matchesGlob, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export const repository = 'https://github.com/jonsoku-dev/frameforge';
export const docsInclude = [
  'website/docs/*.md',
  'website/README.md',
  'docs/**/*.md',
  'examples/**/*.md',
  'skills/**/*.md',
  'agents/*.md',
  'commands/*.md',
  'compatibility/*.md',
  '{AGENTS,CLAUDE,CHANGELOG,CONTRIBUTING,SECURITY,THIRD_PARTY_NOTICES}.md',
];

const root = fileURLToPath(new URL('../', import.meta.url));
const githubFile = `${repository}/blob/main/`;
const githubDirectory = `${repository}/tree/main/`;
const homepage = 'website/docs/index.md';

function repositoryPath(file) {
  return relative(root, file).split(sep).join('/');
}

function rewriteLink(url, sourcePath) {
  const ownGitHubLink = [githubFile, githubDirectory].find(prefix => url.startsWith(prefix));
  if (!ownGitHubLink && /^(?:[a-z][a-z\d+.-]*:|\/\/|#|\?)/i.test(url)) return url;

  const [, pathname, suffix] = (ownGitHubLink ? url.slice(ownGitHubLink.length) : url).match(/^([^?#]*)(.*)$/);
  if (!pathname) return url;

  const source = repositoryPath(sourcePath).replace(
    /^website\/i18n\/[^/]+\/docusaurus-plugin-content-docs\/current\//,
    '',
  );
  const sourceDirectory = dirname(join(root, source));
  const path = decodeURIComponent(pathname);
  const target = resolve(ownGitHubLink || path.startsWith('/') ? root : sourceDirectory, path.replace(/^\//, ''));
  const targetPath = repositoryPath(target);
  if (targetPath === '..' || targetPath.startsWith('../') || isAbsolute(targetPath)) return url;
  if (!existsSync(target)) return url;

  const isDirectory = statSync(target).isDirectory();
  const markdown = targetPath === 'README.md' ? homepage : isDirectory ? `${targetPath}/README.md` : targetPath;
  if (docsInclude.some(pattern => matchesGlob(markdown, pattern)) && existsSync(join(root, markdown))) {
    return `/${markdown}${suffix}`;
  }

  const base = isDirectory ? githubDirectory : githubFile;
  return `${base}${targetPath.split('/').map(encodeURIComponent).join('/')}${suffix}`;
}

export function repositoryLinks() {
  return (tree, file) => {
    function walk(node) {
      if (node.type === 'link' || node.type === 'definition') {
        node.url = rewriteLink(node.url, file.path);
      }
      node.children?.forEach(walk);
    }
    walk(tree);
  };
}
