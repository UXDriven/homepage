import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const app = join(root, 'homepage');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
if (!existsSync(join(root, 'index.html'))) throw new Error('Site original ausente. Build interrompido.');
execFileSync(npm, ['run', 'build'], { cwd: app, stdio: 'inherit', shell: process.platform === 'win32' });
if (!existsSync(join(app, 'dist', 'index.html'))) throw new Error('Build da nova homepage ausente.');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
const excluded = new Set(['homepage', 'dist', 'node_modules', 'build-homepage.mjs', 'vercel.json']);
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.name.startsWith('.') || excluded.has(entry.name) || entry.name.endsWith('.zip')) continue;
  cpSync(join(root, entry.name), join(output, entry.name), { recursive: true });
}
cpSync(join(app, 'dist'), join(output, 'homepage'), { recursive: true });
console.log('Site original preservado em dist/; nova pagina em dist/homepage/.');
