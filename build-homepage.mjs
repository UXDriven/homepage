import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const apps = ['production', 'homepage'];
for (const name of apps) {
  const app = join(root, name);
  execFileSync(npm, ['run', 'build'], { cwd: app, stdio: 'inherit', shell: process.platform === 'win32' });
  if (!existsSync(join(app, 'dist', 'index.html'))) throw new Error('Build ausente: ' + name);
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(join(root, 'production', 'dist'), output, { recursive: true });
cpSync(join(root, 'homepage', 'dist'), join(output, 'homepage'), { recursive: true });
if (existsSync(join(root, 'robots.txt'))) cpSync(join(root, 'robots.txt'), join(output, 'robots.txt'));
console.log('Scroll V2 em /; ambiente de testes independente em /homepage.');
