// Compile the local role sources for the two existing native web views. No network or npm dependencies.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

const root = dirname(fileURLToPath(import.meta.url));
const file = name => join(root, name);
const read = name => readFileSync(file(name), "utf8").replace(/\r\n/g, "\n");
const json = name => JSON.parse(read(name));
const hash = data => createHash("sha256").update(data).digest("hex");
const args = process.argv.slice(2);
const check = args[0] === "--check";
const only = args[0] === "--only" && args[1];
const roster = json("roster.json");
const ids = Object.keys(roster);
assert(!args.length || (check && args.length === 1) || (args.length === 2 && ids.includes(only)),
  "Usage: node Characters/build.mjs [--check | --only C]");
assert.deepEqual(readdirSync(file("roles"), {withFileTypes:true}).filter(d => d.isDirectory()).map(d => d.name).sort(),
  [...ids].sort(), "Unexpected or missing role directory");
const {closet, dyeBox} = json("engine/wardrobe.json");
const engine = 1;
const shifts = json("engine/shifts.json");
assert.deepEqual(Object.keys(shifts), ids, "Shift dialogue roster");
const groups = ["letters", "digits", "marks", "system", "function", "nav", "pad"];
const scenes = ["near","hover","pat","trick","combo","jump","drag","land","hide","peek","reunion"];
const sceneLabels = ["靠近","悬停","摸头","点身体","三连击","蓄力弹射","拖动","落地","躲藏","藏边探头","重逢"];
const voices = {pat:6,trick:8,combo:6,jump:6,land:6,hide:6,reunion:8,wear:4};
const color = value => /^#[\da-f]{6}$/i.test(value);
const strings = (values, length) => Array.isArray(values) && values.length === length &&
  values.every(v => typeof v === "string" && v.trim());
const range = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const outfits = new Set();
const names = new Set();

function loadRole(id) {
  assert(/^[A-Za-z][A-Za-z0-9]*$/.test(id), id);
  const dir = "roles/" + id + "/";
  assert(strings(shifts[id],4) && shifts[id].slice(0,2).every(x=>/\p{Script=Han}/u.test(x))
    && shifts[id].slice(2).every(x=>/^[ -~]+$/.test(x)), id + " bilingual shifts");
  const c = json(dir + "character.json");
  const {actions, motion} = json(dir + "interaction.json");
  const dialogue = json(dir + "dialogue.json");
  const artwork = read(dir + "artwork.js").trim();
  const animation = read(dir + "animation.js").trim();
  const reaction = existsSync(file(dir + "interaction.js")) ? read(dir + "interaction.js").trim() : "";
  assert.equal(c.id, id, "Directory and character ID must match");
  assert.equal(c.key, roster[id], id + " would change the saved key mapping");
  assert.equal(c.engine, engine, id + " incompatible engine");
  assert(/^\d+\.\d+\.\d+$/.test(c.version) && groups.includes(c.group), id + " version/group");
  assert(strings([c.zh,c.en,c.legend,c.persona.title,c.persona.quote],5) && color(c.persona.accent), id + " identity");
  assert(strings(c.line,2) && strings(c.hello,2) && strings(c.colors,4) && c.colors.every(color), id + " palette/copy");
  const {hat, eyes, neck, tone} = c.look;
  for (const slot of ["hat","eyes","neck"]) {
    assert(closet[slot].some(item => item[0] === c.look[slot]), id + " unknown " + slot);
  }
  const outfit = [hat,eyes,neck].join("/");
  assert(!outfits.has(outfit) && Number.isInteger(tone) && dyeBox[tone], id + " duplicate outfit or missing dye");
  outfits.add(outfit);
  assert(/^[A-Za-z_]\w*$/.test(c.draw) && !names.has(c.draw), id + " drawing name");
  names.add(c.draw);
  for (const source of [artwork, animation]) assert(source.startsWith(`function ${c.draw}()`), id + " drawing function");
  if (reaction) assert(reaction.startsWith(`function react_${id}(`), id + " reaction function");
  assert(Object.keys(actions).length === scenes.length && scenes.every(k => strings(actions[k],4)), id + " actions");
  assert(Object.keys(dialogue).length === Object.keys(voices).length &&
    Object.entries(voices).every(([k,n]) => strings(dialogue[k],n)), id + " dialogue");
  assert(strings([motion.fx],1) && range(motion.tip,-180,180), id + " effect/angle");
  if (motion.rig) {
    const options = {
      rig:"wing fin paw mech spark", limb:"beat lean lift wave reach", vibe:"bouncy bold grace chill quirky shy",
      hide:"cling dive blink peek roll", reunion:"pounce splash twirl parade bounce"
    };
    for (const [key,values] of Object.entries(options)) {
      assert(values.split(" ").includes(motion[key]), id + " invalid " + key);
    }
    assert(range(motion.tempo,.6,1.6) && range(motion.amp,.6,1.4) && typeof motion.water === "boolean", id+" tempo/amp/water");
    assert(strings(motion.jumps,4) && motion.jumps.every(j => "hop3 glide spin float breach flip dive rocket slam backflip".split(" ").includes(j)), id + " jumps");
    assert(Array.isArray(motion.tricks) && motion.tricks.length === 4 && motion.tricks.every(t =>
      strings(t,2) && "act hover spin bounce leap dive sway shrink roll dash slam pounce".split(" ").includes(t[0])), id+" tricks");
  } else {
    assert(reaction && animation.includes(`function cling_${id}(`), id + " missing independent animation");
    assert(typeof motion.redraw === "boolean" && typeof motion.floatIdle === "boolean", id+" idle flags");
  }
  assert(read(dir+"preview.html").includes(`data-id="${id}"`), id + " preview");
  const {version, engine:required, persona, draw, ...entry} = c;
  const record = {...entry, look:[hat,eyes,neck,tone]};
  const profile = {version,persona,draw,look:c.look,actions,motion,dialogue,hasReaction:Boolean(reaction)};
  const dataSha256 = hash(JSON.stringify({c,actions,motion,dialogue}));
  const codeSha256 = hash(JSON.stringify([artwork,animation,reaction]));
  return {id,record,profile,artwork,animation,reaction,info:{version,engine:required,dataSha256,codeSha256}};
}

