import { journey, threshold, MEDAL_RULES } from "../src/utils/journey.ts";
import { actionDates, clearActions, confirmedResults, inspected, savedOutfit, viewedMetric } from "../src/utils/medalActions.ts";
import growth from "../../Tests/journey_cases.json" with { type: "json" };
import test from "node:test";
import assert from "node:assert/strict";
import { appVersion, isNewerRelease } from "../src/utils/version.ts";
import fixtures from "../../Tests/insight_cases.json" with { type: "json" };
import {
  buildIndex,
  combine,
  period,
  profile,
  recent,
  range,
  milestones,
  monday,
  savePractice,
  loadPractice,
  clearProgress,
} from "../src/utils/insights.ts";

const record = (presses, overrides = {}) => ({ presses, distance: 0, keys: {}, shortcuts: {}, ...overrides });
const bucket = (presses, activeMinutes = 15) => ({ presses, meters: 0, activeMinutes });
for (const c of fixtures)
  test(c.label, () => {
    const row = record(c.presses, {
      distance: c.meters,
      observedSeconds: 1800,
      rhythm: { 84: bucket(c.night), 20: bucket(c.presses - c.night) },
    });
    const dates = recent("2026-12-14", c.days);
    const p = period(Object.fromEntries(dates.map((day) => [day, combine([row], 1)])), dates);
    const result = profile(p, false);
    assert.equal(result.kind, c.kind);
    assert.deepEqual(result.axes.slice(0, 3), [c.k, c.p, null]);
    assert.deepEqual(result.samples[0], dates);
  });
test("legacy rhythm and overlap, unknown time and measured short days", () => {
  const a = record(4000, { rhythm: { 0: bucket(1), 1: bucket(1, 14) } }),
    b = record(6000, { rhythm: { 0: bucket(1), 1: bucket(1) } });
  assert.equal(combine([a, a], 1).comparable, false);
  assert.equal(combine([a, b], 1).estimated, true);
  assert.equal(combine([{ ...b, observedSeconds: 1799 }], 1).comparable, false);
  const dates = recent("2026-12-14", 2);
  const src = (deviceId, r) => ({ deviceId, days: { [dates[0]]: r, "2026-12-14": r } });
  const merged = buildIndex([src("a", a), src("b", b), src("b", b)], "2026-12-14", 1);
  assert.deepEqual(Object.keys(merged), [dates[0]]);
  assert.equal(merged[dates[0]].values.minutes, 30);
  merged[dates[1]] = combine([record(100)], 1);
  assert.equal(period(merged, dates).sample("presses", true).value, 10000);
  assert.equal(period(merged, dates).sample("presses").value, 10100);
  assert.equal(period(merged, dates).sample("scroll").value, null);
});
test("Beijing calendar, exact lifetime threshold, deduplication", () => {
  assert.equal(range("2024-01-01", "2024-12-31", "2025-01-01").length, 366);
  assert.equal(range("2024-01-01", "2025-01-01", "2025-01-03").length, 0);
  assert.equal(range("2024-02-30", "2024-03-01", "2025-01-01").length, 0);
  assert.equal(monday("2026-12-13"), "2026-12-07");
  assert.equal(monday("2026-12-14"), "2026-12-14");
  const days = { "2024-12-31": record(999990), "2025-01-01": record(10) };
  const src = { deviceId: "a", days };
  const records = milestones(buildIndex([src, src], "2025-01-02", 1));
  assert.deepEqual(
    records.filter((e) => e.value === 1e6).map((e) => e.day),
    ["2025-01-01"],
  );
});
test("clear retains favorites and this week's chosen goals only", () => {
  const data = new Map();
  globalThis.localStorage = {
    setItem: (k, v) => data.set(k, v),
    getItem: (k) => data.get(k),
    removeItem: (k) => data.delete(k),
  };
  savePractice({
    version: 1,
    platform: "windows",
    favorites: ["a"],
    weeks: { "2026-12-07": { b: 3 }, "2026-12-14": { a: 5 } },
  });
  clearProgress("2026-12-15");
  assert.deepEqual(loadPractice().weeks, { "2026-12-14": { a: 5 } });
  assert.deepEqual(loadPractice().favorites, ["a"]);
});

