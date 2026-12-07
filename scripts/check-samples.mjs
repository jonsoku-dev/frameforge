import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {ENGINE} from '../bin/frameforge.mjs';

const renders = join(ENGINE, 'renders');
mkdirSync(renders, {recursive: true});
const output = mkdtempSync(join(renders, 'sample-check-'));
const requested = new Set(process.argv.slice(2));
console.log(output);

for (const directory of ['examples/samples', 'styles']) {
  const styles = directory === 'styles';
  for (const item of readdirSync(join(ENGINE, directory), {withFileTypes: true})) {
    if (!item.isDirectory()) continue;
    const entry = join(directory, item.name, ...(styles ? ['sample'] : []), 'entry.tsx');
    if (!existsSync(join(ENGINE, entry))) continue;
    const composition = readFileSync(join(ENGINE, entry), 'utf8').match(/<Composition id="([^"]+)"/)?.[1];
    if (!composition) throw new Error(`Missing composition ID in ${entry}`);
    if (process.argv.length > 2 && !requested.delete(composition)) continue;
    const video = join(output, `${composition}.mp4`);
    const render = spawnSync(process.execPath, ['scripts/render.mjs', entry, composition, video, '--concurrency', '4'], {cwd: ENGINE, stdio: 'inherit'});
    if (render.status !== 0) {
      console.error(`${composition}: render failed (${render.error ?? render.status})`);
      process.exitCode = 1;
      continue;
    }
    const check = spawnSync(process.execPath, ['bin/frameforge.mjs', 'check', video, '--film', dirname(join(ENGINE, entry))], {cwd: ENGINE, stdio: 'inherit'});
    console.log(`${composition}: check exit ${check.status}`);
    if (check.status !== 0) process.exitCode = 1;
    const motion = `${video}.motion.json`;
    if (!existsSync(motion) || !Array.isArray(JSON.parse(readFileSync(motion, 'utf8')).audit)) {
      console.error(`${composition}: missing text-clip audit`);
      process.exitCode = 1;
    }
  }
}
if (requested.size) throw new Error(`Unknown sample composition: ${[...requested].join(', ')}`);