const roles = ids.map(loadRole);
assert(roles.length>=102,"Expected at least the full v1.5 roster");
const core = roles.filter(r => !r.profile.motion.rig);
const reactions = roles.filter(r => r.reaction);
const manifest = {
  schema:1,engine,
  engineSha256:hash(JSON.stringify(["portrait.js","motion.js","wardrobe.json","shifts.json"].map(f => read("engine/"+f)))),
  roles:Object.fromEntries(roles.map(r => [r.id,r.info]))
};
if (only) {
  const old = json("manifest.json");
  assert.equal(manifest.engineSha256,old.engineSha256,"Shared engine changed. Use a full build.");
  assert.deepEqual(Object.keys(old.roles),ids,"Roster changed. Use a full build.");
  for (const id of ids) if (id !== only) assert.deepEqual(manifest.roles[id],old.roles[id],id + " also changed");
}

// Insert declarations into the drawing closures so both views keep their existing Canvas helpers.
function render(template, drawing) {
  const parts = {
    roster:"const companions=[\n" + roles.map(r => " "+JSON.stringify(r.record)).join(",\n") + "\n];",
    shifts:"const shifts="+JSON.stringify(shifts)+";",
    profiles:"const profiles={\n" + roles.map(r => `  ${r.id}:${JSON.stringify(r.profile)}`).join(",\n") + "\n};",
    wardrobe:`const closet=${JSON.stringify(closet)};\nconst dyeBox=${JSON.stringify(dyeBox)};`,
    drawings:roles.map(r => r[drawing]).join("\n\n"),
    drawMap:" const draw={" + roles.map(r => r.id+":"+r.profile.draw).join(",") + "};",
    cling:"({" + core.map(r => r.id+":cling_"+r.id).join(",") + "})[id]?.(k);",
    reactions:reactions.map(r => r.reaction).join("\n\n") +
      "\n  const reactions={" + reactions.map(r => r.id+":react_"+r.id).join(",") + "};"
  };
  const used = new Set();
  const result = read("engine/"+template).replace(/\/\*@(\w+)\*\//g, (_,name) => {
    assert(Object.hasOwn(parts,name) && !used.has(name), "Bad marker " + name);
    used.add(name);
    return parts[name];
  });
  assert.equal(used.size, drawing === "artwork" ? 4 : 8, "Missing engine markers");
  return result;
}

