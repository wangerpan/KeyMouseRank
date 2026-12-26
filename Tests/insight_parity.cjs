// Synthetic data only. Run node Tests/insight_parity.cjs after npm ci in Windows.
// On macOS also compile the production Swift functions against the same date labels.
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(),"kmr-insights-"));
const esbuild = require(path.join(root,"Windows/node_modules/esbuild"));
const zones = ["Asia/Shanghai","America/Los_Angeles","Pacific/Auckland"];
const read = where => fs.readFileSync(path.join(root,where),"utf8");
const swift = String.raw`
import Foundation
typealias M = InsightMetrics
@main struct Check {
    @MainActor static func main() async throws {
        let fixture = try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:CommandLine.arguments[1]))) as! M.Record
        let snap = try M.Snapshot(fixture)
        let p = M.Week(snap.today,nil), live = M.Week(snap.today,"current")
        let board = M.Board(snap.historyDays,p,scan:true,key:"A")
        let week = M.Week("2026-12-21","current")
        let changes = M.changes(snap.apps,live,"keys")
        let noMonday = M.changes(snap.apps,week,"keys")
        let output:M.Record = [
            "ranks":board.rows.map(\.rank), "keys":board.rows.map(\.total),
            "streak":board.rows.map(\.streak),"best":board.best ?? 0,
            "week":live.compared,"previous":live.previous,"monday":noMonday[0].reason,
            "reasons":changes.map(\.reason),"diff":changes[0].diff ?? 0,"rate":changes[0].rate ?? 0,
            "missing":changes.dropFirst().allSatisfy{$0.diff == nil && $0.rate == nil}
        ]
        var result = output
        var incomplete = [Bool]()
        for item in fixture["broken"] as! [M.Record] {
            var source = snap.historyDays
            source[p.previous[0]] = item.isEmpty ? nil : M.Day(item)
            let check = M.Board(source,p,scan:true)
            incomplete.append(!check.verified && check.list(1).isEmpty && check.list(2).isEmpty && check.list(3).isEmpty)
        }
        result["incomplete"] = incomplete
        for changed in ["history","revision","today","protected"] {
            var batches = 0
            let query = M.Query(page:"board",scan:true)
            do {
                _ = try await M.read(query,cached:nil) { q in
                    var out:M.Record = ["today":snap.today,"history":1,"revision":4]
                    if let start = q["rangeStart"] as? String {
                        precondition(M.dayCount(start,q["rangeEnd"] as! String)==182)
                        batches += 1
                        out["earlier"] = batches == 1; out["days"] = M.Record()
                        if batches == 2 {
                            if changed == "protected" { out[changed] = true }
                            else if changed == "today" { out[changed] = "2026-12-24" }
                            else { out[changed] = 9 }
                        }
                    }
                    return out
                }
                fatalError("Mixed revisions")
            } catch M.ReadError.unavailable { precondition(batches == 2) }
        }
        print(String(decoding:try JSONSerialization.data(withJSONObject:result),as:UTF8.self))
    }
}
`;
async function run(){
  const bundle=path.join(temp,"metric.cjs");
  esbuild.buildSync({entryPoints:[path.join(root,"Windows/src/components/insightMetrics.ts")],outfile:bundle,format:"cjs",platform:"node"});
  const m=require(bundle);
  const today="2026-12-23",p=m.period(today),live=m.period(today,"current");
  const days=Object.fromEntries([...p.previous,...p.dates].map((d,i)=>[d,i%7===0?
    {keys:45,counts:{A:16,B:16,C:12,"其他键":1}}:{keys:37,counts:{A:14,B:14,C:8,"其他键":1}}]));
  const broken=[{}, {...days[p.previous[0]],partial:true}, {...days[p.previous[0]],keys:3}];
  const rows=(a,b)=>[...live.previous.map(date=>({date,keys:a})),...live.compared.map(date=>({date,keys:b}))];
  const rs=rows(40,50);
  const apps=[rs,rs,[],rs.slice(2),rs.slice(1),rows(0,50),rows(40,0)].map((rows,i)=>({
    id:"id"+i,name:"Example "+i,mode:2,rows,conflict:i===1,recordCount:4
  }));
  const fixture=path.join(temp,"sample.json");
  fs.writeFileSync(fixture,JSON.stringify({today,revision:4,days,broken,apps}));
  const expected={ranks:[1,1,3],keys:[100,100,60],streak:[2,2,2],best:1,
    week:["2026-12-21","2026-12-22"],previous:["2026-12-14","2026-12-15"],monday:"monday",
    reasons:["","identity","empty","missing","partial","baseline","zero"],diff:20,rate:25,missing:true,incomplete:[true,true,true]};
  const executable=path.join(temp,"check");
  if(process.platform==="darwin"){
    // Compile the real calendar. RankDay.label is presentation-only.
    const activity=read("App/Activity.swift"),start=activity.indexOf("enum RankDay {");
    assert(start>0);
    const calendar=activity.slice(start,activity.indexOf("\n}",start)+2);
    fs.writeFileSync(path.join(temp,"Dates.swift"),"import Foundation\nenum L10n { static func t(_ z:String,_ e:String)->String { z } }\n"+calendar);
    fs.writeFileSync(path.join(temp,"Check.swift"),swift);
    execFileSync("swiftc",[path.join(temp,"Dates.swift"),path.join(root,"App/InsightMetrics.swift"),path.join(temp,"Check.swift"),"-o",executable],{stdio:"inherit"});
  }
  const tz=process.env.TZ;
  for(const zone of zones){
    process.env.TZ=zone;
    const w=m.period(today,"current");
    const b=m.board(days,m.period(today),true,"A"),c=m.changes(apps,w,"keys").rows;
    const date=m.period("2026-12-21","current");
    assert.deepEqual({ranks:b.rows.map(x=>x.rank),keys:b.rows.map(x=>x.total),streak:b.rows.map(x=>x.streak),best:b.best,
      week:w.compared,previous:w.previous,monday:m.changes(apps,date,"keys").rows[0].reason,reasons:c.map(x=>x.reason),
      diff:c[0].diff,rate:c[0].rate,missing:c.slice(1).every(r=>r.diff===null&&r.rate===null),
      incomplete:broken.map(item=>{
        const q=m.board({...days,[p.previous[0]]:Object.keys(item).length?item:undefined},p,true);
        return !q.verified&&q.tabs.slice(1).every(tab=>!tab.length)
      })},expected);
    for(const change of ["today","history","revision","protected"]){
      let calls=0;
      await assert.rejects(m.readInsights({page:"board",scan:true},async request=>{
        const out={today,revision:4,history:1};
        if(request.scan){
          calls++;
          assert.equal(m.dayCount(request.rangeStart,request.rangeEnd),182);
          Object.assign(out,{days:{},earlier:calls===1});
          if(calls===2)out[change]=change==="today"?"2026-12-24":change==="protected"?true:9;
        }
        return out;
      }),/Scope changed|Unavailable/);
      assert.equal(calls,2);
    }
    if(fs.existsSync(executable))assert.deepEqual(JSON.parse(execFileSync(executable,[fixture],{encoding:"utf8"})),expected);
    console.log(zone,process.platform==="darwin"?"Swift + TypeScript":"TypeScript","passed");
  }
  if(tz===undefined)delete process.env.TZ;else process.env.TZ=tz;
}
run().finally(()=>fs.rmSync(temp,{recursive:true,force:true})).catch(error=>{console.error(error);process.exitCode=1});

