import {spawnSync} from 'node:child_process';
import {access, copyFile, cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {platform} from 'node:process';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SOUND_VOLUMES} from '../src/game-audio.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = join(root, '.tools', 'afterlight-android');
const output = join(root, 'Afterlight-debug.apk');
const native = join(root, 'android-test');
const windows = platform === 'win32';
const executable = name => windows ? name + '.exe' : name;
const compareVersions = new Intl.Collator('en', {numeric: true}).compare;

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}
async function newest(directory, prefix, expectedFile) {
  const versions = (await readdir(directory)).filter(name => name.startsWith(prefix)).sort(compareVersions).reverse();
  for (const version of versions) {
    const path = join(directory, version);
    if (await exists(join(path, expectedFile))) return path;
  }
  throw Error('Missing ' + expectedFile + ' in ' + directory);
}
function run(program, args, cwd = root) {
  const result = spawnSync(program, args, {cwd, stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(program + ' exited with status ' + result.status);
}
async function copyAsset(file, web) {
  const to = join(web, file);
  await mkdir(dirname(to), {recursive: true});
  await copyFile(join(root, file), to);
}

const sdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME || (windows ? 'E:/SDKFiles' : '');
if (!sdk || !await exists(sdk)) throw Error('Set ANDROID_SDK_ROOT to the installed Android SDK.');
const buildTools = await newest(join(sdk, 'build-tools'), '', executable('aapt2'));
const androidJar = join(await newest(join(sdk, 'platforms'), 'android-', 'android.jar'), 'android.jar');
const jdk = name => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', executable(name)) : executable(name);

await mkdir(cache, {recursive: true});
const build = await mkdtemp(join(cache, 'build-'));
const web = join(build, 'assets');
const classes = join(build, 'classes');
await mkdir(web);
await mkdir(classes);
try {
  const art = [
    'afterlight-title.png', 'MENUMUSIC.mp3', 'ingamemusic.mp3', 'katana-courier-actions-v1.png', 'officer-katana-collapse-v1.png',
    'pursuer-drone-v2.png', 'character-courier-v1.png', 'character-pixel-actions-v2.png',
    'character-illustratedEDIT.png', 'character-pixel.png', 'character-illustrated.png',
    'character-pixel-run-v2.png', 'district-mid-v2.png', 'background-pixel.png', 'background-illustrated.png',
    'scenery-car-v1.png', 'scenery-drone-v1.png', 'scenery-ad-tower-v1.png', 'traversal-actions-v1.png',
    'hand-vault-v1.png', 'encounter-actions-v3.png', 'balcony-residents-v1.png',
    'env1-far-v3.png', 'env2-far-v3.png', 'env2-mid-v3.png', 'env3-garden-rooftops.png', 'pixelod/hud-coin.png', 'sniper-connected-v2.png',
    'sniper-connected-down-v2.png', 'baton-officer-actions-v1.png', 'wet-catwalk-facade-v1.png',
    'wet-catwalk-facade-v1.json', 'landing-glass-actions-v1.png', 'runner-props-v1.png',
    'indoor-lab-back-v2.png', 'indoor-lab-mid-v2.png', 'indoor-lab-props-v3.png',
    'mantle-step-pixel-v3.png', 'mantle-step-v2.png', 'encounter-actions-pixel-v4.png',
    'shoulder-throw-bat-officer.png', 'shoulder-throw-pair-v2.png', 'wall-climb-reference-v1.png',
    'boost-skate-v1.png', 'pixelod/bat-officer-fullbody.sheet.png', 'pixelod/bat-officer-fullbody.sheet.json',
    'courier-pixel-v2/courier-pixel-v2.sheet.png', 'courier-pixel-v2/courier-pixel-v2.sheet.json',
    'courier-pixel-v2/display.json',
    ...['32','48','redrawn'].flatMap(variant => ['.sheet.png','.sheet.json','-display.json']
      .map(ext => 'pixelod/run-' + variant + ext)),
    ...Object.keys(SOUND_VOLUMES).map(name => 'audio/' + name + '.wav'),
  ];
  const spriteRoot = 'Assets/Sprites/';
  const spriteConfig = JSON.parse(await readFile(join(root, spriteRoot, 'animations.json'), 'utf8'));
  const files = ['index.html','style.css','node_modules/pixi.js/dist/pixi.mjs',
    ...art.map(file => 'CodexAsset/' + file),
    spriteRoot + 'animations.json',
    ...Object.values(spriteConfig.animations).map(({image}) => spriteRoot + image)];
  await Promise.all(files.map(file => copyAsset(file, web)));
  await cp(join(root, 'src'), join(web, 'src'), {recursive: true});
  await cp(join(root, spriteRoot, 'rendered'), join(web, spriteRoot, 'rendered'), {recursive: true});
  // Android WebViews can run ES modules even when they lack import-map support.
  const entry = join(web, 'index.html');
  await writeFile(entry, (await readFile(entry, 'utf8')).replace(/<script type="importmap">[^<]*<\/script>/, ''));
  const sourceFolder = join(web, 'src');
  for (const file of await readdir(sourceFolder)) {
    if (!file.endsWith('.js')) continue;
    const path = join(sourceFolder, file);
    const source = await readFile(path, 'utf8');
    const resolved = source.replace(/(\bfrom\s*['"])pixi\.js(['"])/g, '$1../node_modules/pixi.js/dist/pixi.mjs$2');
    if (source !== resolved) await writeFile(path, resolved);
  }

  const resources = join(build, 'resources.zip');
  const unsigned = join(build, 'unsigned.apk');
  const aligned = join(build, 'aligned.apk');
  const signed = join(build, 'signed.apk');
  const key = join(cache, 'debug.p12');
  const aapt2 = join(buildTools, executable('aapt2'));
  run(aapt2, ['compile','--dir',join(native, 'res'),'-o',resources]);
  run(aapt2, ['link','-I',androidJar,'--manifest',join(native,'AndroidManifest.xml'),
    '-o',unsigned,resources]);

  const javaFolder = join(native, 'src/com/afterlight/runner');
  const sources = (await readdir(javaFolder)).filter(file => file.endsWith('.java')).map(file => join(javaFolder, file));
  run(jdk('javac'), ['--release','8','-classpath',androidJar,'-d',classes,...sources]);
  const packageFolder = join(classes, 'com/afterlight/runner');
  const classFiles = (await readdir(packageFolder)).map(file => join(packageFolder, file));
  run(jdk('java'), ['-cp',join(buildTools,'lib/d8.jar'),'com.android.tools.r8.D8','--lib',androidJar,
    '--min-api','26','--output',build,...classFiles]);
  // AAPT2 on Windows can emit backslashes in nested asset entry names.
  run(jdk('jar'), ['--update','--no-compress','--file',unsigned,'-C',build,'classes.dex','-C',build,'assets']);
  const archive = spawnSync(jdk('jar'), ['--list','--file',unsigned], {encoding:'utf8'});
  if (archive.error) throw archive.error;
  const entries = new Set(archive.stdout.split(/\r?\n/));
  if (archive.status !== 0 || [...entries].some(entry => entry.startsWith('assets/') && entry.includes('\\')) ||
      [...files, 'src/startup.js', 'src/game.js'].some(file => !entries.has('assets/' + file))) {
    throw Error('APK asset paths are missing or use nonstandard separators.');
  }
  run(join(buildTools,executable('zipalign')), ['-f','4',unsigned,aligned]);

  if (!await exists(key)) {
    run(jdk('keytool'), ['-genkeypair','-keyalg','RSA','-keysize','2048','-validity','10000',
      '-keystore',key,'-storepass','android','-alias','afterlightdebug','-dname','CN=Afterlight Debug']);
  }
  const signer = ['-jar',join(buildTools,'lib/apksigner.jar')];
  run(jdk('java'), [...signer,'sign','--ks',key,'--ks-pass','pass:android','--ks-key-alias','afterlightdebug','--out',signed,aligned]);
  run(jdk('java'), [...signer,'verify','--verbose',signed]);
  await copyFile(signed, output);
  console.log('Created ' + output);
} finally {
  if (dirname(resolve(build)) === resolve(cache)) await rm(build, {recursive: true, force: true});
}
