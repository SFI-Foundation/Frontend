// Discover independent Node suites. The two Flask bridge suites take explicit
// Python/backend/build arguments and run separately as documented in README.
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bridges = new Set(['test-sfi-integration.mjs', 'test-sfi-gear-integration.mjs']);
const files = ['scripts', 'tests'].flatMap(dir => readdirSync(new URL(`../${dir}/`, import.meta.url))
  .filter(name => name.endsWith('.mjs') && !bridges.has(name))
  .map(name => `${dir}/${name}`))
  .filter(file => /from ['"]node:test['"]/.test(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')))
  .sort();
const result = spawnSync(process.execPath, ['--test', '--test-isolation=none', ...files], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
