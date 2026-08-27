import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory()
    ? files(path.join(directory, entry.name))
    : /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [path.join(directory, entry.name)] : []));
  return nested.flat();
}

const roots = ['app', 'lib', 'config', 'content'];
const sourceFiles = (await Promise.all(roots.map(files))).flat().map((file) => path.normalize(file));
const sourceSet = new Set(sourceFiles);
const reachable = new Set((await files('app')).map((file) => path.normalize(file)));
const queue = [...reachable];

async function resolveImport(fromFile, specifier) {
  if (!specifier.startsWith('@/') && !specifier.startsWith('.')) return null;
  const base = specifier.startsWith('@/')
    ? path.resolve(specifier.slice(2))
    : path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')];
  for (const candidate of candidates) {
    try {
      await access(candidate);
      const relative = path.normalize(path.relative(process.cwd(), candidate));
      if (sourceSet.has(relative)) return relative;
    } catch { /* try the next supported TypeScript path */ }
  }
  return null;
}

while (queue.length) {
  const file = queue.shift();
  const source = await readFile(file, 'utf8');
  const imports = [...source.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
  for (const specifier of imports) {
    const resolved = await resolveImport(file, specifier);
    if (resolved && !reachable.has(resolved)) { reachable.add(resolved); queue.push(resolved); }
  }
}

const dead = sourceFiles.filter((file) => !file.startsWith(`app${path.sep}`) && !reachable.has(file));
if (dead.length) {
  process.stderr.write(`Engine modules not reachable from app:\n${dead.map((file) => `DEAD: ${file}`).join('\n')}\n`);
  process.exit(1);
}
