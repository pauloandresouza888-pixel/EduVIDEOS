/* =========================================================
   Maré — o jogo
   Uma capivara, um barco, um mar com horas próprias.
   Lançar · esperar · descer · pegar · soltar no aquário.
   ========================================================= */
(() => {
  const Mar = window.Mar;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const STORE = 'mare.v1';

  /* ---------------- os peixes (40 espécies) ---------------- */
  // corpos: 10 arquétipos; estados: comum, brilhante, enorme, antigo
  const BODIES = [
    { id: 'lanterna', name: 'lanterna', len: 16, body: 0.42, fin: 0.55, tail: 'fork', eye: 0.30, glow: 0.9 },
    { id: 'folha',    name: 'folha',    len: 22, body: 0.50, fin: 0.30, tail: 'round', eye: 0.22, glow: 0.3 },
    { id: 'agulha',   name: 'agulha',   len: 30, body: 0.16, fin: 0.20, tail: 'fork', eye: 0.14, glow: 0.2 },
    { id: 'balao',    name: 'balão',    len: 18, body: 0.95, fin: 0.20, tail: 'fan', eye: 0.28, glow: 0.2 },
    { id: 'peixe-sol',name: 'sol',      len: 20, body: 0.80, fin: 0.60, tail: 'fan', eye: 0.26, glow: 0.35 },
    { id: 'fita',     name: 'fita',     len: 34, body: 0.14, fin: 0.60, tail: 'long', eye: 0.12, glow: 0.25 },
    { id: 'pedra',    name: 'pedra',    len: 17, body: 0.72, fin: 0.15, tail: 'round', eye: 0.18, glow: 0.1 },
    { id: 'dente',    name: 'dente',    len: 26, body: 0.30, fin: 0.45, tail: 'fork', eye: 0.22, glow: 0.15 },
    { id: 'veu',      name: 'véu',      len: 24, body: 0.34, fin: 0.95, tail: 'long', eye: 0.20, glow: 0.5 },
    { id: 'tambor',   name: 'tambor',   len: 21, body: 0.62, fin: 0.35, tail: 'fan', eye: 0.24, glow: 0.2 },
  ];
  const ADJ = ['de vidro','de brasa','de neve','de sombra','de cobre','de fumaça','de âmbar','de prata','de sal','de vento'];
  const SUB = {
    comum:    { pt: '',        ds: 'comum',            star: 0 },
    brilhante:{ pt: 'brilhante',ds: 'brilha como se tivesse luz própria', star: 1 },
    enorme:   { pt: 'enorme',  ds: 'grande demais para o barco', star: 2 },
    antigo:   { pt: 'antigo',  ds: 'velho como o farol', star: 3 },
  };
  const STATE_WEIGHT = { comum: 0.60, brilhante: 0.24, enorme: 0.12, antigo: 0.04 };
  const PALETTE = ['#bfe6e6','#a9c4f5','#f0cf9a','#8fcbc0','#d9b8f0','#f2b9a8','#9fb3e0','#e8dcc0','#a8e0b8','#f0a8b8'];

  function buildSpecies() {
    const out = [];
    BODIES.forEach((b, bi) => {
      Object.keys(STATE_WEIGHT).forEach((st, si) => {
        const adj = ADJ[(bi * 3 + si * 7) % ADJ.length];
        out.push({
          id: b.id + '-' + st,
          body: b,
          state: st,
          name: `${b.name} ${adj}` + (st === 'comum' ? '' : `, ${SUB[st].pt}`),
          desc: st === 'comum'
            ? `um ${b.name} ${adj}, discreto, do tamanho de uma mão`
            : `${SUB[st].ds}`,
          star: SUB[st].star,
          color: PALETTE[(bi + si * 3) % PALETTE.length],
          scale: st === 'enorme' ? 1.8 : st === 'antigo' ? 1.25 : 1,
          depth: st === 'antigo' ? [0.55, 1] : st === 'enorme' ? [0.35, 0.85] : [0.05, 0.95],
          hour: st === 'antigo' ? 'noite' : null,
        });
      });
    });
    return out;
  }
  const SPECIES = buildSpecies();

  /* ---------------- save ---------------- */
  function loadSave() {
    try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); return s; } catch (e) { return null; }
  }
  function writeSave(s) {
    try { s.savedAt = Date.now(); localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }

  const save = Object.assign({
    caught: [], seenTutorial: false, day: 0.985, aquario: [], total: 0, firstTime: Date.now()
  }, loadSave() || {});

  // o tempo real passou mesmo: cada 20 min fora = um dia de mar
  (function avancaPeloMundo() {
    const DAY_MS = 20 * 60 * 1000;
    const ultimo = save.savedAt || save.firstTime;
    const fora = Date.now() - ultimo;
    if (fora > 60000) {
      const dias = fora / DAY_MS;
      save.day = ((save.day % 1) + dias) % 1;
      save.diasFora = (save.diasFora || 0) + Math.floor(dias);
      save.voltaDeLonge = Math.floor(dias) >= 1;
    }
    save.savedAt = Date.now();
  })();

  /* ---------------- som: só natureza ---------------- */
  const Som = (() => {
    let ctx = null, master = null, on = true, started = false, seaGain = null, windGain = null;
    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
      return ctx;
    }
    function noise(seconds, brown) {
      const len = ctx.sampleRate * seconds;
      const b = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else { d[i] = w * 0.7; }
      }
      return b;
    }
    function start() {
      if (!ensure() || started) return;
      started = true;
      // mar
      const s = ctx.createBufferSource(); s.buffer = noise(4, true); s.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      seaGain = ctx.createGain(); seaGain.gain.value = 0.13;
      s.connect(lp).connect(seaGain).connect(master); s.start();
      const l1 = ctx.createOscillator(); l1.frequency.value = 0.075;
      const l1g = ctx.createGain(); l1g.gain.value = 0.045; l1.connect(l1g).connect(seaGain.gain); l1.start();
      // vento
      const w = ctx.createBufferSource(); w.buffer = noise(5, false); w.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.7;
      windGain = ctx.createGain(); windGain.gain.value = 0.016;
      w.connect(bp).connect(windGain).connect(master); w.start();
      const l2 = ctx.createOscillator(); l2.frequency.value = 0.045;
      const l2g = ctx.createGain(); l2g.gain.value = 0.011; l2.connect(l2g).connect(windGain.gain); l2.start();
      const l3 = ctx.createOscillator(); l3.frequency.value = 0.06;
      const l3g = ctx.createGain(); l3g.gain.value = 500; l3.connect(l3g).connect(bp.frequency); l3.start();
    }
    const safe = (fn) => (...a) => { try { return fn(...a); } catch (e) {} };
    return {
      unlock: safe(() => { const c = ensure(); if (c && c.state === 'suspended') c.resume(); }),
      get on() { return on; },
      setOn: safe((v) => {
        on = v; if (v) { start(); this.unlock(); }
        if (master) master.gain.setTargetAtTime(v ? 0.16 : 0.0001, ctx.currentTime, 0.4);
      }),
      splash: safe((level = 0.5, when = 0) => {
        if (!on) return; ensure();
        const t0 = ctx.currentTime + when;
        const src = ctx.createBufferSource(); src.buffer = noise(0.9, false);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
        bp.frequency.setValueAtTime(900 + level * 800, t0);
        bp.frequency.exponentialRampToValueAtTime(300, t0 + 0.5);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.20 * level, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7);
        src.connect(bp).connect(g).connect(master); src.start(t0); src.stop(t0 + 0.9);
      }),
      creak: safe((level = 0.4) => {
        if (!on) return; ensure();
        const t0 = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(120, t0); o.frequency.exponentialRampToValueAtTime(92, t0 + 0.35);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05 * level, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
        o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.5);
      }),
      // assinaturas sonoras dos bichos
      critter(id) {
        try {
          if (!on) return; ensure();
          const t0 = ctx.currentTime;
          const tone = (type, f1, f2, dur, vol) => {
            const o = ctx.createOscillator(); o.type = type;
            o.frequency.setValueAtTime(f1, t0);
            o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
          };
          if (id === 'castor') { // tamborila na madeira: três batidas graves
            [0, 0.10, 0.22].forEach((d, i) => setTimeout(() => { try { tone('sine', 120 - i * 8, 62, 0.12, 0.045); } catch (e) {} }, d * 1000));
          } else if (id === 'garca') { // estala o bico: dois cliques secos
            [0, 0.14].forEach(d => setTimeout(() => { try { tone('square', 1900, 700, 0.05, 0.02); } catch (e) {} }, d * 1000));
          } else if (id === 'sapo') { // coaxa grave e curto
            tone('sawtooth', 96, 74, 0.22, 0.028);
          } else { // tartaruga sopra: ar de fole
            tone('sine', 320, 180, 0.55, 0.018);
          }
        } catch (e) {}
      },
      // resmungo baixinho da capivara ao puxar peso
      grunt(level = 0.5) {
        try {
          if (!on) return; ensure();
          const t0 = ctx.currentTime;
          const o = ctx.createOscillator(); o.type = 'sawtooth';
          o.frequency.setValueAtTime(150, t0);
          o.frequency.exponentialRampToValueAtTime(96, t0 + 0.24);
          const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 460;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.035 * level + 0.008, t0 + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
          o.connect(f).connect(g).connect(master); o.start(t0); o.stop(t0 + 0.34);
        } catch (e) {}
      },
      // arremesso: cada vara tem o seu timbre
      cast: safe((kind) => {
        if (!on) return; ensure();
        const t0 = ctx.currentTime;
        const map = { bambu: [220, 140, 'sine'], nailon: [1600, 900, 'sine'], castor: [400, 220, 'triangle'], osso: [2600, 1400, 'triangle'] };
        const [f1, f2, type] = map[kind] || map.bambu;
        const o = ctx.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(f1, t0);
        o.frequency.exponentialRampToValueAtTime(f2, t0 + 0.35);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
        o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.45);
      }),
      shimmer: safe((level = 0.5) => {
        if (!on) return; ensure();
        const t0 = ctx.currentTime;
        const src = ctx.createBufferSource(); src.buffer = noise(1.4, false);
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05 * level, t0 + 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
        src.connect(hp).connect(g).connect(master); src.start(t0); src.stop(t0 + 1.4);
      }),
      start,
      // textura de água processada: sem melodia, só movimento que acompanha a maré
      setTexture(k) {
        try {
          if (!ctx || !windGain) return;
          // o vento vira textura alta e a água ganha corpo conforme a maré
          windGain.gain.setTargetAtTime(0.010 + k * 0.014, ctx.currentTime, 1.8);
        } catch (e) {}
      },
      // o mar de cada hora: intensidade da água
      setSea(k) {
        try {
          if (!ctx || !seaGain) return;
          seaGain.gain.setTargetAtTime(0.07 + k * 0.11, ctx.currentTime, 3.5);
        } catch (e) {}
      },
      setWind(k) { if (windGain && ctx) windGain.gain.setTargetAtTime(0.012 + k * 0.02, ctx.currentTime, 1.2); }
    };
  })();

  /* ---------------- estado do jogo ---------------- */
  const G = {
    phase: 'intro', // intro | tutorial | idle | sailing | flying | waiting | bite | diving | reeling | landed
    sailToX: null,
    aim: null,
    bobber: null,   // {x,y, depth}
    line: null,
    biteAt: 0,
    fish: null,
    hook: null,
    fishes: [],
    depth: 0,
    dragging: false,
    downAt: 0,
    lastCatch: null,
    startedAt: Date.now(),
  };

  function updateHUD() {
    $('fishcount').textContent = `${save.total} ${save.total === 1 ? 'peixe' : 'peixes'}`;
    $('hourTag').textContent = `${Mar.hourName()} · ${currentRod().name}`;
    $('clock').textContent = `${Mar.hourName()} · ${Mar.clockText()}`;
    const d = clamp(G.phase === 'diving' ? 0.15 + G.depth * 0.85 : 0.5, 0.02, 0.98);
    document.getElementById('depthDot').style.left = `${Math.round(d * 100)}%`;
  }

  let hintTimer = null;
  function hint(text, urgent) {
    const h = $('hint');
    h.innerHTML = text;
    h.classList.toggle('urgent', !!urgent);
    h.classList.add('on');
  }

  // mensagem com tempo próprio: a próxima cancela esta
  function say(text, ms = 4000, urgent) {
    clearTimeout(hintTimer);
    hint(text, urgent);
    hintTimer = setTimeout(() => {
      const h = $('hint');
      h.classList.remove('on', 'urgent');
    }, ms);
  }

  /* ---------------- pescaria ---------------- */
  function enterIdle() {
    G.phase = 'idle';
    G.fish = null;
    G.bobber = null;
    G.hook = null;
    Mar.setHook(null);
    Mar.dropLine(0.35);
    hint('Arraste no mar para lançar · arraste o barco para navegar.');
  }

  function launch(x, y) {
    const size = Mar.size;
    const bx = size.boatX;
    const startY = size.horizon + 26;
    const rod = currentRod();
    const rawDist = clamp((y - startY) / (size.h - startY), 0, 1);
    const dist = Math.min(rawDist, rod.reach);
    if (rawDist > rod.reach + 0.03) {
      say(`A ${rod.name} não alcança tão longe.`, 3200);
    }
    Som.splash(rod.splash);
    Som.cast(rod.id);
    // quanto mais longe, mais fundo (e mais longe do barco)
    const depthZone = clamp(dist, 0, 1);
    G.phase = 'flying';
    G.bobber = { x, y, t: 0, from: { x: bx, y: startY }, to: { x, y }, depthZone };
    G.fish = chooseFish(depthZone);
    G.biteAt = rand(3.5, 9);

    hint('…');
    Som.splash(0.45);

    const flight = 620;
    const t0 = performance.now();
    (function fly(now) {
      const k = clamp((now - t0) / flight, 0, 1);
      const e = 1 - Math.pow(1 - k, 2);
      G.bobber.x = G.bobber.from.x + (G.bobber.to.x - G.bobber.from.x) * e;
      G.bobber.y = G.bobber.from.y + (G.bobber.to.y - G.bobber.from.y) * e - Math.sin(k * Math.PI) * 34;
      if (k < 1) requestAnimationFrame(fly);
      else {
        G.phase = 'waiting';
    clearTimeout(hintTimer);
    $('hint').classList.remove('on', 'urgent');
        G.bobber.y = y;
        G.bobber.hot = false;
        G._waitStart = performance.now();
        Som.splash(0.3);
        Mar.ripple(x, y);
        hint('Espere. A boia vai avisar.');
      }
      Mar.setBobber(G.bobber);
    })(t0);
  }

  function chooseFish(depthZone) {
    const hour = Mar.hourName();
    const pool = SPECIES.filter(s => {
      if (s.state === 'antigo' && hour !== 'noite' && hour !== 'madrugada') return false;
      const [a, b] = s.depth;
      return depthZone >= a - 0.12 && depthZone <= b + 0.12;
    });
    // no pôr do sol impossível, tudo o que vem é raro
    const fogo = Mar.fireActive ? 6 : 1;
    const weights = pool.map(s => STATE_WEIGHT[s.state] * (s.state === 'antigo' ? depthZone * 2.2 : 1) *
      (s.state === 'comum' ? 1 : fogo));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1] || SPECIES[0];
  }

  function onBite() {
    G.phase = 'bite';
    G._biteAt = performance.now();
    if (G.bobber) G.bobber.hot = true;
    Mar.setBobber(G.bobber);
    hint('Puxou o anzol. <b>Segure</b> para descer.', true);
    Som.splash(0.65);
    Mar.ripple(G.bobber.x, G.bobber.y);
    Mar.feel(0.9);
  }

  function startDive() {
    G.phase = 'diving';
    G.downAt = performance.now();
    G.depth = 0;
    hint('Segure para descer… solte para subir.');
    Som.splash(0.5);
  }

  /* ---------------- desenho do peixe e do caderno ---------------- */
  // desenho de contorno à mão: um traço que treme, como no caderno de campo
  function drawSketch(ctx, sp, w, h, t) {
    const b = sp.body;
    const cx = w * 0.40, cy = h * 0.52;
    const L = w * 0.30, Hh = h * 0.26 * (0.55 + b.body * 0.7);
    const wob = (seed) => Math.sin((t + seed) / 900) * 0.6;

    ctx.save();
    ctx.strokeStyle = 'rgba(234,243,242,0.82)';
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';

    // corpo, feito de dois arcos desencontrados (como à mão)
    ctx.beginPath();
    ctx.ellipse(cx, cy + wob(0), L, Hh, 0, 0.2, Math.PI * 1.85);
    ctx.stroke();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(cx, cy + wob(300), L * 1.02, Hh * 0.99, 0, Math.PI * 0.1, Math.PI * 1.75);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // cauda
    ctx.beginPath();
    ctx.moveTo(cx - L * 0.95, cy);
    if (b.tail === 'fork') {
      ctx.lineTo(cx - L * 1.7, cy - Hh * 0.8);
      ctx.moveTo(cx - L * 0.95, cy);
      ctx.lineTo(cx - L * 1.7, cy + Hh * 0.8);
    } else if (b.tail === 'long') {
      ctx.quadraticCurveTo(cx - L * 2, cy - Hh * 0.3, cx - L * 2.3, cy + Hh * 0.6);
    } else {
      ctx.quadraticCurveTo(cx - L * 1.8, cy - Hh, cx - L * 1.9, cy + Hh);
    }
    ctx.stroke();

    // nadadeira
    if (b.fin > 0.3) {
      ctx.beginPath();
      ctx.moveTo(cx - L * 0.1, cy - Hh * 0.8);
      ctx.quadraticCurveTo(cx + L * 0.2, cy - Hh * (1 + b.fin * 0.6), cx + L * 0.45, cy - Hh * 0.75);
      ctx.stroke();
    }

    // olho: um ponto e um risco
    ctx.beginPath();
    ctx.arc(cx + L * 0.6, cy - Hh * 0.12, 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + L * 0.68, cy - Hh * 0.16);
    ctx.lineTo(cx + L * 0.78, cy - Hh * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawIcon(ctx, sp, w, h, t) {
    const b = sp.body;
    const cx = w * 0.42, cy = h * 0.5;
    const L = w * 0.34, H = h * 0.34;
    ctx.save();
    ctx.fillStyle = sp.color;
    // corpo
    ctx.beginPath();
    ctx.ellipse(cx, cy, L, H * (0.5 + b.body * 0.6), 0, 0, Math.PI * 2);
    ctx.fill();
    // cauda
    ctx.beginPath();
    if (b.tail === 'fork') {
      ctx.moveTo(cx - L, cy); ctx.lineTo(cx - L * 1.7, cy - H * 0.7); ctx.lineTo(cx - L * 1.5, cy); ctx.lineTo(cx - L * 1.7, cy + H * 0.7);
    } else if (b.tail === 'round' || b.tail === 'fan') {
      ctx.ellipse(cx - L * 1.25, cy, L * 0.35, H * (0.5 + b.fin * 0.5), 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(cx - L, cy); ctx.quadraticCurveTo(cx - L * 2.1, cy - H, cx - L * 2.4, cy + H * 0.2);
      ctx.quadraticCurveTo(cx - L * 1.8, cy, cx - L, cy);
    }
    ctx.fill();
    // nadadeira
    if (b.fin > 0.3) {
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(cx + L * 0.1, cy - H * 0.45, L * 0.42, H * b.fin * 0.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // olho
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(cx + L * 0.62, cy - H * 0.12, Math.max(1, H * b.eye * 0.5), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,20,25,0.85)';
    ctx.beginPath(); ctx.arc(cx + L * 0.65, cy - H * 0.12, Math.max(0.6, H * b.eye * 0.22), 0, Math.PI * 2); ctx.fill();
    // brilho
    if (sp.state === 'brilhante' || sp.state === 'antigo') {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin((t || 0) / 400);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, L * 1.3, H * 1.1, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function openNotebook() {
    const list = $('note-list');
    if (!save.caught.length) {
      list.innerHTML = '<p class="empty">O caderno está em branco. Toda página começa com a primeira linha jogada ao mar.</p>';
    } else {
      // cada peixe numa página à mão, com a hora em que foi visto, como anotação de verdade
      const seen = save.caught.map(id => {
        const sp = SPECIES.find(s => s.id === id) || { id, name: id, desc: '', color: '#bfe6e6', body: BODIES[0], state: 'comum' };
        const when = (save.when && save.when[id]) || '';
        return { sp, when };
      });
      // embaralha estável: a ordem é sempre a mesma, mas não é a da lista
      const seq = seen.slice().sort((a, b) => (a.sp.id.length % 7) - (b.sp.id.length % 7) || a.sp.name.localeCompare(b.sp.name));
      const faltam = SPECIES.filter(sp => !save.caught.includes(sp.id));

      const viuAntigo = save.caught.some(id => (SPECIES.find(x => x.id === id) || {}).state === 'antigo');
      const paginaAntiga = viuAntigo
        ? `<div class="entry antiga">
             <div><div class="nm">— outra letra —</div>
             <div class="ds">"a baleia não é peixe: é a parte do mar que ficou de fora quando o mar foi feito. ela passa por baixo de quem espera, e não pede nada."</div></div>
           </div>`
        : '';

      list.innerHTML = paginaAntiga + seq.map(({ sp, when }) =>
        `<div class="entry"><canvas class="thumb" data-id="${sp.id}" width="108" height="68"></canvas>
          <div><div class="nm">${sp.name}</div><div class="ds">${sp.desc}</div>
          ${when ? `<div class="wh">${when}</div>` : ''}</div></div>`
      ).join('') + (faltam.length
        ? `<div class="ghosts">${faltam.map(sp =>
            `<div class="entry ghost"><canvas class="thumb" data-ghost="${sp.id}" width="108" height="68"></canvas>
             <div><div class="nm">— — —</div></div></div>`).join('')}</div>`
        : '');

      list.querySelectorAll('canvas.thumb').forEach(cv => {
        const c = cv.getContext('2d');
        c.scale(2, 2);
        if (cv.dataset.ghost) {
          const sp = SPECIES.find(x => x.id === cv.dataset.ghost);
          c.globalAlpha = 0.13;
          drawSketch(c, sp, 54, 34, 0);
        } else {
          const sp = SPECIES.find(x => x.id === cv.dataset.id);
          if (sp) drawSketch(c, sp, 54, 34, performance.now());
        }
      });
    }
    $('drawer').classList.add('on');
    $('drawer').setAttribute('aria-hidden', 'false');
    $('scrim').classList.add('on');
  }
  function closeNotebook() {
    $('drawer').classList.remove('on');
    $('drawer').setAttribute('aria-hidden', 'true');
    $('scrim').classList.remove('on');
  }

  function showCatch(sp) {
    const c = $('catch');
    c.querySelector('b').innerHTML = `${sp.name}`;
    c.querySelector('span').textContent = 'guardado no aquário do barco';
    c.classList.add('on');
    clearTimeout(showCatch._t);
    showCatch._t = setTimeout(() => c.classList.remove('on'), 4200);
  }

  /* ---------------- o quadro da pescaria ---------------- */
  function tick(now) {
    // a palavra na areia: perto da cabana, a legenda aparece sozinha
    if (save.areia && save.areia.legenda && Math.abs(Mar.boatX - 0.13) < 0.07) {
      const hAgora = Mar.hourName();
      if (hAgora !== 'madrugada' && hAgora !== 'noite' && G._areiaVista !== save.areia.dia) {
        G._areiaVista = save.areia.dia;
        say(`Na areia, a palavra: <i>${save.areia.saida}</i> — ${save.areia.legenda}.`, 4200);
      }
    }

    const size = Mar.size;

    if (G.phase === 'waiting') {
      G.bobber.y = G.bobber.y + Math.sin(now / 420) * 0.02;
      if (now - (G._waitStart || (G._waitStart = now)) > G.biteAt * 1000) onBite();
    }
    if (G.phase === 'bite') {
      // a boia some: o peixe puxa para baixo
      G.bobber.sub = (G.bobber.sub || 0) + 2.2;
      if (now - G._biteAt > 9000 && !G.dragging) { // o jogador demorou; o peixe solta
        G._biteAt = undefined;
        hint('Ele soltou o anzol. Arraste para lançar de novo.');
        G.phase = 'idle';
        G.bobber = null;
        Mar.setBobber(null);
        Mar.dropLine(0.3);
      }
    }
    if (G.phase === 'diving') {
      const held = G.dragging;
      Mar.setDive({ depth: G.depth, fish: G.depth > 0.45 ? G.fish : null, reel: 0 });
      G.depth += (held ? 0.55 : -0.5) * (1 / 60);
      G.depth = clamp(G.depth, 0, 1);
      if (G.depth >= 0.985) {
        // chegou ao fundo: vê o peixe
        G.phase = 'reeling';
        G.fishSeen = G.fish;
        G.reelUp = 0;
        hint('Puxe para cima. <b>Arraste</b> o peixe até o barco.');
        Mar.feel(1.2);
        Som.shimmer(0.7);
      }
    }
    if (G.phase === 'reeling') {
      // cabo de guerra: segurar puxa, mas a linha estica; soltar alivia
      const raridade = G.fishSeen ? ({ comum: 0, brilhante: 0.25, enorme: 0.45, antigo: 0.6 })[G.fishSeen.state] || 0 : 0;
      const heavy = G.fishSeen ? clamp((G.fishSeen.scale - 0.8) / 1.2 + raridade * 0.5, 0, 1) : 0;
      const tNow = G.tension || 0;
      const push = G.dragging ? 0.15 * (0.6 + heavy) * (1 + tNow * 1.7) : -0.55 * (0.6 + heavy);
      G.tension = clamp(tNow + push / 60, 0, 1);
      if (G.dragging && heavy > 0.45 && Math.random() < 0.004) Som.grunt(0.5);
      if (G.dragging && G.tension < 0.98) {
        G.reelUp = clamp((G.reelUp || 0) + 0.45 / 60, 0, 1);
      }
      if (G.tension >= 0.99) {
        // a linha arrebenta: o peixe escapa
        G.tension = 0;
        G.reelUp = 0;
        G.fishSeen = null;
        G.phase = 'idle';
        Mar.setDive(null);
        Mar.setWeight(0);
        Som.splash(0.8);
        say('Ele foi embora.', 2400);
        setTimeout(() => { if (G.phase === 'idle') enterIdle(); }, 1800);
        return;
      }
      Mar.setDive({ depth: 1, fish: G.fishSeen, reel: G.reelUp || 0 });
      if ((G.reelUp || 0) >= 0.995) landFish();
    }
    if (G.phase === 'landed' || G.phase === 'idle') Mar.setDive(null);
    if (G.phase === 'waiting' || G.phase === 'bite') Mar.setBobber(G.bobber);

    // um antigo por perto: a luz baixa e o silêncio cresce
    const antigoPerto = G.phase === 'reeling' && G.fishSeen && G.fishSeen.state === 'antigo';
    if (Mar.setDim) Mar.setDim(antigoPerto ? 1 : 0);

    // o peso do peixe atravessa o mundo: vara, capivara e barco
    const pesoAlvo =
      G.phase === 'reeling' ? 0.35 + (G.fishSeen ? Math.min(1, (G.fishSeen.scale - 0.8) / 1.2) : 0) * 0.65
      : G.phase === 'bite' ? 0.25
      : G.phase === 'landed' ? 0.45
      : 0;
    G.peso = (G.peso == null ? 0 : G.peso) + (pesoAlvo - (G.peso || 0)) * 0.06;
    Mar.setWeight(G.peso);

    // câmera: sobe para navegar, desce para pescar
    const nearPhases = { waiting: 0.8, bite: 1, diving: 1, reeling: 1, landed: 0.9, flying: 0.7 };
    const targetFocus = nearPhases[G.phase] != null ? nearPhases[G.phase] : 0;
    G.focus = (G.focus == null ? 0 : G.focus) + (targetFocus - (G.focus || 0)) * 0.045;
    Mar.setFocus(G.focus);

    // bando de pássaros: uma vez por sessão, e o mundo fica quieto
    if (!G._flockDone && performance.now() - G.startedAt > 45000 && performance.now() - G.startedAt < 46000) {
      G._flockDone = true;
      Mar.startFlock();
      Som.creak(0.6);
      hint('Um bando atravessa o céu. Fique quieto.', false);
      G.silenceUntil = performance.now() + 4000;
    }

    // o pôr do sol que não existe: a cada 2-3 dias, no minuto do sol baixo
    const hh = (Mar.day * 24) % 24;
    const diaInt = Math.floor(Mar.dayTotal || 0);
    if (G.fireDay !== diaInt) {
      const diaDoFogo = (save.fireDay != null) ? save.fireDay : (diaInt + 2 + Math.floor(Math.random() * 2));
      if (diaInt >= diaDoFogo && hh > 17.6 && hh < 18.5 && !Mar.fireActive) {
        G.fireDay = diaInt;
        save.fireDay = diaInt + 2 + Math.floor(Math.random() * 2);
        writeSave(save);
        Mar.fireSunset(true);
        Som.shimmer(1);
        say('O céu ficou de uma cor que não existe.', 5000);
      } else if (Mar.fireActive && (hh > 18.9 || hh < 17.4)) {
        Mar.fireSunset(false);
      }
    }

    // farol: acende uma vez por dia do jogo (8 s) e revela o ponto do peixe antigo
    const dayCount = Math.floor(Mar.dayTotal || 0);
    if (dayCount !== G._dayCount) {
      G._dayCount = dayCount;
      if (dayCount >= 1) triggerBeacon();
    }
    if (G.beaconUntil && performance.now() > G.beaconUntil) {
      G.beaconUntil = null;
      Mar.setBeacon(0);
      if (Mar.setRevealPoint) Mar.setRevealPoint(null);
    }

    // navegação: o barco vai sozinho até o ponto escolhido
    if (G.phase === 'sailing') {
      const M = Mar.size;
      const done = Math.abs(M.boatX - G.sailToX) < 0.006;
      if (done) { G.phase = 'idle'; enterIdle(); }
    }

    if (G.phase === 'reeling') {
      const t = G.tension || 0;
      hint(t > 0.8 ? 'A linha está esticando. <b>Solte.</b>' :
           t < 0.25 ? 'Puxe devagar: <b>segure</b>.' :
           'Solte e segure no ritmo.', t > 0.8);
    }

    updateHUD();
    requestAnimationFrame(tick);
  }

  function landFish() {
    const sp = G.fishSeen || G.fish;
    const repetido = sp && save.caught.includes(sp.id);
    G.phase = 'landed';
    G.lastCatch = sp;
    save.total += 1;
    if (repetido) {
      // já está no caderno: devolve na hora, com um gesto e um som de água
      G.phase = 'landed';
      Mar.setDive(null);
      Mar.setWeight(0);
      Mar.presentFish(sp);
      setTimeout(() => {
        Som.splash(0.9);
        say(`${sp.name} já está no caderno. De volta ao mar.`, 3600);
      }, 1400);
      setTimeout(() => {
        Mar.presentFish(null);
        G.fishSeen = null;
        enterIdle();
      }, 4200);
      return;
    }

    if (!save.caught.includes(sp.id)) {
      save.caught.push(sp.id);
      if (!save.when) save.when = {};
      save.when[sp.id] = `${Mar.hourName()} · ${String(Math.floor((Mar.day % 1) * 24)).padStart(2, '0')}h`;
    }
    const antes = save._rodId;
    const agora = currentRod().id;
    if (agora !== antes) {
      save._rodId = agora;
      writeSave(save);
      if (antes) setTimeout(() => say(`Agora você pesca com a ${currentRod().name}.`, 4500), 1200);
    }

    // caderno cheio: a baleia passa, uma única vez na vida daquele save
    if (save.caught.length >= SPECIES.length && !save._whale) {
      save._whale = true;
      writeSave(save);
      if (Mar.showWhale) Mar.showWhale();
      if (Mar.whaleBubble) setTimeout(() => Mar.whaleBubble(), 7000);
      setTimeout(() => { if (Mar.finalWord) Mar.finalWord('o mar continua', 3.4); }, 21000);
      setTimeout(() => say('O caderno está cheio. O mar não diz nada.', 5000), 2500);
    }

    if (save.total === 3) setTimeout(() => {
      speak('castor', 0.13);
      syncLamp();
      hint('O castor deixou um lampião na proa. À noite, ele revela as sombras.');
    }, 1400);
    save.aquario.push(sp.id);
    writeSave(save);
    Som.splash(0.7); Som.creak(0.6);
    Mar.feel(1.4);
    if (Mar.presentFish) Mar.presentFish(sp);
    checarPedidos(sp);
    showCatch(sp);
    maybeTalkNear(G.bobber && G.bobber.x != null ? G.bobber.x / Mar.size.w : Mar.size.boatX);
    hint('Solte no convés. Ele vai nadar no caderno.');
    Mar.setHook(null);
    setTimeout(() => {
      if (G.phase === 'landed') enterIdle();
    }, 3600);
  }

  /* ---------------- entrada ---------------- */
  function toGameCoords(e) {
    const r = $('mar').getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  }

  function canLaunch() { return G.phase === 'idle'; }

  document.addEventListener('pointerdown', (e) => {
    if (G.phase === 'intro' || G.phase === 'tutorial') return;
    if (e.target && e.target.closest && e.target.closest('button, .drawer, .scroll')) return;
    const p = toGameCoords(e);
    G.dragging = true;
    if (canLaunch()) {
      G.dragStart = p;
      hint('Solte…');
    } else if (G.phase === 'bite') {
      // segurar já começa a descer, sem precisar soltar antes
      startDive();
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (!G.dragging || !canLaunch()) return;
    const p = toGameCoords(e);
    // prévia do arco
    G.aim = p;
    hint(Math.abs(p.y - G.dragStart.y) > 30 ? 'Solte…' : 'Arraste em direção ao mar.');
  });

  document.addEventListener('pointerup', (e) => {
    if (!G.dragging) return;
    if (G.phase === 'diving' || G.phase === 'reeling') {
      G.dragging = false;
      hint(G.phase === 'diving' ? 'Solte para subir, segure para descer.' : 'Segure para puxar o peixe.');
      return;
    }
    const p = toGameCoords(e);
    G.dragging = false;
    if (canLaunch()) {
      const moved = Math.hypot(p.x - G.dragStart.x, p.y - G.dragStart.y);
      const size = Mar.size;
      const horizontal = Math.abs(p.x - G.dragStart.x) > Math.abs(p.y - G.dragStart.y) * 1.4;
      const nearBoatBand = p.y < size.horizon + (size.h - size.horizon) * 0.22;

      if (moved > 40 && horizontal && nearBoatBand) {
        // navegar: leva o barco na direção arrastada
        G.phase = 'sailing';
        G.sailToX = clamp(p.x / size.w, 0.16, 0.84);
        Mar.sailTo(G.sailToX);
        Som.creak(0.4);
        hint('Navegando…');
      } else if (moved > 40) {
        launch(p.x, p.y);
      } else {
        hint('Arraste no mar para lançar · arraste perto do barco para navegar.');
      }
    }
    G.aim = null;
  });

  window.addEventListener('resize', () => {});

  /* ---------------- botões ---------------- */
  // uma mão desenhada arrasta uma vez, e desaparece
  function showFirstHint() {
    if (G.phase !== 'idle') return; // você já descobriu sozinho
    say('<span class="hand">☝</span> arraste o barco pelo mar', 5200);
  }

  function begin() {
    Som.unlock(); Som.start();
    document.body.classList.add('played');
    $('intro').classList.remove('on');
    if (!save.seenTutorial) {
      $('tutorial').classList.add('on');
      save.seenTutorial = true;
      writeSave(save);
    } else {
      enterIdle();
    }
  }
  $('btn-start').addEventListener('click', begin);
  $('btn-tutorial-ok').addEventListener('click', () => {
    $('tutorial').classList.remove('on');
    enterIdle();
  });
  $('btn-resume').addEventListener('click', () => {
    Som.unlock(); Som.start();
    document.body.classList.add('played');
    $('intro').classList.remove('on');
    enterIdle();
  });
  $('btn-help').addEventListener('click', () => {
    $('tutorial').classList.add('on');
    $('intro').classList.remove('on');
    $('tutorial').querySelector('#btn-tutorial-ok').textContent = 'Voltar ao mar';
  });
  $('btn-quadro').addEventListener('click', () => {
    const cx = Mar.cabinX;
    const perto = cx != null && Math.abs(Mar.boatX - cx) < 0.13;
    if (!perto) { say('O quadro fica no cais, na cabana da margem.', 3200); return; }
    if ($('quadro').classList.contains('on')) fecharQuadro(); else abrirQuadro();
  });
  $('btn-full').addEventListener('click', () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });
  $('btn-note').addEventListener('click', openNotebook);
  $('btn-close-note').addEventListener('click', closeNotebook);
  $('scrim').addEventListener('click', closeNotebook);
  $('btn-sound').addEventListener('click', (e) => {
    const next = !Som.on;
    Som.setOn(next);
    e.currentTarget.setAttribute('aria-pressed', String(next));
    e.currentTarget.style.opacity = next ? '1' : '0.4';
    if (next) Som.splash(0.3);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNotebook();
    if (e.key === 'n' || e.key === 'N') openNotebook();
  });

  /* ---------------- a fala dos bichos ---------------- */
  // a língua é o português com água na boca: vogais arrastadas, consoantes moles
  function watery(txt) {
    return txt
      .replace(/a/gi, (m) => (Math.random() < 0.55 ? m + 'a' : m))
      .replace(/e/gi, (m) => (Math.random() < 0.4 ? m + 'e' : m))
      .replace(/o/gi, (m) => (Math.random() < 0.45 ? m + 'o' : m))
      .replace(/([mnlr])/g, (m) => (Math.random() < 0.25 ? m + m : m));
  }

  const TALK = {
    castor: [
      { saida: 'A madeira boa vem na maré de dentro.', legenda: 'A madeira boa vem na maré de dentro.' },
      { saida: 'Já remendei três cascos esta semana.', legenda: 'Já remendei três cascos esta semana.' },
      { saida: 'Se escurecer, acende o lampião. As sombras gostam de ser vistas.', legenda: 'Se escurecer, acende o lampião.' },
    ],
    garca: [
      { saida: 'Eu não pesco. Eu espero que alguém pesque.', legenda: 'Eu não pesco. Só espero.' },
      { saida: 'O peixe que você quer está onde você já foi, mas em outra hora.', legenda: 'O peixe está onde você já foi, em outra hora.' },
      { saida: 'Pescoço comprido vê longe. Estômago pequeno perdoa.', legenda: 'Pescoço comprido vê longe.' },
    ],
    sapo: [
      { saida: 'Ouvi tudo o que caiu na água esta noite.', legenda: 'Ouvi tudo o que caiu na água.' },
      { saida: 'A lua também caiu, mas ninguém me acreditou.', legenda: 'A lua também caiu.' },
      { saida: 'Se você ficar quieto dois minutos, eu falo mais.', legenda: 'Fique quieto dois minutos.' },
    ],
    tartaruga: [
      { saida: 'Antes do farol, essa água era só escura.', legenda: 'Antes do farol, essa água era só escura.' },
      { saida: 'Hoje o peixe antigo gosta da hora em que a lua nasce atrasada.', legenda: 'Hoje o peixe antigo gosta da madrugada.' },
      { saida: 'Eu já fui rápida. Você não vai acreditar, mas já fui.', legenda: 'Eu já fui rápida.' },
    ],
  };

  let talkTimer = null;
  function speak(kind, x) {
    const lines = TALK[kind];
    if (!lines) return;
    const l = pick(lines);
    const c = $('catch');
    c.querySelector('b').innerHTML = watery(l.saida);
    c.querySelector('span').textContent = l.legenda;
    c.classList.add('on', 'talk');
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => c.classList.remove('on', 'talk'), 5200);
    Som.splash(0.25);
  }

  // largura falada do bicho: fala quando ela pesca algo na frente
  function maybeTalkNear(x) {
    const hour = Mar.hourName();
    const near = CRITTERS.find(c => c.hours.includes(hour) && Math.abs(critterX(c) - x) < 0.16);
    if (near) setTimeout(() => speak(near.kind, near.x), 900);
  }

  // a tartaruga dá uma dica de hora por dia do jogo
  function turtleTip() {
    const dia = Math.floor(Mar.dayTotal || 0);
    if (G.tipDay === dia) return;
    G.tipDay = dia;
    const horas = ['primeira luz', 'manhã', 'meio-dia', 'tarde', 'pôr do sol', 'crepúsculo', 'noite', 'madrugada'];
    const boa = horas[Math.floor(Math.random() * horas.length)];
    const c = $('catch');
    c.querySelector('b').innerHTML = watery('A tartaruga levanta a cabeça devagar.');
    c.querySelector('span').textContent = `Hoje o peixe antigo gosta da ${boa}.`;
    c.classList.add('on', 'talk');
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => c.classList.remove('on', 'talk'), 6200);
    Som.critter('tartaruga');
  }

  /* ---------------- o farol ---------------- */
  function triggerBeacon() {
    const t = performance.now();
    G.beaconUntil = t + 8000;
    G.antigoPoint = { x: 0.22 + Math.random() * 0.56, hour: Mar.hourName() };
    if (Mar.setRevealPoint) Mar.setRevealPoint(G.antigoPoint.x);
    Mar.setBeacon(1);
    Som.shimmer(0.8);
    say('O farol acendeu. Olhe a água.', 4500);
    // o peixe antigo passa exatamente no ponto revelado, enquanto a luz dura
    G.antigoFalso = setTimeout(() => {
      if (Mar.spawnFish) {
        const sp = SPECIES.find(s => s.state === 'antigo');
        if (sp) Mar.spawnFish(sp.color, false);
      }
    }, 1600);
  }

  /* ---------------- o quadro de pedidos do cais ---------------- */
  const PEDIDOS = [
    // primeira rodada: castor, garça, sapo
    { id: 'madeira',  bicho: 'castor',    pede: 'madeira',          quer: 'enorme',    premio: 'toldo',    texto: 'Um toldo contra a chuva' },
    { id: 'claro',    bicho: 'garca',     pede: 'um peixe claro',    quer: 'brilhante', premio: 'banco',    texto: 'Um banco de madeira melhor' },
    { id: 'noite',    bicho: 'sapo',      pede: 'algo que só saia à noite', quer: 'antigo', premio: 'lampiao', texto: 'Um lampião maior' },
    // segunda rodada: tartaruga e garça revezam o quadro
    { id: 'fundo',    bicho: 'tartaruga', pede: 'um peixe que viva no fundo', quer: 'fundo', premio: 'rede', texto: 'Uma rede nova na proa' },
    { id: 'raro',     bicho: 'garca',     pede: 'o peixe que ninguém viu', quer: 'antigo', premio: 'lenha', texto: 'Lenha seca para o lampião' },
    { id: 'cardume',  bicho: 'tartaruga', pede: 'três peixes no mesmo dia', quer: 'tres', premio: 'sino', texto: 'Um sino de vento no mastro' },
  ];
  const RODADA2 = ['fundo', 'raro', 'cardume'];

  function pedidosAtivos() {
    const feitos = save.feitos || [];
    const primeira = PEDIDOS.slice(0, 3).filter(p => !feitos.includes(p.id));
    if (primeira.length) return primeira;
    return PEDIDOS.filter(p => RODADA2.includes(p.id) && !feitos.includes(p.id));
  }

  function abrirQuadro() {
    const el = $('quadro');
    if (!el) return;
    const ativos = pedidosAtivos();
    const feitos = save.feitos || [];
    el.innerHTML = ativos.length
      ? ativos.map(p => `<div class="papel" data-pedido="${p.id}">
            <div class="quem">${p.bicho}</div>
            <div class="oq">"${p.pede}"</div>
            <div class="dica"></div>
          </div>`).join('')
      : `<div class="papel vazio"><div class="oq">Nada pendurado.<br><span class="dica">O quadro está vazio.</span></div></div>`;
    el.classList.add('on');
    if (feitos.length) setTimeout(() => hint(pedidosAtivos().length ? '' : ''), 10);
  }

  function fecharQuadro() {
    const el = $('quadro');
    if (el) el.classList.remove('on');
  }

  // cumprir um pedido pescando, do jeito que o bicho pediu
  function checarPedidos(sp) {
    const diaHoje = Math.floor(Mar.dayTotal || 0);
    if (G._contaDia !== diaHoje) { G._contaDia = diaHoje; save.hojeCount = 0; }
    save.hojeCount = (save.hojeCount || 0) + 1;
    const feitos = save.feitos || (save.feitos = []);
    const ativos = pedidosAtivos();
    ativos.forEach(p => {
      let ok = false;
      if (p.quer === 'brilhante') ok = sp.state === 'brilhante';
      else if (p.quer === 'antigo') ok = sp.state === 'antigo';
      else if (p.quer === 'enorme') ok = sp.state === 'enorme';
      else if (p.quer === 'fundo') ok = sp.depth && sp.depth[0] >= 0.55;
      else if (p.quer === 'tres') ok = (save.hojeCount || 0) >= 3;
      if (!ok) return;
      feitos.push(p.id);
      save.upgrades = save.upgrades || {};
      save.upgrades[p.premio] = true;
      writeSave(save);
      if (Mar.setBoatUpgrades) Mar.setBoatUpgrades(save.upgrades);
      setTimeout(() => {
        const c = $('catch');
        c.querySelector('b').innerHTML = watery(`${p.bicho} pegou o pedido e foi embora.`);
        c.querySelector('span').textContent = p.texto;
        c.classList.add('on', 'talk');
        clearTimeout(talkTimer);
        talkTimer = setTimeout(() => c.classList.remove('on', 'talk'), 6000);
        Som.critter(p.bicho);
      }, 1600);
    });
  }

  // a capivara escreve uma palavra por noite na areia, na língua da água
  const PALAVRAS_AREIA = [
    { saida: 'a-a-água', legenda: 'água' },
    { saida: 'ma-a-ar', legenda: 'mar' },
    { saida: 'o-o-obra', legenda: 'obra' },
    { saida: 'es-e-espera', legenda: 'espera' },
    { saida: 'fô-fô-folego', legenda: 'fôlego' },
    { saida: 'lu-u-a', legenda: 'lua' },
  ];
  function escreverNaAreia() {
    const dia = Math.floor(Mar.dayTotal || 0);
    if (G._areiaDia === dia) return;
    const h = Mar.hourName();
    if (h !== 'madrugada' && h !== 'noite') return;
    G._areiaDia = dia;
    const w = PALAVRAS_AREIA[dia % PALAVRAS_AREIA.length];
    save.areia = { saida: w.saida, legenda: w.legenda, dia };
    writeSave(save);
    if (Mar.setSandWord) Mar.setSandWord(w.saida);
  }

  /* ---------------- as quatro varas ---------------- */
  const RODS = [
    { id: 'bambu',   name: 'vara de bambu',       need: 0,  reach: 0.62, splash: 0.35 },
    { id: 'nailon',  name: 'vara com linha de náilon', need: 5, reach: 0.78, splash: 0.45 },
    { id: 'castor',  name: 'vara do castor',      need: 12, reach: 0.90, splash: 0.55 },
    { id: 'osso',    name: 'vara de osso da tartaruga', need: 20, reach: 1.0, splash: 0.62 },
  ];
  function currentRod() {
    let rod = RODS[0];
    RODS.forEach(r => { if (save.caught.length >= r.need) rod = r; });
    return rod;
  }

  /* ---------------- os bichos das ilhas ---------------- */
  const CRITTERS = [
    { kind: 'castor',    ilha: 1, hours: ['manhã','meio-dia'],  asleep: ['noite','madrugada'] },
    { kind: 'garca',     ilha: 3, hours: ['tarde','pôr do sol'], asleep: ['madrugada'] },
    { kind: 'sapo',      ilha: 5, hours: ['noite','madrugada'], asleep: ['manhã','meio-dia'] },
    { kind: 'tartaruga', ilha: 7, hours: ['primeira luz','crepúsculo'], asleep: [] },
  ];

  // o bicho muda de ilha a cada dia do jogo: acompanhe pelo caderno
  function critterX(c) {
    const ilhas = (Mar.islands || []).filter(i => !i.tidal);
    const d = Math.floor(Mar.dayTotal || 0);
    const pick = ilhas.length ? ilhas[(c.ilha + d) % ilhas.length] : null;
    return pick ? pick.x : 0.2 + c.ilha * 0.1;
  }

  function syncLamp() {
    const temLampiao = save.total >= 3;
    Mar.setLamp(temLampiao);
    return temLampiao;
  }

  function syncCritters() {
    const hour = Mar.hourName();
    const list = CRITTERS.map((c, i) => ({
      kind: c.kind,
      x: critterX(c),
      awake: c.hours.includes(hour),
      scale: 1,
      ph: i * 1.7,
      ilha: c.ilha,
    }));
    Mar.setCritters(list);
    // cada bicho que acabou de acordar se anuncia, uma vez
    if (G._hour) {
      list.forEach(c => {
        if (c.awake && !(G._awake || {})[c.kind]) {
          Som.critter(c.kind);
          if (c.kind === 'tartaruga') setTimeout(turtleTip, 1600);
        }
      });
    }
    G._awake = {};
    list.forEach(c => { G._awake[c.kind] = c.awake; });
  }

  /* ---------------- início ---------------- */
  Mar.init({ startDay: save.day });
  Mar.setCabin(0.13);
  if (save.areia && Mar.setSandWord) Mar.setSandWord(save.areia.saida);
  if (save.upgrades && Mar.setBoatUpgrades) Mar.setBoatUpgrades(save.upgrades);
  syncCritters();
  syncLamp();
  Mar.onClock = (day) => {
    save.day = day;
    updateHUD();
    if (window.Som) {
      Som.setWind(clamp(Math.sin((day - 0.25) * Math.PI * 2) * 0.5 + 0.5, 0, 1));
      // cada hora tem seu mar: madrugada quieta, meio-dia cheio, sol baixo e calmo
      const h24 = ((day % 1) + 1) % 1 * 24;
      const calmo = (h24 < 4.5 || (h24 > 17.5 && h24 < 19.5)) ? 0.35 : (h24 > 10 && h24 < 15) ? 1.0 : 0.65;
      Som.setSea(calmo);
    }
    const h = Mar.hourName();
    if (h !== G._hour) {
      G._hour = h;
      syncCritters();
      escreverNaAreia();
    }
    // segredo: o relógio fica dourado nas horas em que o peixe antigo aparece
    const rara = (h === 'noite' || h === 'madrugada');
    const clockEl = $('clock');
    if (clockEl) clockEl.classList.toggle('hot', rara);
  };

  // ficou fora muito tempo? o mar andou sem você
  if (save.voltaDeLonge) {
    save.voltaDeLonge = false;
    const dias = save.diasFora || 1;
    setTimeout(() => say(dias > 1 ? `Você ficou ${dias} dias fora. O mar andou.` : 'Você ficou um dia fora. O mar andou.', 5200), 6500);
  }

  // abertura: água escura com uma estrela, e o barco surge
  Mar.beginOpening();
  setTimeout(showFirstHint, 1400);

  // começa direto no mar, de madrugada, sem tela de título
  setTimeout(() => {
    if (save.seenTutorial) {
      begin();
    } else {
      // primeira vez: só o pergaminho, sobre o mar escuro
      document.body.classList.add('played');
      $('intro').classList.remove('on');
      $('tutorial').classList.add('on');
      save.seenTutorial = true;
      writeSave(save);
    }
  }, 900);

  if (save.caught.length) {
    $('btn-resume').classList.remove('hidden');
    $('btn-resume').textContent = `Continuar (${save.total} peixes no caderno)`;
  }

  // o jogo não pede nada: nenhum convite, nenhuma notificação
  // salva de vez em quando
  setInterval(() => { save.day = Mar.day; writeSave(save); }, 8000);

  // saiu no meio da pescaria? o peixe foge (e nada mais se perde)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (G.phase === 'waiting' || G.phase === 'bite' || G.phase === 'diving' || G.phase === 'reeling')) {
      Mar.setBobber(null);
      Mar.setDive(null);
      G.bobber = null;
      G.depth = 0;
      if (G.phase !== 'idle') enterIdle();
    }
  });

  window.__Mare = { G, save, SPECIES, launch, landFish, enterIdle, Mar, startDive };
  requestAnimationFrame(tick);
})();
