import {readFileSync, writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';

const url = path => new URL(path, import.meta.url);
const read = path => readFileSync(url(path), 'utf8').replaceAll('\r\n','\n');
function insert(src, key, replacement) {
  assert.equal(src.split(key).length, 2, 'Check integration point: '+key);
  return src.replace(key, () => replacement);
}

// Bundle an instrumented *copy* of v4, so file:// needs no fetch or shared storage.
const games = '../../Games/worry-crusher/';
const v4 = read(games+'烦恼粉碎机-第四版.html');
const swallow = "setPhase('joy');swallowed+=meal.count;";
let game = insert(v4, swallow, swallow+`
    parent.postMessage({type:'bite',session:'__SESSION__',
      mode:modeId,count:swallowed,bite:meal.count,level:meal.level,wish:achieved},'*');`);
game = insert(game, 'new ResizeObserver(sizeStage).observe(stage);', `
  new ResizeObserver(sizeStage).observe(stage);
  if (__CALM__) { $('reduced').checked=true; reduceMotion(); }
  window.addEventListener('message', e=>{
    if(e.source===parent && e.data==='pause')setPause(true);
  });`);
// A srcdoc frame may initially have a zero-size viewport. Wait for the first layout.
game = insert(game,'if(!document.hidden&&!paused()){','if(mode&&!document.hidden&&!paused()){');
new Script(game.match(/<script>([\s\S]+)<\/script>/)[1]);

// The cover uses the same palette, rig and paper characters as the actual game.
const role = JSON.parse(read('../../Characters/roles/Backspace/character.json'));
const drawing = insert(read(games+'v2/drawing.js'), "stage=$('stage')", "stage=$('illustration')");
const paper = read(games+'v4/art.js').split('function peg(');
assert.equal(paper.length,2);
const cover = ['(()=>{','const colors='+JSON.stringify(role.colors),drawing,read(games+'v4/nibble.js'),
  paper[0],read('cover.js'),'})();'].join('\n;\n');
const studio = '../../Windows/src/studio/';
const js = [read(studio+'art.js'),read(studio+'motion.js'),read('return.js'),cover,
  'const gameSource='+JSON.stringify(game).replaceAll('<','\\u003c'),read('desktop.js')].join('\n;\n');
new Script(js);
assert(!/<\/script/i.test(js));
const assets = {icon: 'data:image/png;base64,'+readFileSync(url('../../Windows/src-tauri/icons/128x128.png')).toString('base64'),
  styles: read('desktop.css'), wallpaper:read('hills.svg'), script:js};
const html = read('desktop.html.in').replaceAll(/\{\{(\w+)\}\}/g,(_,key)=>{assert(key in assets);return assets[key]});
const ids = [...html.split('<script>')[0].matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicate DOM identifiers');
const out = '游戏入口与桌面伙伴联动.html';
if(process.argv.includes('--check'))assert.ok(read(out)===html,'Run node docs/v1.6.0/build.mjs');
else writeFileSync(url(out),html);
console.log(out,Math.round(Buffer.byteLength(html)/1024)+' KiB');
