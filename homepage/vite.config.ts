import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        → build normal para a Vercel (dist/ com assets separados e cache por hash)
// `npm run build:single` → um único index.html (usado só para o preview de aprovação)
export default defineConfig(({ mode }) => ({
  base: '/homepage/',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    target: 'es2020',
  },
}));
