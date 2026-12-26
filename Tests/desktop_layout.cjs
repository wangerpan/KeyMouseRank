// Real Windows app shell, preview settings and imaginary Tauri responses only.
const {build}=require("../Windows/node_modules/esbuild");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const dir=path.resolve(__dirname,"../Windows/src");
(async()=>{
  const bundle=await build({
    stdin:{loader:"tsx",resolveDir:dir,contents:`
      import {createRoot} from "react-dom/client";
      import {App} from "./App";
      import "./styles.css";
      // usePrivacy initialized against the fake bridge. Let the dashboard API
      // provide only its own in-memory browser preview, never a native store.
      delete window.__TAURI_INTERNALS__;
      window.show=()=>createRoot(document.getElementById("root")).render(<App/>);
    `},bundle:true,write:false,jsx:"automatic",outdir:"unused",plugins:[{name:"mock",setup(b){
      b.onResolve({filter:/^@tauri-apps\/api\//},x=>({namespace:"host",path:x.path}));
      b.onLoad({filter:/.*/,namespace:"host"},()=>({loader:"js",contents:`
        export const invoke=async(name,args)=>{
          if(name==="privacy_request")return structuredClone(window.fixture);
          if(name==="dismiss_share")return;
          throw Error("Unsupported host operation "+name);
        };
        export const listen=async()=>()=>{};
        export const getCurrentWindow=()=>({label:"main"});
        export const getCurrentWebviewWindow=getCurrentWindow;
        export const emitTo=async()=>{};
      `}));
    }}]});
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const p=await browser.newPage({locale:"zh-CN"});
    await p.route("**/*",route=>route.request().url()==="http://desktop.test/"?
      route.fulfill({contentType:"text/html",body:'<!DOCTYPE html><body><div id="root"></div></body>'}):route.abort());
    p.setDefaultTimeout(3000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    let seen=0;
    for (const language of ["zh","en"]) {
      await p.goto("http://desktop.test/");
      await p.evaluate(language=>{
        window.__TAURI_INTERNALS__={};
        localStorage.setItem("kmr_preview_settings_v1",JSON.stringify({language,appearance:"dark"}));
        window.fixture={today:"2026-12-23",revision:2,history:1,groups:[],unconfirmedRemovals:1,enabled:true,appCount:0,rowCount:0,
          excludedCount:0,detailCount:0,protected:false,hotkey:false,fault:"",paused:true,apps:[],days:{},taskCount:0,taskFavorites:0};
      },language);
      for(const file of bundle.outputFiles)if(file.path.endsWith(".js"))await p.addScriptTag({content:file.text});else await p.addStyleTag({content:file.text});
      await p.evaluate(()=>show());
      await p.locator(".r3-pinned").waitFor();
      assert.equal(await p.locator(".nav-group").count(),3);
      assert.equal(await p.locator(".nav-group .nav-btn").count(),7);
      assert.equal(await p.locator(".nav-group .r3-dot").count(),1);
      assert.equal((await p.locator(".topbar-title").innerText()).includes("今"),language==="zh");
      for(const width of [1180,920])for(const appearance of ["light","dark"])for(const theme of ["ocean","cyber","matcha","amber","sakura"]){
        await p.setViewportSize({width,height:720});
        const metrics=await p.evaluate(async ([theme,appearance])=>{
          const html=document.documentElement;
          html.dataset.theme=theme;html.dataset.appearance=appearance;
          const scroll=document.querySelector(".content-scroll");
          const card=document.querySelector(".r3-pinned");
          scroll.scrollTop=0;
          const top=card.getBoundingClientRect().top;
          scroll.scrollTop=scroll.scrollHeight;
          await new Promise(requestAnimationFrame);
          const r=card.getBoundingClientRect();
          return {top,scrolled:scroll.scrollTop,after:r.top,bottom:r.bottom,excess:card.scrollWidth-card.clientWidth,over:r.right-innerWidth,body:html.scrollWidth-innerWidth};
        },[theme,appearance]);
        assert.ok(metrics.scrolled>0 && metrics.after>=0 && metrics.bottom<720 && metrics.excess<2 && metrics.over<=1 && metrics.body<=1,JSON.stringify(metrics));
        seen++;
      }
      await p.setViewportSize({width:1100,height:760});
      const menu=p.locator(".nav-group .nav-btn");
      for (const i of [1,2,3,4,5,6,0]) {
        await menu.nth(i).click();
        assert.equal(await menu.nth(i).getAttribute("aria-current"),"page");
        const tabs=p.locator(".r3-hub [role=tab]");
        const total=({1:4,3:3,5:4})[i];
        if(total){
          assert.equal(await tabs.count(),total);
          for(let j=0;j<total;j++){
            await tabs.nth(j).click();
            await p.waitForFunction(j=>document.querySelectorAll(".r3-hub [role=tab]")[j]?.ariaSelected==="true",j);
            assert.equal(await menu.nth(i).getAttribute("aria-current"),"page");
          }
        }
      }
      assert.deepEqual(errors,[]);
    }
    console.log("PASS",seen,"shell layouts, 3 groups / 7 entries, subnavigation and sticky risks");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
