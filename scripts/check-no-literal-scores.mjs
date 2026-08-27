import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const roots = ['app', 'lib', 'config'];
const forbidden = /\b(1[01][0-9]|120|9[0-9])\s*\/\s*120|total\s*:\s*10[0-9]/g;
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory()
    ? files(path.join(directory, entry.name))
    : /\.(ts|tsx)$/.test(entry.name) ? [path.join(directory, entry.name)] : []));
  return nested.flat();
}
const violations = [];
for (const root of roots) for (const file of await files(root)) {
  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(forbidden)) violations.push(`${file}:${source.slice(0, match.index).split('\n').length}: ${match[0]}`);
}
if (violations.length) {
  process.stderr.write(`Literal score found — scores must be computed\n${violations.join('\n')}\n`);
  process.exit(1);
}
