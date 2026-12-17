import type { FriendsStateSnapshot } from "../types";

const key = "kmt.journey.actions.v1";
type Progress = {
  dates: Record<string, string>;
  details: string[];
  views: string[];
  looks: Record<string, string>;
};

function load(): Progress {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v?.dates && v.looks && Array.isArray(v.details) && Array.isArray(v.views)) return v;
  } catch { /* No storage available. */ }
  return { dates: {}, details: [], views: [], looks: {} };
}
export const actionDates = () => load().dates;
export const clearActions = () => localStorage.removeItem(key);

function update(day: string, apply: (p: Progress, mark: (n: number) => void) => void) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return;
  const p = load();
  const original = JSON.stringify(p);
  apply(p, (n) => { p.dates["collection." + n] ??= day; });
  const next = JSON.stringify(p);
  if (next !== original) {
    try { localStorage.setItem(key, next); } catch { /* No award when persistence fails. */ }
  }
}

export function markAction(n: number, day: string) {
  update(day, (_, mark) => mark(n));
}
export function inspected(id: string, day: string) {
  update(day, (p, mark) => {
    if (!p.details.includes(id) && p.details.length < 5) p.details.push(id);
    if (p.details.length === 5) mark(46);
  });
}
export function viewedMetric(metric: string, day: string) {
  const view = metric === "presses" ? "keys" : ["left","right","middle","clicks"].includes(metric)
    ? "clicks" : metric === "scroll" ? "scroll" : "";
  if (view) update(day, (p, mark) => {
    if (!p.views.includes(view)) p.views.push(view);
    if (p.views.length === 3) mark(30);
  });
}
export function savedOutfit(gear: {id:string;hat:string;neck:string;eyes:string;finish:number}, day: string) {
  const { id, hat, neck, eyes, finish } = gear;
  if (!id || !hat || !neck || !eyes) return;
  update(day, (p, mark) => {
    const parts = [hat,neck,eyes], look = parts.join("|");
    mark(37);
    if (Object.prototype.hasOwnProperty.call(p.looks, id) && p.looks[id] !== look) mark(38);
    if (Object.keys(p.looks).length < 102) p.looks[id] = look;
    if (["A","B","C","S","Comma","Period","Space","Command"].every(k => p.looks[k])) mark(39);
    if (!parts.includes("none")) mark(40);
    if (finish >= 1 && finish <= 4) mark(41);
    if (id === "A" && neck === "camera") mark(47);
    if (id === "Space" && finish === 5) mark(48);
  });
}

// Require an authenticated response for the current Beijing day, not an old group cache.
export function confirmedResults(friends: FriendsStateSnapshot, day: string) {
  update(day, (_, mark) => {
    if (friends.boardSyncedDay === day) mark(31);
    for (const g of friends.workspace.groups) {
      const id = g.membership.id;
      if (g.pending || !g.sharing || friends.offlineByGroup[id]) continue;
      const c = friends.challengesByGroup[id];
      if (g.challengeSharing && c?.participating && c.snapshotDay === day) {
        if (c.marathonComplete && (c.ownMeters ?? 0) > 0) mark(32);
        if (c.keys.length >= 6 && c.ownKeyParticipation) mark(33);
        if (c.scrollComplete && (c.ownScrollMeters ?? 0) > 0) mark(34);
      }
      const p = friends.pairsByGroup?.[id];
      if (!p?.stale && !g.pairRemovals?.disable && !g.pairRemovals?.ids.length && p?.list?.serverDay === day &&
          p.list.games.some(game => game.status === "finished" && game.validDays >= 2)) mark(35);
      if (g.events?.list?.serverDay === day && !g.events.stale && !Object.keys(g.events.removals).length) {
        const first = new Map<string, string>();
        for (const item of g.events.list.items) {
          if (!item.joined || !["completed","expired"].includes(item.status)) continue;
          if (first.has(item.kind) && first.get(item.kind) !== item.id) mark(36);
          first.set(item.kind, item.id);
        }
      }
    }
  });
}