const studio = "../Windows/src/studio/";
const art = read(studio+"art.js");
const begin = "// BEGIN Characters — generated by Characters/build.mjs\n";
const end = "// END Characters\n";
const i = art.indexOf(begin), j = art.indexOf(end);
assert(i >= 0 && j > i && art.lastIndexOf(begin) === i && art.lastIndexOf(end) === j, "Missing portrait boundaries");
const portrait = render("portrait.js","artwork");
const combined = art.slice(0,i+begin.length) + portrait + art.slice(j);
const motion = "// Generated by Characters/build.mjs. Edit Characters/roles or Characters/engine.\n" + render("motion.js","animation");
new Script(combined, {filename:"art.js"});
new Script(motion, {filename:"motion.js"});
const outputs = new Map([[studio+"art.js",combined],[studio+"motion.js",motion],
  ["manifest.json",JSON.stringify(manifest,null,2)+"\n"]]);
for (const role of roles) {
  if (only && only !== role.id) continue;
  outputs.set("roles/"+role.id+"/PROFILE.md", profilePage(role));
}
for (const [name,body] of outputs) {
  const previous = existsSync(file(name)) ? readFileSync(file(name),"utf8") : "";
  if (previous.replace(/\r\n/g,"\n") === body) continue;
  assert(!check,"Stale "+name+" — run node Characters/build.mjs");
  writeFileSync(file(name),previous.includes("\r\n") ? body.replaceAll("\n","\r\n") : body);
}
console.log(`${check ? "Verified" : "Built"} ${roles.length} roles (${core.length} bespoke), ${roles.length * scenes.length * 4} actions, ${roles.length * (4 + Object.values(voices).reduce((a,b)=>a+b))} lines${only ? " · isolated "+only : ""}`);

function profilePage({id,record:b,profile:p,reaction}) {
  const {persona,look,actions,motion}=p;
  const outfit=["hat","eyes","neck"].filter(k=>look[k]!=="none")
    .map(k=>closet[k].find(item=>item[0]===look[k])[1]);
  const legend=b.legend.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return [
    "<!-- 由 Characters/build.mjs 生成。请修改本目录下的设定文件，手写的更新记录保存在 CHANGELOG.md。 -->",
    "# "+b.zh+" · "+b.en,
    "",
    "<code>"+legend+"</code>"+(b.legend===id ? "" : "　·　"+id)+"　·　v"+p.version+"　·　[试演](preview.html)　·　[更新记录](CHANGELOG.md)　·　[返回图鉴](../../index.html)",
    "",
    "**"+persona.title+"**　"+persona.quote,
    "",
    b.line[0]+"　"+b.line[1],
    "",
    "> "+b.hello.join("　"),
    "",
    "招牌搭配为"+dyeBox[look.tone][3]+"的"+outfit.join("、")+"。原色从浅到深依次为 "+b.colors.join(" · ")+"。",
    "",
    "## 动作与对白",
    "",
    "| 场景 | 01 | 02 | 03 | 04 |",
    "| --- | --- | --- | --- | --- |",
    ...scenes.map((k,i)=>"| "+sceneLabels[i]+" | "+actions[k].join(" | ")+" |"),
    "",
    "换装另有 4 句回应。全部 50 句见 [dialogue.json](dialogue.json)，试演页可逐句播放。",
    "",
    "## 调整入口",
    "",
    "- [角色设定](character.json)维护名字、人设、配色、招牌搭配和版本。",
    "- [静态造型](artwork.js)与[动态造型](animation.js)分别绘制衣橱和桌面的形象，绘制函数均为 `"+p.draw+"`。",
    "- [动作设定](interaction.json)维护动作名和参数。"+(motion.rig ? "当前使用 `"+motion.rig+"` 动画骨架。" : "当前使用独立动作。")+
      (reaction ? "特殊动作见 [interaction.js](interaction.js)。" : ""),
    "",
    "在项目根目录运行 `node Characters/build.mjs --only "+id+"`，然后刷新[试演页](preview.html)。",
    ""
  ].join("\n");
}
