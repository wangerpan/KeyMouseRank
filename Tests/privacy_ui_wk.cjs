// Offline macOS parity check for the shared DOM, using a hidden, nonpersistent WKWebView.
// Run node Tests/privacy_ui_wk.cjs [results.json] from the repository root.
"use strict";
const {spawnSync}=require("node:child_process");
const fs=require("node:fs"), path=require("node:path"), os=require("node:os");
const suite=require(process.env.WEEKLY_UI?"./weekly_ui.cjs":"./privacy_ui.cjs");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"kmr-wk-"));
try {
  const source=String.raw`
import AppKit
import WebKit

@MainActor final class Check:NSObject, WKNavigationDelegate {
  var web:WKWebView!
  func start() throws {
    let cfg=WKWebViewConfiguration()
    cfg.websiteDataStore = .nonPersistent()
    web=WKWebView(frame:NSRect(x:0,y:0,width:720,height:680),configuration:cfg)
    web.navigationDelegate=self
    let css=try String(contentsOfFile:"Tests/fixtures/v173/privacy.css",encoding:.utf8)
    let js=try ["art","weeks","privacy","studio"].map {
      try String(contentsOfFile:($0 == "art" ? "Windows/src/studio/" : "Tests/fixtures/v173/") + "\($0).js",encoding:.utf8)
    }.joined(separator:"\n;\n")
    let nonce=UUID().uuidString
    let html="""
    <!doctype html><html lang="zh-CN"><head>
    <meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; script-src 'nonce-\(nonce)'">
    <style>body{margin:0;padding:18px;font:14px -apple-system}\(css)</style></head><body><div id="app"></div>
    <script nonce="\(nonce)">\(js)</script></body></html>
    """
    web.loadHTMLString(html,baseURL:nil)
    DispatchQueue.main.asyncAfter(deadline:.now()+30){exit(3)}
  }
  func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
    web.callAsyncJavaScript(#"""
    if(document.hidden) Object.defineProperty(document,'hidden',{value:false});
    return JSON.stringify(await (${suite.toString().replaceAll("\n","\n    ")})());
    """#,arguments:[:],in:nil,in:.page) { result in
      switch result {
      case .success(let value): print(value);exit(0)
      case .failure(let error): print(error);exit(2)
      }
    }
  }
}
try MainActor.assumeIsolated {
  let app=NSApplication.shared
  app.setActivationPolicy(.prohibited)
  let run=Check()
  try run.start()
  app.run()
}
`;
  const runner=path.join(dir,"check.swift"),bin=path.join(dir,"check");
  fs.writeFileSync(runner,source);
  function run(command,args){
    const res=spawnSync(command,args,{encoding:"utf8",timeout:60000, cwd:path.resolve(__dirname,"..")});
    if(res.status!==0)throw Error(res.error||res.stderr||res.stdout);
    return res.stdout;
  }
  run("swiftc",["-swift-version","5","-framework","WebKit","-framework","AppKit",runner,"-o",bin]);
  const results=JSON.parse(run(bin,[]));
  for(const r of results)console.log(r.error || "ok",r.ids);
  if(results.some(r=>r.error))process.exitCode=1;
  if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2));
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
