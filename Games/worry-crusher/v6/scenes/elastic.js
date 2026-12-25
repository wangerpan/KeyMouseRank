const bubblePhysics = (function () {
  'use strict';

  const MAX_DT = 0.1, MAX_SUBSTEP = 1 / 120, MAX_SPEED = 1200;
  const HOME_SPRING = 12, DAMPING = 2.6, PAIR_RESTITUTION = 0.75, WALL_RESTITUTION = 0.75;

  function clampSpeed(item) {
    const speedSq = item.vx * item.vx + item.vy * item.vy;
    if (speedSq > MAX_SPEED * MAX_SPEED) {
      const scale = MAX_SPEED / Math.sqrt(speedSq);
      item.vx *= scale;
      item.vy *= scale;
    }
  }

  function deterministicNormal(i, j) {
    const angle = (i + 1) * 2.399963229728653 + j * 0.7853981633974483;
    return [Math.cos(angle), Math.sin(angle)];
  }

  function clampAxis(item, posKey, velKey, min, max) {
    if (min > max) {
      item[posKey] = (min + max) * 0.5;
      item[velKey] = 0;
    } else if (item[posKey] < min) {
      item[posKey] = min;
      if (item[velKey] < 0) item[velKey] = -item[velKey] * WALL_RESTITUTION;
    } else if (item[posKey] > max) {
      item[posKey] = max;
      if (item[velKey] > 0) item[velKey] = -item[velKey] * WALL_RESTITUTION;
    }
  }

  function resolvePair(a, b, i, j) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const minDist = a.r + b.r;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist) return;

    let nx, ny, dist;
    if (distSq <= 1e-12) {
      [nx, ny] = deterministicNormal(i, j);
      dist = 0;
    } else {
      dist = Math.sqrt(distSq);
      nx = dx / dist;
      ny = dy / dist;
    }

    const invMa = 1 / (a.r * a.r), invMb = 1 / (b.r * b.r), invMassSum = invMa + invMb;
    const overlap = minDist - dist;

    a.x -= nx * overlap * (invMa / invMassSum);
    a.y -= ny * overlap * (invMa / invMassSum);
    b.x += nx * overlap * (invMb / invMassSum);
    b.y += ny * overlap * (invMb / invMassSum);

    const velAlongNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (velAlongNormal < 0) {
      const impulse = (-(1 + PAIR_RESTITUTION) * velAlongNormal) / invMassSum;
      a.vx -= nx * impulse * invMa;
      a.vy -= ny * impulse * invMa;
      b.vx += nx * impulse * invMb;
      b.vy += ny * impulse * invMb;
    }
  }

  function step(items, dt, box) {
    if (!Array.isArray(items) || items.length === 0 || !box) return;
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) return;

    const clampedDt = dt > MAX_DT ? MAX_DT : dt;
    const substeps = Math.max(1, Math.ceil(clampedDt / MAX_SUBSTEP));
    const subDt = clampedDt / substeps;
    const dampFactor = Math.exp(-DAMPING * subDt);
    const n = items.length;

    for (let s = 0; s < substeps; s++) {
      for (let i = 0; i < n; i++) {
        const item = items[i];
        item.vx = (item.vx + (item.homeX - item.x) * HOME_SPRING * subDt) * dampFactor;
        item.vy = (item.vy + (item.homeY - item.y) * HOME_SPRING * subDt) * dampFactor;
        clampSpeed(item);
        item.x += item.vx * subDt;
        item.y += item.vy * subDt;
      }

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          resolvePair(items[i], items[j], i, j);
        }
      }

      for (let i = 0; i < n; i++) {
        const item = items[i];
        clampAxis(item, 'x', 'vx', box.left + item.r, box.right - item.r);
        clampAxis(item, 'y', 'vy', box.top + item.r, box.bottom - item.r);
        clampSpeed(item);
      }
    }
  }

  function wave(items, x, y, radius, strength) {
    if (!Array.isArray(items) || items.length === 0) return;
    if (!Number.isFinite(radius) || radius <= 0) return;
    if (!Number.isFinite(strength) || strength === 0) return;

    const radiusSq = radius * radius;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const dx = item.x - x;
      const dy = item.y - y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= radiusSq) continue;

      let nx, ny, dist;
      if (distSq <= 1e-18) {
        [nx, ny] = deterministicNormal(i, 0);
        dist = 0;
      } else {
        dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
      }

      const t = 1 - dist / radius;
      const impulse = strength * (t * t * (3 - 2 * t));
      item.vx += nx * impulse;
      item.vy += ny * impulse;
      clampSpeed(item);
    }
  }

  function sweep(items, x1, y1, x2, y2, pad = 0) {
    if (!Array.isArray(items) || items.length === 0) return [];
    const dx = x2 - x1, dy = y2 - y1, a = dx * dx + dy * dy;
    const hits = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const r = item.r + pad;
      if (r < 0) continue;

      const fx = x1 - item.x, fy = y1 - item.y, c = fx * fx + fy * fy - r * r;

      if (c <= 0) {
        hits.push({ item: item, t: 0, index: i });
        continue;
      }
      if (a <= 0) continue;

      const hb = fx * dx + fy * dy;
      const disc4 = hb * hb - a * c;
      if (disc4 < 0) continue;

      const tEnter = (-hb - Math.sqrt(disc4)) / a;
      if (tEnter >= 0 && tEnter <= 1) {
        hits.push({ item: item, t: tEnter, index: i });
      }
    }

    return hits.sort((u, v) => u.t - v.t || u.index - v.index).map((h) => h.item);
  }

  return { step, wave, sweep };
})();
