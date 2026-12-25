import assert from "node:assert/strict";
import { createRequire } from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  const page=await browser.newPage({viewport:{width:1280,height:860}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(!r.url().startsWith("file:")) errors.push(r.url());});
  page.on("requestfailed",r=>errors.push(r.url()));
  const url=new URL("../index.html",import.meta.url);
  await page.goto(url.href);
  const cards=page.locator(".card:visible");
  assert.equal(await cards.count(),102);
  const roster=await page.evaluate(()=>KMRArt.companions);
  for (const [q,id] of Object.entries({
    "c":"C","月牙猫":"C","Crescent":"C","＠":"Digit2","2":"Digit2","num 2":"Num2",
    "小键盘 2":"Num2","《":"Comma","<":"Comma","。":"Period","|":"Backslash",
    "⏎":"Enter","⌘":"Command","F1":"F1","PgUp":"PageUp","NumEnter":"NumEnter"
  })) {
    await page.locator("input").fill(q);
    assert.equal(await cards.count(),1,q);
    assert.equal(await cards.first().evaluate(a=>new URL(a.href).pathname.split("/").at(-2)),id,q);
  }
  await page.locator("input").fill("无此角色");
  await page.locator("#empty button").click();
  await page.locator('nav button[value="marks"]').click();
  assert.equal(await cards.count(),11);
  await page.locator('.switch button[value="plain"]').click();
  await page.locator("input").fill("《");
  await cards.first().click();
  assert.equal(await page.locator('.switch [aria-pressed="true"]').getAttribute("value"),"plain");
  await page.locator("header a").first().click();
  assert.equal(await page.locator("input").inputValue(),"《");
  assert.equal(await cards.count(),1);
  for(const {id,zh} of roster) {
    await page.goto(new URL("roles/"+id+"/preview.html",url).href);
    assert.equal(await page.title(),zh+" · "+id+" · 键帽伙伴档案");
    const result=await page.evaluate(()=>{
      const el=document.querySelector(".kmr-motion-root");
      const buttons=[...document.querySelectorAll(".scenes button")];
      let n=0;
      for(const btn of buttons) {
        btn.click();
        for(const play of document.querySelectorAll(".play")){
          play.click();
          n++;
        }
      }
      document.querySelector('.switch button[value="plain"]').click();
      document.querySelector('.switch button[value="styled"]').click();
      document.querySelector('.scenes button[value="trick"]').click();
      const second=document.querySelectorAll(".take .line")[1];
      second.click();
      return {id:el.dataset.id, n, line:document.querySelector(".kmr-motion-speech").textContent,
        expected:second.textContent,overflow:document.documentElement.scrollWidth>innerWidth};
    });
    assert.equal(result.id,id);
    assert.equal(result.n,48,id);
    assert.equal(result.line,result.expected,id);
    assert(!result.overflow,id);
  }
  await page.setViewportSize({width:390,height:844});
  for(const path of ["index.html","roles/C/preview.html","roles/NumEnter/preview.html","roles/Backslash/preview.html"]) {
    await page.goto(new URL(path,url).href);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path);
  }
  assert.deepEqual(errors,[]);
  console.log("PASS · 102 offline previews, every scene and variant, selected lines, search, navigation and narrow screens");
} finally {
  await browser.close();
}
