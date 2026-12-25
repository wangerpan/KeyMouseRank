(function (root) {
  'use strict';

  var TEN_MINUTES_MS = 10 * 60 * 1000;

  function isValidMode(mode) {
    return mode === 'launch' || mode === 'merge' || mode === 'roll';
  }

  function isNonEmptyString(value) {
    return typeof value === 'string' && value.length > 0;
  }

  function isValidTime(ms) {
    return typeof ms === 'number' && Number.isFinite(ms) && ms >= 0;
  }

  function isIntInRange(value, min, max) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  function sanitizeSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      return null;
    }
    if (!isValidMode(snapshot.mode)) {
      return null;
    }
    if (!isIntInRange(snapshot.count, 1, 5)) {
      return null;
    }
    if (!isIntInRange(snapshot.bite, 1, snapshot.count)) {
      return null;
    }
    if (!isIntInRange(snapshot.level, 1, 5)) {
      return null;
    }
    if (typeof snapshot.wish !== 'boolean') {
      return null;
    }
    return {
      mode: snapshot.mode,
      count: snapshot.count,
      bite: snapshot.bite,
      level: snapshot.level,
      wish: snapshot.wish,
    };
  }

  function cloneSnapshot(snapshot) {
    return {
      mode: snapshot.mode,
      count: snapshot.count,
      bite: snapshot.bite,
      level: snapshot.level,
      wish: snapshot.wish,
    };
  }

  function compareSnapshot(a, b) {
    var aFiveBite = a.bite === 5 ? 1 : 0;
    var bFiveBite = b.bite === 5 ? 1 : 0;
    if (aFiveBite !== bFiveBite) {
      return aFiveBite - bFiveBite;
    }

    var aCleared = a.count === 5 ? 1 : 0;
    var bCleared = b.count === 5 ? 1 : 0;
    if (aCleared !== bCleared) {
      return aCleared - bCleared;
    }

    var aWish = a.wish ? 1 : 0;
    var bWish = b.wish ? 1 : 0;
    if (aWish !== bWish) {
      return aWish - bWish;
    }

    if (a.level !== b.level) {
      return a.level - b.level;
    }

    if (a.bite !== b.bite) {
      return a.bite - b.bite;
    }

    return a.count - b.count;
  }

  function create() {
    var activeId = null;
    var bestSnapshot = null;
    var memorySnapshot = null;
    var closedAtMs = null;

    function clearMemory() {
      memorySnapshot = null;
      closedAtMs = null;
    }

    function begin(id) {
      if (!isNonEmptyString(id)) {
        return;
      }
      if (id === activeId) {
        return;
      }
      activeId = id;
      bestSnapshot = null;
      clearMemory();
    }

    function report(id, snapshot) {
      if (activeId === null || id !== activeId) {
        return;
      }
      var clean = sanitizeSnapshot(snapshot);
      if (!clean) {
        return;
      }
      if (bestSnapshot === null || compareSnapshot(clean, bestSnapshot) >= 0) {
        bestSnapshot = clean;
      }
    }

    function close(id, nowMs) {
      if (activeId === null || id !== activeId) {
        return null;
      }
      var snapshot = bestSnapshot;
      activeId = null;
      bestSnapshot = null;

      if (!snapshot || !isValidTime(nowMs)) {
        clearMemory();
        return null;
      }

      memorySnapshot = snapshot;
      closedAtMs = nowMs;
      return cloneSnapshot(snapshot);
    }

    function take(nowMs) {
      if (memorySnapshot === null || closedAtMs === null) {
        return null;
      }
      if (!isValidTime(nowMs)) {
        return null;
      }
      var elapsed = nowMs - closedAtMs;
      if (elapsed < 0) {
        return null;
      }
      if (elapsed >= TEN_MINUTES_MS) {
        clearMemory();
        return null;
      }
      var result = cloneSnapshot(memorySnapshot);
      clearMemory();
      return result;
    }

    return {
      begin: begin,
      report: report,
      close: close,
      take: take,
    };
  }

  root.CompanionReturn = {
    create: create,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
