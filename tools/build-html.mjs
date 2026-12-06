import {readFile, readdir, writeFile} from 'node:fs/promises';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gameFiles, spriteRoot} from './game-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file, encoding) => readFile(join(root, file), encoding);
const pixi = 'node_modules/pixi.js/dist/pixi.mjs';
const mime = {'.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav'};
const rendered = spriteRoot + 'rendered/';
const files = (await gameFiles(root)).filter(file => Object.hasOwn(mime, extname(file)));
for (const entry of await readdir(join(root, rendered), {withFileTypes: true})) {
  if (entry.isFile() && Object.hasOwn(mime, extname(entry.name))) files.push(rendered + entry.name);
}
const assets = Object.fromEntries(await Promise.all(files.map(async file => [
  file, [mime[extname(file)], await read(file, 'base64')]
])));

const modules = {'pixi.js': await read(pixi, 'base64')};
for (const name of await readdir(join(root, 'src'))) {
  if (!name.endsWith('.js') || ['startup.js', 'sprite-test.js'].includes(name)) continue;
  const source = (await read('src/' + name, 'utf8'))
    .replace(/(\bfrom\s*['"])\.\/([^'"]+)(['"])/g, '$1afterlight/$2$3');
  modules['afterlight/' + name] = Buffer.from(source).toString('base64');
}

const css = await read('style.css', 'utf8');
const startup = (await read('src/startup.js', 'utf8'))
  .replace("game.src = 'src/game.js';", "game.src = imports['afterlight/game.js'];");
const bootstrap = `(() => {
  const assets = JSON.parse(document.getElementById('packed-assets').textContent);
  const modules = JSON.parse(document.getElementById('packed-modules').textContent);
  const blobUrl = (base64, type) => {
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], {type}));
  };
  const urls = new Map();
  globalThis.afterlightAssetUrl = path => {
    if (!urls.has(path)) {
      if (!Object.hasOwn(assets, path)) throw new Error('Missing packed asset: ' + path);
      const [type, data] = assets[path];
      urls.set(path, blobUrl(data, type));
      delete assets[path];
    }
    return urls.get(path);
  };
  for (const image of document.querySelectorAll('img[data-packed-src]')) {
    image.src = globalThis.afterlightAssetUrl(image.dataset.packedSrc);
  }
  const imports = Object.fromEntries(Object.entries(modules).map(([name, data]) =>
    [name, blobUrl(data, 'text/javascript')]));
  document.getElementById('packed-assets').remove();
  document.getElementById('packed-modules').remove();
  const map = document.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify({imports});
  document.head.appendChild(map);
  ${startup}
})();`;
const html = (await read('index.html', 'utf8'))
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace(/<script type="importmap">[^<]*<\/script>/, '')
  .replace(/(<img\s+)src=/g, '$1data-packed-src=')
  .replace('<script src="src/startup.js"></script>', () =>
    `<script type="application/json" id="packed-assets">${JSON.stringify(assets)}</script>
<script type="application/json" id="packed-modules">${JSON.stringify(modules)}</script>
<script>${bootstrap}</script>`);

await writeFile(join(root, 'Afterlight.html'), html);
console.log('Created Afterlight.html');