test("different coverage, equal ranges, zero and absent measurements", () => {
  const dates = recent("2026-12-14", 7);
  const index = Object.fromEntries(
    dates.map((day, i) => [
      day,
      combine([record(i < 5 ? 200 : 250, { observedSeconds: 1800, mouseClicks: { left: 0, right: 0 } })], 1),
    ]),
  );
  const a = period(index, dates.slice(0, 5)),
    b = period(index, dates.slice(5));
  assert.equal(a.sample("presses", true).value, 200);
  assert.equal(b.sample("presses", true).value, 250);
  assert.equal(a.sample("presses").value, 1000);
  assert.equal(b.sample("presses").value, 500);
  assert.equal(a.sample("left").value, 0);
  assert.equal(a.sample("middle").value, null);
  assert.equal(a.hourly, null);
  assert.deepEqual(a.shares, {});
});
test("peaks wrap at midnight and missing shortcut denominators stay out of the numerator", () => {
  const dates = recent("2026-12-14", 5);
  const index = Object.fromEntries(
    dates.map((day, i) => [
      day,
      combine(
        [
          record(1000, {
            observedSeconds: 1800,
            shortcuts: { a: 10 },
            shortcutKeysObserved: 1000,
            rhythm: { [i < 2 ? 92 : 0]: bucket(180) },
          }),
          record(1000, { shortcuts: { other: 20 } }),
        ],
        1,
      ),
    ]),
  );
  const result = profile(period(index, dates), true);
  assert.equal(result.peak, 0);
  assert.equal(result.axes[3], 100);
  assert.equal(result.axes[2], 25);
});

test("Windows only announces a newer stable version", () => {
  assert.equal(isNewerRelease("v" + appVersion), false);
  assert.equal(isNewerRelease("v1.3.0", "1.4.0"), false);
  assert.equal(isNewerRelease("v1.4.1", "1.4.0"), true);
  assert.equal(isNewerRelease("v1.10.0", "1.9.9"), true);
  assert.equal(isNewerRelease("v2.0.0-beta", "1.4.0"), false);
});

test("V1.5 uses the same 100 Beijing days and first-earned dates as macOS", () => {
  const rows = {};
  for (let n=0; n<101; n++) {
    const day = new Date(Date.UTC(2027,0,n+1)).toISOString().slice(0,10);
    rows[day] = {
      presses:30, distance:0, shortcuts:{}, mouseClicks:{left:1,right:0},
      scroll:{verticalPoints:54,horizontalPoints:0,notches:1},
      keys:Object.fromEntries([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].slice(0,n===0?25:26).map(k=>[k,1]))
    };
  }
  for (const day of ["2027-04-12","2027-02-29","2027-00-20","0000-00-00"]) rows[day]=rows["2027-01-01"];
  const result = journey(rows,growth.today);
  assert.equal(result.dates.length,100);
  assert.equal(result.level,7);
  assert.deepEqual({...result.earned}, growth.earned);
  assert.equal(threshold(11),465);
  assert.deepEqual({...journey(rows,"2027-01-02").earned},{"days.1":"2027-01-01"});
  assert.deepEqual(journey({"2027-01-01":{mouseClicks:{middle:1}}},"2027-01-02").dates,["2027-01-01"]);
});

test("Scroll-only growth has no keyboard medals and never repeats XP", () => {
  for (const [count,level] of growth.thresholds) {
    const days = Object.fromEntries(Array.from({length:count},(_,i)=>[
      new Date(Date.UTC(2027,3,10-i)).toISOString().slice(0,10),{scroll:{notches:1}}
    ]));
    const value = journey(days,growth.today);
    assert.equal(value.level,level);
    assert.equal(value.earned["letters.26"],undefined);
    assert.equal(value.dates.length,count);
  }
});

test("48 medals need 31 local milestones and 17 confirmed actions", () => {
  const keys = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", "← 左","→ 右","↓ 下","↑ 上","Tab","空格","退格","回车","Esc","[","]","/","反斜杠"];
  const row = {keys:Object.fromEntries(keys.map(k=>[k,3])), presses:keys.length*3, distance:20,
    shortcuts:{copy:1,cut:1,undo:1,redo:1,save:1},mouseClicks:{left:1,right:2},scroll:{notches:2}};
  const today="2027-01-02";
  const days = Object.fromEntries(Array.from({length:366},(_,n)=>[new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10),row]));
  const local=journey(days,today);
  assert.equal(MEDAL_RULES.length,48);
  assert.equal(new Set(MEDAL_RULES.map(m=>m.img)).size,48);
  assert.equal(Object.keys(local.earned).length,31);
  assert.equal(local.earned["collection.27"],"2026-01-19");
  assert.equal(local.earned["collection.08"],"2027-01-01");
  assert.equal(local.earned["collection.45"],"2026-01-31");
  const actions=Object.fromEntries(MEDAL_RULES.filter(m=>m.no>=29&&m.no<=42||m.no>=46).map(m=>[m.id,today]));
  const full=journey(days,today,actions);
  assert.equal(Object.keys(full.earned).length,48);
  assert.equal(full.level,local.level);
  assert.equal(Object.keys(journey({},today,{"collection.35":"2027-05-01","collection.29":"bad","days.7":today}).earned).length,0);
});

