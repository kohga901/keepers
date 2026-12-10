import { spawnSync } from 'node:child_process';
import { cp, mkdir, symlink, lstat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const directory = fileURLToPath(new URL('../screenshots/', import.meta.url));
const output = fileURLToPath(new URL('../../../artifacts/tutorial-capture/public/', import.meta.url));
const cli = fileURLToPath(new URL('../../../Keepers/node_modules/expo/bin/cli', import.meta.url));
const modules = new URL('../screenshots/node_modules', import.meta.url);
if (!await lstat(modules).catch(() => null)) {
  await symlink(fileURLToPath(new URL('../../../Keepers/node_modules', import.meta.url)), modules, 'junction');
}
const result = spawnSync(process.execPath, [cli, 'export', '--platform', 'web', '--output-dir', output], {
  cwd: directory, stdio: 'inherit', env: { ...process.env, EXPO_NO_DOTENV: '1' },
});
if (result.status !== 0) process.exit(result.status ?? 1);
await mkdir(new URL('../../../artifacts/tutorial-capture/public/images/', import.meta.url), { recursive: true });
await cp(new URL('../../public/images/preview/', import.meta.url), new URL('../../../artifacts/tutorial-capture/public/images/preview/', import.meta.url), { recursive: true });
console.log(`Capture preview: ${output}`);
