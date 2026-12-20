// No bundler or network dependencies. Source files share a single closure
// so the exported viewer also works when opened directly from disk.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = name => fs.readFileSync('src/' + name, 'utf8');
const dataURL = file => 'data:image/' + (file.endsWith('.jpg') ? 'jpeg' : 'webp')
  + ';base64,' + fs.readFileSync('art/' + file).toString('base64');
const fill = (s, token, value) => {
  if (!s.includes(token)) throw Error('Missing insertion point ' + token);
  return s.replace(token, () => value);
};
const fonts = read('fonts.css');
const cases = JSON.parse(read('studies.json')).map(({image, ...study}) =>
  ({...study, art: dataURL(image)}));
const worlds = Array.from({length: 10}, (_, n) => dataURL('w' + n + '.webp'));

// scene.js starts the streaming engine. The habitat and rig functions in
// the subsequent files close over the current cell. tail.js closes the engine
// and includes eyes.js, the two-eye drawing used by luma/.
const parts = [
  'world', 'geography', 'genes', 'skin', 'lifeplan', 'scene', 'haven', 'gait',
  'body', 'experiment', 'tail', 'lessons'
];
const engine = fill(parts.map(n => read(n + '.js')).join('\n'), '/*__EYES__*/', read('eyes.js'));
const sketches = fill(read('guide.js'), '/*__SHARED_PALETTES__*/', read('base.js'));
const client = fill(read('app.js'), '/*__SHELF_AND_STUDIES__*/', read('ui.js'));
const script = sketches + engine + '\nconst cases=' + JSON.stringify(cases)
  + ';\nconst landscapeArt=' + JSON.stringify(worlds) + ';\n' + client + '\n';
const pieces = { FONTS: fonts, STYLE: read('walk.css'), ATLAS: read('atlas.css'),
  COVER: dataURL('cover.webp'), THREE: read('three.cjs'), APP: script };
let html = read('shell.html');
for (const [token, contents] of Object.entries(pieces)) html = fill(html, '@@' + token + '@@', contents);
const info = JSON.parse(read('gallery.json'));
const gallery = fill(fill(read('gallery.html'), '@@FONTS@@', fonts), '@@GALLERY@@', JSON.stringify(info));
fs.mkdirSync('site/walk', {recursive: true});
fs.writeFileSync('Reverie-Living-Worlds.html', html);
fs.writeFileSync('site/walk/index.html', html);
fs.writeFileSync('site/index.html', gallery);
console.log('Built the standalone viewer and site. ' + cases.length + ' studies, '
  + info.films.length + ' films and ' + info.entries.length + ' stills.');

