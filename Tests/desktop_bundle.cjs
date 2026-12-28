// Inspect the actual production Vite output offline. No system commands or real user data.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const {chromium} = require("playwright");
const dist = path.resolve(__dirname,"../Windows/dist");

(async()=>{
  for (const file of fs.readdirSync(path.join(dist,"assets"))) {
    if (/\.(js|css)$/.test(file)) assert.doesNotMatch(fs.readFileSync(path.join(dist,"assets",file),"utf8"),
      /mountKMRPrivacy|mountKMRStudio|KMRWeeks|kmr-privacy-root|studio\/privacy\.js/);
  }
  const browser=await chromium.launch({headless:true,channel:"chrome"});
  try {
    for (const label of ["main","share","floating","unavailable"]) {
      const p = await browser.newPage();
      p.setDefaultTimeout(4500);
      const errors=[],loads=[];
      p.on("pageerror",e=>errors.push(e.message));
      await p.route("**/*",route=>{
        const url=new URL(route.request().url());
        if(url.origin!=="https://desktop.invalid") return route.abort();
        const file=path.resolve(dist,"."+url.pathname);
        if(!file.startsWith(dist+path.sep) || !fs.existsSync(file))return route.abort();
        if (/\/motion-[^/]+\.js$/.test(file)) {
          loads.push(file);
          if (label==="unavailable") return route.abort();
        }
        return route.fulfill({path:file});
      });
      await p.addInitScript(name=>{
        if(name==="main")return;
        const label=name==="unavailable"?"floating":name;
        const callbacks=[];
        window.listeners={};
        window.__TAURI_EVENT_PLUGIN_INTERNALS__={unregisterListener(){}};
        window.__TAURI_INTERNALS__={
          metadata:{currentWindow:{label},currentWebview:{label}},
          transformCallback(fn){return callbacks.push(fn)-1},
          invoke:async(cmd,args)=>{
            if(cmd==="plugin:event|listen"){
              listeners[args.event]=callbacks[args.handler];
              return args.handler;
            }
          }
        };
      },label);
      await p.goto("https://desktop.invalid/index.html");
      if(label==="share")await p.waitForFunction(()=>!!listeners["share-data"]);
      else if(label==="main")await p.locator("#root > *").first().waitFor({state:"attached"});
      else{
        await p.waitForFunction(()=>!!listeners["floating-summary"]);
        await p.evaluate(()=>listeners["floating-summary"]({payload:{
          frame:1,mode:"counts",modeSet:true,presses:321,meters:12,status:"active",reduced:true,en:true
        }}));
        if(label==="unavailable"){
          await p.getByText("321 keys",{exact:true}).waitFor();
          await p.evaluate(()=>listeners["floating-hidden"]({payload:2}));
          await p.getByText("321 keys",{exact:true}).waitFor({state:"detached"});
        } else await p.waitForFunction(()=>typeof window.KMRMotion?.mount==="function" && document.querySelector("#root canvas"));
      }
      assert.equal(loads.length,["main","share"].includes(label)?0:1);
      assert.deepEqual(errors,[]);
      console.log("PASS production bundle",label);
      await p.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
