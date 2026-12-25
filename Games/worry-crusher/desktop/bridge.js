// Only this adapter knows about the client. Never send game text, keys or pointer paths.
(() => {
  'use strict';
  const mac = window.webkit?.messageHandlers?.crusher;
  const win = window.__TAURI_INTERNALS__;
  const send = event => {
    if (mac) mac.postMessage(event);
    else if (win) win.invoke('crusher_event', {event}).catch(() => {});
  };

  // A completed release takes priority over a partial one. Ties follow the last action.
  const ranks = {away:0, toss:1, kick:2, press:1, crush:2, pop:1, silent:2, draft:1, done:2};
  let best = 'away', prior = 'away';
  function select(cue) {
    if (cue !== best) { best = cue; send(cue); }
  }
  const desk = win ? {
    postMessage(config) {
      if (config === 'quit') return send('quit');
      const {mode,bg,pass} = config;
      send(['layout',mode,bg,pass?'pass':'solid'].join(':'));
    },
    drag() { send('drag'); }
  } : null;
  if (win) {
    let over = true;
    window.crusherHit = (x,y) => {
      const next = window.deskProbe?.(x/devicePixelRatio,y/devicePixelRatio) ?? true;
      if (next !== over) { over = next; send(next?'take':'pass'); }
    };
    window.crusherResetHit = () => { over = true; };
  }
  globalThis.KMRGame = Object.freeze({
    desk,
    ready() { send('ready'); },
    checkpoint() { prior = best; },
    undo() { select(prior); },
    result(cue) {
      if (Object.hasOwn(ranks,cue) && ranks[cue] >= ranks[best]) select(cue);
    }
  });
  addEventListener('error',()=>send('failed'),{once:true});
})();
