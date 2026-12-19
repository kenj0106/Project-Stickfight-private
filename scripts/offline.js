// Produce a portable file without a runtime loader or third-party bundler.
// Import maps allow the original module graph to run from embedded data URLs.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
const read = (file) => readFileSync(file, 'utf8');
const data = (type, buffer) => 'data:' + type + ';base64,' + Buffer.from(buffer).toString('base64');
const imports = {};
for (const file of readdirSync('js').filter((name) => name.endsWith('.js'))) {
  const source = read('js/' + file).replace(/from\s+(['"])\.\//g, 'from $1stickfight/');
  imports['stickfight/' + file] = data('text/javascript', source);
}
const licenses = readdirSync('assets/fonts')
  .filter((n) => n.endsWith('.txt'))
  .map((file) => read('assets/fonts/' + file))
  .join('\n');
const style = (read('css/game.css') + '\n' + read('css/mobile.css')).replace(
  /url\(['"]?\.\.\/(assets\/fonts\/[\w.-]+)['"]?\)/g,
  (_, file) => 'url(' + data('font/woff2', readFileSync(file)) + ')'
);
const html = read('index.html')
  .replace('./assets/mark.svg', data('image/svg+xml', readFileSync('assets/mark.svg')))
  .replace(/<link rel="preload"[^>]+>/, '')
  .replace(/(?:<link rel="stylesheet"[^>]+>\s*)+/, () => '<style>' + style + '</style>')
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => `
    <script type="importmap">${JSON.stringify({ imports })}</script>
    <script type="module">import 'stickfight/main.js';</script>
    <!-- Font credits and licenses
    ${licenses}
    -->`
  );
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Project-Stickfight.html', html);
console.log('Wrote dist/Project-Stickfight.html');