test("action medals require distinct actions and current personal confirmation", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: k => values.get(k) ?? null,
    setItem: (k,v) => values.set(k,v),
    removeItem: k => values.delete(k)
  }});
  try {
    const day = "2026-12-17";
    const c = {snapshotDay:day, participating:true, keys:["A","B","C","D","E","F"]};
    const group = {membership:{id:"g"},sharing:true,challengeSharing:true};
    const friends = {workspace:{groups:[group]},offlineByGroup:{},challengesByGroup:{g:c}};
    confirmedResults(friends,day);
    assert.equal(actionDates()["collection.33"], undefined);
    c.ownKeyParticipation = true;
    confirmedResults(friends,"2026-12-18");
    friends.offlineByGroup.g = true;
    confirmedResults(friends,day);
    assert.equal(actionDates()["collection.33"], undefined);
    friends.offlineByGroup.g = false;
    confirmedResults(friends,day);
    assert.equal(actionDates()["collection.33"], day);
    for (const entry of MEDAL_RULES.slice(0,4)) inspected(entry.id,day);
    inspected(MEDAL_RULES[0].id,day);
    assert.equal(actionDates()["collection.46"], undefined);
    inspected(MEDAL_RULES[4].id,day);
    for (const metric of ["left","right","presses"]) viewedMetric(metric,day);
    assert.equal(actionDates()["collection.30"], undefined);
    viewedMetric("scroll",day);
    const look = {id:"A",hat:"cap",eyes:"none",neck:"camera",finish:0};
    savedOutfit(look,day);
    savedOutfit(look,day);
    assert.equal(actionDates()["collection.38"], undefined);
    savedOutfit({...look,eyes:"round"},"2026-12-18");
    for (const n of [30,37,46,47]) assert.equal(actionDates()["collection."+n],day);
    assert.equal(actionDates()["collection.38"],"2026-12-18");
    clearActions();
    assert.deepEqual(actionDates(),{});
  } finally {
    if (original) Object.defineProperty(globalThis,"localStorage",original);
    else delete globalThis.localStorage;
  }
});

import {calendar,clock,grades,priorYear,shiftMonth} from "../src/components/journalModel.ts";
test("R74-02/08 Monday calendar, cross-year clamps and exact anniversaries",()=>{
  for(const [date,n] of [["2021-02-01",28],["2024-02-01",35],["2026-03-01",42]]) {
    const cells=calendar(date);
    assert.equal(cells.length,n);
    assert.equal(cells.find(Boolean),date);
    assert.equal(cells.filter(Boolean).length,date==="2026-03-01"?31:date==="2024-02-01"?29:28);
  }
  assert.equal(priorYear("2024-02-29"),null);
  assert.equal(priorYear("2025-02-28"),"2024-02-28");
  assert.equal(shiftMonth("2024-01-31",1,"2026-01-04"),"2024-02-29");
  assert.equal(shiftMonth("2025-12-31",1,"2026-01-04"),"2026-01-04");
  assert.equal(shiftMonth("2025-01-01",-1,"2026-01-04"),"2024-12-01");
  assert.equal(clock(95)+"–"+clock(96),"23:45–24:00");
});
test("R74-03 ties, partial, missing, live maximum and zero are distinct",()=>{
  const keys=[0,25,50,75,100,100,300,null,65];
  const cells=Object.fromEntries(keys.map((n,i)=>[String(i),{keys:n,status:i===6?"partial":"ranked"}]));
  const scale=grades(cells,"keys","8");
  assert.deepEqual(keys.map((_,i)=>scale(String(i)).level),[0,1,2,3,4,4,0,0,3]);
  assert.deepEqual(Object.keys(cells).filter(d=>scale(d).high),["4","5"]);
  assert.equal(grades(cells,"clicks","8")("4").high,false);
  cells["8"].keys=200;
  assert.equal(grades(cells,"keys","8")("8").high,false);
  assert.equal(grades(cells,"keys","8")("4").high,true);
});
