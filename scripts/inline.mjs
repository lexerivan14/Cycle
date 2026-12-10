// Inline the built JS and CSS into one self-contained HTML file
// (dist-single/index.html) for hosts that serve a single document.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
let html = readFileSync(join(dist, 'index.html'), 'utf8');

html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g, (_, p) => {
  const css = readFileSync(join(dist, p), 'utf8');
  return `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
});

let scripts = '';
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/g, (_, p) => {
  const js = readFileSync(join(dist, p), 'utf8');
  scripts += `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`;
  return '';
});
// Scripts go last in <body> so the loading text shows first.
html = html.replace('</body>', `${scripts}</body>`);

if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('An asset reference was not inlined.');
mkdirSync(join(root, 'dist-single'), { recursive: true });
writeFileSync(join(root, 'dist-single', 'index.html'), html);
console.log(`dist-single/index.html: ${(html.length / 1024).toFixed(1)} KB`);
