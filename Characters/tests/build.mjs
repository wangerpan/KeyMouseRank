// Exercise the same workflow a maintainer uses, without modifying the working tree.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { runInNewContext } from "node:vm";

const temp=mkdtempSync(join(tmpdir(),"kmr-character-test-"));
const dir=join(temp,"Characters");
const read=name=>readFileSync(join(dir,name),"utf8");
const write=(name,text)=>writeFileSync(join(dir,name),text);
const json=name=>JSON.parse(read(name));
const change=(name,fn)=>{
  const data=json(name);
  fn(data);
  write(name,JSON.stringify(data,null,2)+"\n");
};
const studio="../Windows/src/studio/";
function build(ok,...args) {
  const r=spawnSync(process.execPath,["build.mjs",...args],{cwd:dir,encoding:"utf8"});
  assert.equal(r.status===0,ok,args.join(" ")+": "+r.stderr.slice(0,500));
}
function capture() {
  const store={};
  for(const name of ["art","motion"])runInNewContext(read(studio+name+".js"),store);
  const {KMRArt,KMRMotion}=store;
  return Object.fromEntries(KMRArt.companions.map(c=>
    [c.id,JSON.stringify([c,KMRArt.signature(c.id),KMRMotion.profile(c.id)])]));
}
try {
  cpSync(new URL("../",import.meta.url),dir,{recursive:true});
  for(const name of ["art.js","motion.js"]) {
    cpSync(new URL("../../Windows/src/studio/"+name,import.meta.url),join(dir,studio+name));
  }
  build(true,"--check");
  const outputs=()=>[read(studio+"art.js"),read(studio+"motion.js"),read("manifest.json")];
  const original=outputs(), before=capture();
  const location="roles/C/";
  const old=join(temp,"previous-C");
  cpSync(join(dir,location),old,{recursive:true});
  change(location+"character.json",c=>{c.version="1.0.1";c.colors[1]="#fedcba";});
  change(location+"dialogue.json",d=>{d.pat[0]="测试新台词";});
  const action=location+"interaction.js";
  write(action,read(action).replace("f.wave=pressure;","f.wave=pressure*0.9;"));
  build(false,"--check");
  build(false,"--only","A");
  assert.deepEqual(outputs(),original);
  build(true,"--only","C");
  build(true,"--check");
  const after=capture();
  assert.deepEqual(Object.keys(after).filter(id=>before[id]!==after[id]),["C"]);
  const [c,,profile]=JSON.parse(after.C);
  assert.equal(c.colors[1],"#fedcba");
  assert.equal(profile.dialogue.pat[0],"测试新台词");
  assert.equal(profile.version,"1.0.1");
  assert(read(studio+"motion.js").includes("f.wave=pressure*0.9;"));
  const edited=outputs();
  for(const [name,fn] of [
    ["character",c=>c.id="A"],["character",c=>c.key="A"],["character",c=>c.engine=999],
    ["character",c=>c.look.hat="missing"],["dialogue",d=>d.pat.pop()],["interaction",d=>d.actions.jump.pop()]
  ]) {
    const path=location+name+".json", saved=read(path);
    change(path,fn);
    build(false,"--only","C");
    assert.deepEqual(outputs(),edited);
    write(path,saved);
  }
  cpSync(old,join(dir,location),{recursive:true});
  build(true,"--only","C");
  assert.deepEqual(outputs(),original);
  build(true,"--check");
  console.log("PASS · isolated edit, invalid package rejection, 101 unchanged profiles, byte-identical rollback");
} finally {
  rmSync(temp,{recursive:true,force:true});
}
