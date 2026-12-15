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
