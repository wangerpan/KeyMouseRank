const foley = (() => {
  const MAX_VOICES = 10;
  let ctx = null, masterIn = null, noiseBuf = null, enabled = false, motorRig = null;
  const voices = [];

  const clamp = (v, lo, hi, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb;
  };
  const jit = (base, pct = 0.12) => base * (1 + (Math.random() - 0.5) * pct);
  const disc = (nodes) => nodes.forEach((n) => { try { n.disconnect(); } catch (_) {} });

  function ensureContext() {
    if (ctx && ctx.state !== 'closed') return true;
    const AC = typeof AudioContext !== 'undefined'
      ? AudioContext
      : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
    if (!AC) return false;
    try {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.65;
      comp.connect(master); master.connect(ctx.destination);
      masterIn = comp;
      const len = Math.floor(ctx.sampleRate * 1.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (_) {
      ctx = masterIn = noiseBuf = null;
      return false;
    }
  }

  function cutVoice(v) { v.srcs.forEach((s) => { try { s.stop(0); } catch (_) {} }); disc(v.nodes); }
  function stopMotorNow() {
    if (!motorRig) return;
    const m = motorRig; motorRig = null;
    try { m.osc.stop(0); } catch (_) {}
    try { m.noise.stop(0); } catch (_) {}
    disc(m.nodes);
  }
  function stop() { while (voices.length) cutVoice(voices.pop()); stopMotorNow(); }

  function enable(on) {
    if (!on) {
      enabled = false;
      stop();
      return false;
    }
    if (!ensureContext()) return (enabled = false);
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => { enabled = false; stop(); });
      }
      enabled = true;
    } catch (_) {
      enabled = false;
      stop();
    }
    return enabled;
  }

  function addNoise(v, t, dur, type, freq, q, gain, endFreq) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(jit(freq), t);
    if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    flt.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.005, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(flt); flt.connect(g); g.connect(masterIn);
    src.start(t, Math.random() * 0.6, dur + 0.01);
    v.srcs.push(src);
    v.nodes.push(src, flt, g);
    return src;
  }

  function addThud(v, t, dur, type, f0, f1, gain) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(jit(f0, 0.08), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g); g.connect(masterIn);
    osc.start(t);
    osc.stop(t + dur + 0.01);
    v.srcs.push(osc);
    v.nodes.push(osc, g);
  }

  // [delay, dur, kind('n'|'t'), filter/oscType, f0, qOrF1, gain, endFreq]
  const HITS = {
    iron: [[0,.08,'n','bandpass',1080,1.2,.37],[0,.35,'t','triangle',183,89,.28],[.012,.42,'t','sine',414,376,.14],[.015,.51,'t','sine',877,827,.07]],
    bend: [[0,.12,'n','bandpass',335,3,.26,2120],[0,.19,'t','sine',122,276,.085]],
    pop: [[0,.084,'t','sine',452,1250,.28],[.005,.027,'n','highpass',2740,1,.14],[0,.057,'t','triangle',161,80,.14]],
    deep: [[0,.11,'t','sine',153,452,.34],[.015,.10,'n','bandpass',417,2,.27],[0,.16,'t','sine',113,52,.32]],
    crack: [[0,.165,'n','lowpass',1650,1,.45,220],[.026,.17,'t','triangle',96,36,.33],[.051,.09,'n','bandpass',971,.6,.3],[.092,.24,'n','bandpass',615,2,.35]],
    can: [[0,.099,'n','bandpass',2240,3,.41,319],[.027,.08,'n','bandpass',1743,1,.36],[.041,.12,'t','triangle',251,113,.16]],
    rewind: [[0,.32,'n','bandpass',380,1,.32,4410],[.05,.19,'t','sine',136,820,.115]],
    stamp:   [[0, 0.022, 'n', 'bandpass', 2200, 1.8, 0.32], [0, 0.075, 't', 'sine', 145, 46, 0.48], [0.003, 0.085, 'n', 'lowpass', 260, 0.8, 0.28]],
    tear:    [[0, 0.025, 'n', 'bandpass', 3200, 2.5, 0.24], [0.012, 0.13, 'n', 'bandpass', 1400, 1.6, 0.3, 2700]],
    crumple: [[0, 0.032, 'n', 'highpass', 2300, 1.0, 0.25], [0.028, 0.045, 'n', 'bandpass', 1700, 3.0, 0.22], [0.062, 0.07, 'n', 'bandpass', 1100, 2.2, 0.2, 2100]],
    bite:    [[0, 0.02, 'n', 'bandpass', 2300, 2.8, 0.3], [0, 0.055, 't', 'triangle', 220, 62, 0.42], [0.004, 0.06, 'n', 'lowpass', 460, 0.9, 0.24]],
    snap:    [[0, 0.014, 'n', 'highpass', 2500, 1.2, 0.34], [0, 0.03, 't', 'triangle', 190, 68, 0.26], [0.002, 0.045, 'n', 'bandpass', 1150, 2.0, 0.22]],
    lever:   [[0, 0.016, 'n', 'bandpass', 2900, 3.5, 0.24], [0, 0.065, 't', 'triangle', 165, 52, 0.38], [0.006, 0.07, 'n', 'bandpass', 720, 2.4, 0.22]],
    drop:    [[0, 0.022, 'n', 'bandpass', 920, 1.4, 0.24], [0, 0.09, 't', 'sine', 112, 40, 0.45], [0.004, 0.095, 'n', 'lowpass', 330, 0.8, 0.25]],
  };

  function hit(kind, power = 1) {
    const layers = HITS[kind];
    if (!layers || !enabled || !ctx || ctx.state === 'closed') return;
    const p = clamp(power, 0, 1, 1);
    if (p <= 0) return;
    while (voices.length >= MAX_VOICES) cutVoice(voices.shift());

    const t = ctx.currentTime;
    const v = { srcs: [], nodes: [] };
    let tail = null;
    for (let i = 0; i < layers.length; i++) {
      const [del, dur, mode, type, f0, qf1, g, endF] = layers[i];
      if (mode === 'n') tail = addNoise(v, t + del, dur, type, f0, qf1, g * p, endF);
      else addThud(v, t + del, dur, type, f0, qf1, g * p);
    }
    voices.push(v);
    if (tail) {
      tail.onended = () => {
        const idx = voices.indexOf(v);
        if (idx !== -1) voices.splice(idx, 1);
        disc(v.nodes);
      };
    }
  }

  function motor(power) {
    if (!enabled || !ctx || ctx.state === 'closed') return;
    const p = clamp(power, 0, 1, 0);
    const t = ctx.currentTime;

    if (p <= 0.002) {
      if (!motorRig || motorRig.stopping) return;
      const m = motorRig;
      m.stopping = true;
      m.gain.gain.cancelScheduledValues(t);
      m.gain.gain.setTargetAtTime(0.0001, t, 0.018);
      try { m.osc.stop(t + 0.07); } catch (_) {}
      try { m.noise.stop(t + 0.07); } catch (_) {}
      m.noise.onended = () => { if (motorRig === m) motorRig = null; disc(m.nodes); };
      return;
    }

    if (motorRig && motorRig.stopping) stopMotorNow();
    if (!motorRig) {
      const osc = ctx.createOscillator(), low = ctx.createBiquadFilter(), oscG = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(52, t);
      low.type = 'lowpass'; low.frequency.setValueAtTime(220, t);
      oscG.gain.value = 0.28;

      const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), noiseG = ctx.createGain();
      noise.buffer = noiseBuf; noise.loop = true;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(600, t); bp.Q.value = 1.4;
      noiseG.gain.value = 0.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      osc.connect(low); low.connect(oscG); oscG.connect(gain);
      noise.connect(bp); bp.connect(noiseG); noiseG.connect(gain);
      gain.connect(masterIn);
      osc.start(t); noise.start(t);
      motorRig = { osc, low, noise, bp, gain, stopping: false, nodes: [osc, low, oscG, noise, bp, noiseG, gain] };
    }

    const set = (param, val, tc = 0.04) => {
      param.cancelScheduledValues(t);
      param.setTargetAtTime(val, t, tc);
    };
    set(motorRig.osc.frequency, 52 + p * 34);
    set(motorRig.low.frequency, 210 + p * 280);
    set(motorRig.bp.frequency, 560 + p * 780);
    set(motorRig.gain.gain, 0.03 + p * 0.16, 0.035);
  }

  return { enable, hit, motor, stop };
})();
