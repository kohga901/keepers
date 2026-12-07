import { cp, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(project, 'dist');
const destination = path.resolve(project, '../public/tutorial');

// Merge only the docs output so the separately exported Expo player survives.
const entries = await readdir(output);
if (!entries.includes('index.html') || entries.includes('player')) {
  throw new Error('Expected a built documentation site without an Expo player directory');
}
await mkdir(destination, { recursive: true });
for (const entry of entries) {
  await cp(path.join(output, entry), path.join(destination, entry), { recursive: true });
}
