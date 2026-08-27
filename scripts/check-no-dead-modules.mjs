import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory()
    ? files(path.join(directory, entry.name))
    : entry.name.endsWith('.ts') ? [path.join(directory, entry.name)] : []));
  return nested.flat();
}
const appSource = (await Promise.all((await files('app')).map((file) => readFile(file, 'utf8')))).join('\n');
const dead = [];
for (const root of ['lib', 'config', 'content']) for (const file of await files(root)) {
  const moduleName = `@/${file.replaceAll('\\', '/').replace(/\.ts$/, '')}`;
  if (!appSource.includes(moduleName)) dead.push(file);
}
if (dead.length) {
  process.stderr.write(`Engine modules not reachable from app:\n${dead.map((file) => `DEAD: ${file}`).join('\n')}\n`);
  process.exit(1);
}
