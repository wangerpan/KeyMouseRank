import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const POSES = ['calm', 'joy', 'wink', 'rest'];
const EXPECTED_COUNT = Object.keys(JSON.parse(readFileSync(new URL('../roster.json',import.meta.url),'utf8'))).length;
const require = createRequire(import.meta.url);


async function inspectArt(page, code, label) {
  await page.setContent('<!doctype html><meta charset="utf-8">');
  await page.addScriptTag({ content: code });
  return page.evaluate(({ poses, expectedCount, label }) => {
    const api = globalThis.KMRArt;
    if (!api) throw new Error(`Missing globalThis.KMRArt in ${label}`);
    const { companions, buddy, baseOutfit, signature, paintBuddy } = api;
    if (!Array.isArray(companions) || companions.length !== expectedCount) {
      throw new Error(`Expected ${expectedCount} companions in ${label}, got ${companions?.length}`);
    }
    const seen = new Set();
    for (const c of companions) {
      if (!c?.id || typeof c.id !== 'string') throw new Error(`Invalid ID in ${label}`);
      if (seen.has(c.id)) throw new Error(`Duplicate ID in ${label}: ${c.id}`);
      seen.add(c.id);
      if (!buddy(c.id)) throw new Error(`buddy(${c.id}) returned empty in ${label}`);
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const renders = {};
    for (const c of companions) {
      const variants = [
        ['original', { ...baseOutfit(), id: c.id }],
        ['signature', signature(c.id)],
      ];
      for (const [outfit, gear] of variants) {
        for (const pose of poses) {
          const tag = `${c.id} (${outfit}/${pose})`;
          try {
            paintBuddy(canvas, gear, pose, '', 1, 160);
          } catch (err) {
            throw new Error(`Render threw for ${tag} in ${label}: ${err.message}`);
          }
          if (canvas.width <= 0 || canvas.height <= 0) {
            throw new Error(`Zero-sized canvas for ${tag} in ${label}`);
          }
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
          let nonEmpty = false;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] !== 0) {
              nonEmpty = true;
              break;
            }
          }
          if (!nonEmpty) throw new Error(`Empty render for ${tag} in ${label}`);
          const u32 = new Uint32Array(data.buffer);
          let h1 = 0x811c9dc5;
          let h2 = 0x9e3779b9;
          for (let i = 0; i < u32.length; i++) {
            const v = u32[i];
            h1 = Math.imul(h1 ^ v, 0x01000193);
            h2 = Math.imul(h2 ^ (v + i), 0x85ebca6b);
          }
          renders[`${c.id}:${outfit}:${pose}`] = `${canvas.width}x${canvas.height}:${h1 >>> 0}:${h2 >>> 0}`;
        }
      }
    }
    return { roster: JSON.parse(JSON.stringify(companions)), renders };
  }, { poses: POSES, expectedCount: EXPECTED_COUNT, label });
}

const currentCode = readFileSync(new URL('../../Windows/src/studio/art.js', import.meta.url), 'utf8');
const baselinePath = process.argv[2] ? resolve(process.argv[2]) : null;
const baselineCode = baselinePath ? readFileSync(baselinePath, 'utf8') : null;

const { chromium } = require('playwright');
const launchOpts = { headless: true };
if (process.env.CHROME_PATH) launchOpts.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launchOpts);

try {
  const current = await inspectArt(await browser.newPage(), currentCode, 'current');
  if (baselineCode !== null) {
    const baseline = await inspectArt(await browser.newPage(), baselineCode, 'baseline');
    const baseById = new Map(baseline.roster.map((c) => [c.id, c]));
    for (const c of current.roster) {
      assert.ok(baseById.has(c.id), `Missing baseline roster entry for ${c.id}`);
      assert.deepStrictEqual(c, baseById.get(c.id), `Roster mismatch for ${c.id}`);
    }
    assert.deepStrictEqual(
      current.roster.map((c) => c.id),
      baseline.roster.map((c) => c.id),
      'Roster ID order mismatch'
    );
    for (const [variant, hash] of Object.entries(current.renders)) {
      assert.equal(hash, baseline.renders[variant], `Pixel mismatch for ${variant}`);
    }
  }
  console.log(
    `PASS: ${EXPECTED_COUNT} characters, ${Object.keys(current.renders).length} variants${baselineCode ? ' (matched baseline)' : ''}`
  );
} finally {
  await browser.close();
}
