/* =========================================================
   Maré — a cena (isométrica, pintada a guache)
   Um diorama de água e ilhas, visto de cima na diagonal.
   Um dia inteiro em 20 minutos, em 8 momentos suaves.

   Tudo aqui é desenhado com a mesma régua:
     · x → direita, y → baixo, z → para cima (altura)
     · projeção isométrica 2:1 (30°), com o mar em azulejos
   ========================================================= */
(() => {
  const canvas = document.getElementById('mar');
  const ctx = canvas.getContext('2d');
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let VW = 0, VH = 0;

  const W = () => VW;
  const H = () => VH;

  /* ---------- o relógio do mar ---------- */
  const DAY_MS = 20 * 60 * 1000;

  // quatro âncoras atravessadas sem degrau: noite → manhã → tarde → sol
  const ANCHORS = [
    { // noite
      sky: [[9, 16, 34], [20, 34, 56], [44, 66, 92]],
      sea: [[12, 30, 48], [22, 48, 66], [10, 24, 38]],
      seaTop: [[18, 40, 58], [30, 60, 78]],
      ink: [214, 230, 240], glow: [170, 205, 235], glowA: 0.22,
      sun: [225, 235, 250], sunA: 0.26, sunR: 0.030,
      stars: 1, mist: 0.34,
      hill: [[34, 44, 58], [26, 36, 50]], grass: [[30, 58, 62], [22, 46, 52]],
      sand: [[124, 116, 98], [92, 88, 76]],
      warm: 0.0, cool: 0.85,
    },
    { // manhã
      sky: [[74, 124, 162], [156, 192, 204], [226, 220, 196]],
      sea: [[28, 86, 104], [52, 128, 140], [20, 66, 86]],
      seaTop: [[44, 112, 128], [72, 152, 158]],
      ink: [240, 246, 242], glow: [244, 232, 204], glowA: 0.30,
      sun: [255, 244, 222], sunA: 0.30, sunR: 0.032,
      stars: 0, mist: 0.56,
      hill: [[130, 150, 118], [96, 118, 94]], grass: [[112, 158, 104], [78, 124, 86]],
      sand: [[214, 194, 152], [176, 156, 118]],
      warm: 0.25, cool: 0.15,
    },
    { // tarde dourada
      sky: [[92, 142, 172], [196, 178, 152], [244, 206, 152]],
      sea: [[32, 92, 112], [64, 122, 128], [24, 72, 90]],
      seaTop: [[56, 122, 132], [96, 146, 140]],
      ink: [255, 242, 218], glow: [255, 212, 152], glowA: 0.40,
      sun: [255, 224, 172], sunA: 0.38, sunR: 0.036,
      stars: 0, mist: 0.46,
      hill: [[164, 148, 108], [122, 108, 80]], grass: [[142, 152, 92], [104, 116, 70]],
      sand: [[226, 198, 150], [186, 160, 116]],
      warm: 0.75, cool: 0.0,
    },
    { // pôr do sol
      sky: [[48, 48, 86], [156, 92, 104], [244, 150, 104]],
      sea: [[30, 40, 66], [74, 58, 82], [26, 30, 48]],
      seaTop: [[58, 58, 92], [108, 78, 104]],
      ink: [255, 218, 182], glow: [255, 164, 116], glowA: 0.46,
      sun: [255, 178, 128], sunA: 0.50, sunR: 0.038,
      stars: 0.14, mist: 0.38,
      hill: [[120, 82, 92], [84, 56, 70]], grass: [[100, 90, 84], [70, 62, 64]],
      sand: [[176, 148, 122], [132, 112, 98]],
      warm: 1.0, cool: 0.0,
    },
  ];

  function climate() {
    const d = state.day;
    const stops = [0, 0.30, 0.56, 0.76, 1];
    const keys = [0, 1, 2, 3, 0];
    let seg = 0;
    for (let i = 0; i < stops.length - 1; i++) if (d >= stops[i] && d <= stops[i + 1]) { seg = i; break; }
    const k = smooth((d - stops[seg]) / (stops[seg + 1] - stops[seg]));
    const a = ANCHORS[keys[seg]], b = ANCHORS[keys[seg + 1]];
    const L = (x, y) => lerp(x, y, k);
    const M = (x, y) => mix(x, y, k);
    return {
      sky: [M(a.sky[0], b.sky[0]), M(a.sky[1], b.sky[1]), M(a.sky[2], b.sky[2])],
      sea: [M(a.sea[0], b.sea[0]), M(a.sea[1], b.sea[1]), M(a.sea[2], b.sea[2])],
      seaTop: [M(a.seaTop[0], b.seaTop[0]), M(a.seaTop[1], b.seaTop[1])],
      ink: M(a.ink, b.ink),
      glow: M(a.glow, b.glow),
      glowA: L(a.glowA, b.glowA),
      sun: M(a.sun, b.sun),
      sunA: L(a.sunA, b.sunA),
      sunR: L(a.sunR, b.sunR),
      stars: L(a.stars, b.stars),
      mist: L(a.mist, b.mist),
      hill: [M(a.hill[0], b.hill[0]), M(a.hill[1], b.hill[1])],
      grass: [M(a.grass[0], b.grass[0]), M(a.grass[1], b.grass[1])],
      sand: [M(a.sand[0], b.sand[0]), M(a.sand[1], b.sand[1])],
      warm: L(a.warm, b.warm),
      cool: L(a.cool, b.cool),
    };
  }

  function fireClimate(c) {
    const k = state.fireSky || 0;
    if (k <= 0.001) return c;
    const out = Object.assign({}, c);
    const kt = k * 0.55, km = k * 0.85;
    out.sky = [mix(c.sky[0], [72, 40, 74], kt), mix(c.sky[1], [212, 100, 82], km), mix(c.sky[2], [250, 158, 84], k)];
    out.sea = [mix(c.sea[0], [74, 38, 96], k), mix(c.sea[1], [112, 52, 104], km), mix(c.sea[2], [50, 26, 66], k)];
    out.seaTop = [mix(c.seaTop[0], [120, 60, 112], km), mix(c.seaTop[1], [186, 96, 120], k)];
    out.ink = mix(c.ink, [34, 16, 26], k);
    out.glow = mix(c.glow, [255, 182, 116], k);
    out.glowA = lerp(c.glowA, 1.2, k);
    out.sun = mix(c.sun, [255, 152, 84], k);
    out.sunR = lerp(c.sunR, 1.55, k);
    out.stars = lerp(c.stars, 0.05, k);
    out.mist = lerp(c.mist || 0, 0.35, k);
    return out;
  }

  const state = {
    day: 0, daySpeed: 1, t: 0,
    boatX: 0.5, boatTarget: 0.5, boatY: 0.62, boatTargetY: 0.62,
    vx: 0, vy: 0,
    lineDown: 0.35, nibble: 0,
    lights: [], fish: [], stars: [], petals: [], ripples: [],
    last: 0, hiddenAt: 0, ear: 0,
    bobber: null, dive: null, critters: null, beacon: 0, dayTotal: 0, lamp: 0, lampK: 0, shadows: [],
    flock: null, weight: 0, weightK: 0, present: null, opening: 0, whale: null,
    zoom: 1, zoomK: 1, dist: 0, distK: 0,
    islands: [], finalWord: null, fireSky: 0, cabin: null, boatUpgrades: {},
    bubble: null, revealPoint: null, tall: false, fit: 1, introZoom: 0, sandWord: null, dim: 0, dimK: 0,
    wake: [], wave: 0, errors: [], padX: 0, padY: 0,
  };

  const lerp = (a, b, k) => a + (b - a) * k;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const noise = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.13 + 1.7) * 0.28 + Math.sin(x * 4.31 + 4.1) * 0.12;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const rgb = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const smooth = (k) => k * k * (3 - 2 * k);
  const hexA = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const shade = (c, k) => (k >= 0 ? mix(c, [255, 255, 255], k) : mix(c, [8, 14, 22], -k));

  // o sol e a lua correm baixos pelo arco do dia
  function arcAt(offset) {
    const ang = (state.day - 0.25 + offset) * Math.PI * 2;
    return { x: 0.5 + Math.cos(ang) * 0.40, y: 0.66 - Math.sin(ang) * 0.56, up: Math.sin(ang) > -0.02 };
  }
  const sunPos = () => arcAt(0);
  const moonPos = () => arcAt(0.5);
  function lightBody() {
    const s = sunPos(), m = moonPos();
    return s.y < 0.74 ? { p: s, isSun: true } : { p: m, isSun: false };
  }
  function windAt() {
    const day = Math.sin((state.day - 0.25) * Math.PI * 2) * 0.5 + 0.5;
    return 0.55 + day * 0.75;
  }
  function waterMood() {
    const day = Math.sin((state.day - 0.25) * Math.PI * 2) * 0.5 + 0.5;
    return { clarity: 0.35 + day * 0.65, depth: 1 - day * 0.35 };
  }
  function tideAt() {
    return 0.5 + 0.5 * Math.sin((state.day - 0.1) * Math.PI * 4);
  }

  /* =========================================================
     A RÉGUA: o palco isométrico
     O mundo tem x,y no plano (0..1 = um quadrado de mar) e z
     apontando para cima. O plano é centrado e cabe na tela.
     ========================================================= */
  let OX = 0, OY = 0, ISO = 1, TILE = 40, KY = 0.5, MZ_F = 1.15;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth;
    VH = window.innerHeight;
    canvas.width = Math.floor(VW * DPR);
    canvas.height = Math.floor(VH * DPR);
    canvas.style.width = VW + 'px';
    canvas.style.height = VH + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    state.tall = VH > VW * 1.15;
    // deitado: câmera baixa (2:1). em pé: câmera mais alta (quase de cima),
    // para o diorama usar a tela inteira em vez de virar um selo no meio.
    if (state.tall) {
      KY = 0.90; MZ_F = 1.00;
      ISO = VW * 0.96 / 4;
      if (4 * ISO * KY > VH * 0.78) ISO = VH * 0.78 / (4 * KY);
    } else {
      KY = 0.5; MZ_F = 1.15;
      ISO = Math.min(VW * 0.94 / 4, VH * 0.86 / (4 * KY));
    }
    OX = VW / 2;
    OY = VH * (state.tall ? 0.46 : 0.50);
    TILE = Math.max(26, Math.round(ISO * 0.13));
    state.fit = state.tall ? clamp(VW / VH, 0.42, 0.86) : 1;
    buildStars();
    buildTiles();
    if (!state.islands.length) buildIslands();
  }

  // projeta o mundo (mx,my em 0..1; mz em unidades do mundo) na tela
  function P(mx, my, mz = 0) {
    const u = (mx - 0.5) * ISO * 2;
    const v = (my - 0.5) * ISO * 2;
    return { x: OX + u - v, y: OY + (u + v) * KY - mz * ISO * MZ_F };
  }
  // desfaz a projeção: tela → plano (mx,my)
  function invP(sx, sy) {
    const a = sx - OX, b = (sy - OY) / KY;
    const u = (a + b) / 2, v = (b - a) / 2;
    return { x: u / (ISO * 2) + 0.5, y: v / (ISO * 2) + 0.5 };
  }
  // normaliza um vetor 3D para acender as faces
  const LIGHT = { x: -0.45, y: -0.35, z: 0.82 };
  function faceShade(nx, ny, nz, c) {
    const l = Math.max(0, nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z);
    return 0.62 + l * 0.52;
  }
  const lit = (col, k) => shade(col, (k - 1) * 0.9);

  function buildStars() {
    state.stars = [];
    const n = Math.round(clamp((VW * VH) / 14000, 40, 180));
    for (let i = 0; i < n; i++) {
      state.stars.push({
        x: Math.random(), y: Math.pow(Math.random(), 0.85) * 0.62,
        r: rand(0.4, 1.4), p: rand(0, Math.PI * 2), s: rand(0.15, 0.7),
      });
    }
  }
  let TILES = [];
  function buildTiles() {
    TILES = [];
    for (let i = 0; i < 15; i++) {
      TILES.push({ x: rand(0, 1), y: rand(0, 1), s: rand(0.6, 1.5), p: rand(0, 6.28), d: rand(0.3, 1) });
    }
  }

  /* ---------- o arquipélago ---------- */
  // ilhas-diorama: pedestal de terra, grama, pedras, árvores de copa redonda
  function buildIslands() {
    const n = 8;
    state.islands = [];
    const fixed = [
      { x: 0.20, y: 0.28, w: 0.105, h: 0.075, kind: 2, far: 0.25, ph: 0.4, sp: 0.9 },
      { x: 0.42, y: 0.18, w: 0.072, h: 0.050, kind: 1, far: 0.70, ph: 1.9, sp: 1.1 },
      { x: 0.58, y: 0.28, w: 0.060, h: 0.055, kind: 2, far: 0.85, ph: 3.1, sp: 0.8 },
      { x: 0.84, y: 0.20, w: 0.090, h: 0.065, kind: 1, far: 0.40, ph: 4.4, sp: 1.0 },
      { x: 0.18, y: 0.62, w: 0.068, h: 0.044, kind: 0, far: 0.55, ph: 2.3, sp: 0.9 },
      { x: 0.84, y: 0.68, w: 0.086, h: 0.055, kind: 2, far: 0.60, ph: 5.1, sp: 1.1 },
      { x: 0.68, y: 0.86, w: 0.056, h: 0.038, kind: 1, far: 0.75, ph: 1.2, sp: 0.8 },
      { x: 0.34, y: 0.82, w: 0.074, h: 0.050, kind: 2, far: 0.65, ph: 3.6, sp: 1.0 },
    ];
    for (let i = 0; i < n; i++) {
      const f = fixed[i];
      state.islands.push({
        x: f.x + rand(-0.02, 0.02), y: f.y + rand(-0.02, 0.02),
        w: f.w, h: f.h, ph: f.ph, sp: f.sp, kind: f.kind, far: f.far,
        seed: Math.floor(rand(1, 9999)),
      });
    }
    // a ilha que só existe na maré baixa
    state.islands.push({
      x: 0.70, y: 0.46, w: 0.040, h: 0.036, kind: 2, far: 0.9, tidal: true, ph: 1.1, sp: 1, seed: 777,
    });
  }

  function islandTop(i) {
    // as ilhas navegáveis do jogo: as que têm bicho
    return i;
  }
  // posição da ilha do bicho: mesma regra que o jogo usa (critterX)
  function critterOnIsland(kind) {
    const list = state.critters || [];
    const c = list.find(k => k.kind === kind);
    return c || null;
  }

  /* =========================================================
     DESENHO: paleta viva, bordas macias, luz quente
     ========================================================= */

  function drawSky(c) {
    // guache: o céu é uma mancha larga, com duas camadas de cor
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, rgb(c.sky[0]));
    g.addColorStop(0.44, rgb(c.sky[1]));
    g.addColorStop(0.72, rgb(c.sky[2]));
    g.addColorStop(1, rgb(mix(c.sky[2], c.sea[1], 0.45)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);

    // estrelas
    if (c.stars > 0.01) {
      state.stars.forEach(s => {
        const tw = 0.4 + 0.6 * Math.sin(state.t * s.s + s.p);
        ctx.globalAlpha = clamp(tw, 0, 1) * 0.85 * c.stars;
        ctx.fillStyle = rgb(c.ink, 0.95);
        ctx.beginPath();
        ctx.arc(s.x * VW, s.y * VH * 0.6, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    drawSun(c);

    // nuvens de guache: manchas achatadas, quase paradas
    for (let i = 0; i < 4; i++) {
      const nx = ((i * 0.31 + state.t * 0.0018 * (0.6 + i * 0.2)) % 1.3) - 0.15;
      const ny = VH * (0.10 + i * 0.075);
      const nw = VW * (0.20 + (i % 2) * 0.12);
      const nh = VH * (0.022 + (i % 3) * 0.008);
      const cg = ctx.createRadialGradient(nx * VW, ny, 0, nx * VW, ny, nw);
      cg.addColorStop(0, rgb(mix(c.ink, c.sky[2], 0.35), 0.16 * (0.4 + c.mist)));
      cg.addColorStop(1, rgb(c.ink, 0));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(nx * VW, ny, nw, nh, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // faixa de névoa no chão do céu
    const hz = ctx.createLinearGradient(0, VH * 0.40, 0, VH * 0.96);
    hz.addColorStop(0, rgb(c.ink, 0));
    hz.addColorStop(0.55, rgb(mix(c.sky[2], c.ink, 0.35), 0.12 * c.mist));
    hz.addColorStop(1, rgb(c.ink, 0));
    ctx.fillStyle = hz;
    ctx.fillRect(0, VH * 0.40, VW, VH * 0.56);
  }

  function drawSun(c) {
    // sol: disco suave com halo quente; lua: disco frio com crateras
    const sun = sunPos(), moon = moonPos();
    if (sun.y < 0.80) {
      const sx = sun.x * VW, sy = sun.y * VH;
      const r = Math.min(VW, VH) * c.sunR * 2.2;
      const halo = ctx.createRadialGradient(sx, sy, r * 0.3, sx, sy, r * 7);
      halo.addColorStop(0, rgb(c.sun, c.sunA * 0.62));
      halo.addColorStop(0.28, rgb(c.sun, c.sunA * 0.20));
      halo.addColorStop(1, rgb(c.sun, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(sx - r * 7, sy - r * 7, r * 14, r * 14);
      const disc = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r);
      disc.addColorStop(0, rgb(mix(c.sun, [255, 255, 255], 0.18), 1));
      disc.addColorStop(0.84, rgb(c.sun, 0.95));
      disc.addColorStop(1, rgb(c.sun, 0));
      ctx.fillStyle = disc;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    if (moon.y < 0.80 && c.stars > 0.25) {
      const mx = moon.x * VW, my = moon.y * VH;
      const r = Math.min(VW, VH) * 0.030;
      const halo = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 5.5);
      halo.addColorStop(0, `rgba(220,232,246,${0.22 * c.stars})`);
      halo.addColorStop(0.45, `rgba(200,218,240,${0.07 * c.stars})`);
      halo.addColorStop(1, 'rgba(200,218,240,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(mx - r * 5.5, my - r * 5.5, r * 11, r * 11);
      const disc = ctx.createRadialGradient(mx, my, r * 0.1, mx, my, r);
      disc.addColorStop(0, `rgba(246,249,253,${0.96 * c.stars})`);
      disc.addColorStop(0.86, `rgba(234,242,252,${0.88 * c.stars})`);
      disc.addColorStop(1, 'rgba(234,242,252,0)');
      ctx.fillStyle = disc;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(160,180,205,${0.22 * c.stars})`;
      [[-0.34, -0.2, 0.26], [0.22, 0.15, 0.19], [-0.05, 0.4, 0.14]].forEach(([dx, dy, sr]) => {
        ctx.beginPath(); ctx.arc(mx + dx * r, my + dy * r, sr * r, 0, Math.PI * 2); ctx.fill();
      });
    }
  }
  /* =========================================================
     O MUNDO PINTADO A GUACHE (vista isométrica)
     O mar é um diorama em azulejos; as ilhas são pedaços de
     terra com base de barro, grama, pedras e copas redondas.
     Tudo tem topo claro, face esquerda de meia-luz e face
     direita na sombra — como um quadro de ilustração infantil.
     ========================================================= */
  function seaQuad() {
    return [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
  }
  function seaPath() {
    const q = seaQuad();
    ctx.beginPath();
    ctx.moveTo(q[0].x, q[0].y);
    ctx.lineTo(q[1].x, q[1].y);
    ctx.lineTo(q[2].x, q[2].y);
    ctx.lineTo(q[3].x, q[3].y);
    ctx.closePath();
  }

  // a água: manchas largas de guache, ondas curtas na diagonal, luz do sol
  function drawWater(c) {
    const mood = waterMood();
    const q = seaQuad();

    const wg = ctx.createLinearGradient(q[1].x, q[1].y, q[3].x, q[3].y);
    wg.addColorStop(0, rgb(c.seaTop[0]));
    wg.addColorStop(0.30, rgb(c.sea[1]));
    wg.addColorStop(0.72, rgb(c.sea[0]));
    wg.addColorStop(1, rgb(mix(c.sea[2], [0, 0, 0], 0.10 + mood.depth * 0.10)));
    ctx.save();
    seaPath();
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.clip();

    // faixas diagonais (azulejos largos, luz e sombra alternadas)
    const bands = 13;
    for (let i = 0; i < bands; i++) {
      const k = i / (bands - 1);
      const x0 = -0.15 + k * 1.3, x1 = x0 + 0.045;
      const a = P(x0, -0.15), b = P(x0, 1.15), d = P(x1, 1.15), e = P(x1, -0.15);
      ctx.fillStyle = i % 2 ? rgb(c.ink, 0.035) : 'rgba(0,0,0,0.045)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
      ctx.closePath(); ctx.fill();
    }

    // a coluna de luz do sol/lua: uma mancha comprida e trêmula
    drawReflections(c);

    // ondas curtas correndo na diagonal
    TILES.forEach(t => {
      const mx = (t.x + state.wave * 0.010 * windAt() * t.d + 1) % 1;
      const my = (t.y + state.wave * 0.006 * windAt() * t.d + 1) % 1;
      const p = P(mx, my);
      const bob = Math.sin(state.wave * 1.2 + t.p) * 2.2;
      const len = ISO * 0.085 * t.s;
      ctx.globalAlpha = 0.16 + 0.12 * Math.sin(state.wave * 0.8 + t.p);
      ctx.strokeStyle = rgb(c.ink);
      ctx.lineWidth = Math.max(1, ISO * 0.011 * t.s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - len, p.y + bob * 0.3);
      ctx.quadraticCurveTo(p.x, p.y - len * 0.30 + bob, p.x + len, p.y + bob * 0.3);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // noite: pontinhos de luz na água
    const hh = (state.day * 24) % 24;
    if (hh > 20 || hh < 4.2) {
      const k = hh > 20 ? 1 : clamp(1 - hh / 4.2, 0, 1);
      for (let i = 0; i < 24; i++) {
        const mx = (i * 0.137 + 0.05) % 1, my = (i * 0.291 + 0.11) % 1;
        const p = P(mx, my);
        ctx.globalAlpha = 0.10 * k * (0.4 + 0.6 * Math.sin(state.wave * 1.4 + i * 2));
        ctx.fillStyle = '#8fe0d4';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2 + Math.sin(state.wave + i) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // primeira luz: uma névoa rasteira sobre a água
    if (hh > 4.4 && hh < 6.8) {
      const k = clamp(1 - Math.abs(hh - 5.6) / 1.4, 0, 1);
      for (let i = 0; i < 4; i++) {
        const my = 0.2 + i * 0.18;
        const p = P(0.5 + Math.sin(state.wave * 0.25 + i) * 0.06, my);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, ISO * 0.55);
        g.addColorStop(0, rgb(c.ink, 0.10 * k));
        g.addColorStop(1, rgb(c.ink, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, ISO * 0.55, ISO * 0.20, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // a borda do quadrado: espuma fina, como a água encontrando o papel
    ctx.save();
    seaPath();
    ctx.strokeStyle = rgb(c.ink, 0.14);
    ctx.lineWidth = Math.max(6, ISO * 0.075);
    ctx.stroke();
    ctx.strokeStyle = rgb(mix(c.ink, c.sea[1], 0.25), 0.60);
    ctx.lineWidth = Math.max(2, ISO * 0.024);
    ctx.stroke();
    ctx.restore();

    // a sombra sob o diorama: ele flutua sobre o papel
    const sh = ctx.createLinearGradient(q[3].x, q[3].y, q[3].x, q[3].y + VH * 0.06);
    sh.addColorStop(0, 'rgba(4,10,16,0.30)');
    sh.addColorStop(1, 'rgba(4,10,16,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.moveTo(q[3].x, q[3].y);
    ctx.lineTo(q[2].x, q[2].y);
    ctx.lineTo(q[2].x, q[2].y + VH * 0.06);
    ctx.lineTo(q[3].x, q[3].y + VH * 0.06);
    ctx.closePath();
    ctx.fill();
  }

  function drawReflections(c) {
    const body = lightBody();
    const mx = 0.5 + (body.p.x - 0.5) * 0.85;
    const wob = Math.sin(state.wave * 0.5) * 0.03;
    for (let i = 0; i < 22; i++) {
      const k = i / 22;
      const my = 0.10 + k * 0.82;
      const p = P(mx + wob * (0.4 + k), my);
      const spread = ISO * lerp(0.03, 0.16, k);
      const shimmer = 0.5 + 0.5 * Math.sin(state.wave * (0.8 + k) + i * 2.1);
      const base = body.isSun ? c.glowA * 2.2 : (0.24 * c.stars);
      ctx.globalAlpha = clamp((0.08 + shimmer * 0.20) * (1 - k * 0.45) * base, 0, 1);
      ctx.fillStyle = rgb(c.glow);
      ctx.beginPath();
      ctx.ellipse(p.x + Math.sin(state.wave * 0.5 + i) * spread * 0.3, p.y, spread * (0.28 + shimmer * 0.5), spread * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------
     BLOCOS: a base de tudo que cresce no diorama
     topo (luz) · face esquerda (meia-luz) · face direita (sombra)
     --------------------------------------------------------- */
  function topFace(mx, my, w, d, mz) {
    return [
      P(mx - w, my - d, mz), P(mx + w, my - d, mz),
      P(mx + w, my + d, mz), P(mx - w, my + d, mz),
    ];
  }
  function poly(pts, fill, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // bloco com topo + duas faces; devolve os cantos para quem quiser pendurar coisas
  function block(mx, my, w, d, mz, hgt, colTop, colL, colR) {
    const t = topFace(mx, my, w, d, mz);
    const bL = P(mx - w, my + d, mz - hgt);
    const bF = P(mx + w, my + d, mz - hgt);
    const bR = P(mx + w, my - d, mz - hgt);
    poly([t[3], t[2], bF, bL], rgb(colL));
    poly([t[2], t[1], bR, bF], rgb(colR));
    poly(t, rgb(colTop));
    // brilho na quina do topo, onde a luz bate
    ctx.save();
    ctx.strokeStyle = rgb(shade(colTop, 0.22), 0.55);
    ctx.lineWidth = Math.max(1, ISO * 0.008);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t[3].x, t[3].y);
    ctx.lineTo(t[0].x, t[0].y);
    ctx.stroke();
    ctx.restore();
    return { t, bL, bF, bR };
  }

  /* ---------- ilhas-diorama: um prisma de cantos cortados ---------- */
  // octógono no plano (x,y) a uma altura mz: canto reto do bloco vira quatro cortes
  function oct(mx, my, w, d, mz, cut) {
    const k = cut == null ? 0.34 : cut;
    const cw = w * k, cd = d * k;
    return [
      P(mx - w + cw, my - d, mz), P(mx + w - cw, my - d, mz),
      P(mx + w, my - d + cd, mz), P(mx + w, my + d - cd, mz),
      P(mx + w - cw, my + d, mz), P(mx - w + cw, my + d, mz),
      P(mx - w, my + d - cd, mz), P(mx - w, my - d + cd, mz),
    ];
  }
  // desenha o prisma octogonal e devolve o topo
  function islandPrism(mx, my, w, d, mz, hgt, cut, colTop, colL, colR, colR2) {
    const t = oct(mx, my, w, d, mz, cut);
    const b = oct(mx, my, w, d, mz - hgt, cut);
    // face da direita (de trás para a frente): p2-p3 e o corte p3-p4
    poly([t[3], t[2], b[2], b[3]], rgb(colR2 || colR));
    poly([t[4], t[3], b[3], b[4]], rgb(colR));
    // face da frente-esquerda: corte p4-p5 e a frente? só o corte é visível
    poly([t[5], t[4], b[4], b[5]], rgb(colL));
    poly([t[6], t[5], b[5], b[6]], rgb(mix(colL, colR, 0.35)));
    // a frente (p5-p6) quase some; fica o topo
    poly(t, rgb(colTop));
    // brilho na aresta de luz
    ctx.save();
    ctx.strokeStyle = rgb(shade(colTop, 0.26), 0.55);
    ctx.lineWidth = Math.max(1, ISO * 0.009);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t[7].x, t[7].y);
    ctx.lineTo(t[0].x, t[0].y);
    ctx.lineTo(t[1].x, t[1].y);
    ctx.stroke();
    ctx.restore();
    return t;
  }

  function drawIsland(c, is) {
    const tide = tideAt();
    const seedN = is.seed || 1;
    let lift = 0;
    if (is.tidal) {
      const show = clamp((0.42 - tide) / 0.24, 0, 1);
      if (show <= 0.01) return;
      lift = (show - 1) * is.h * 1.6;
    }
    const mx = is.x, my = is.y;
    const w = is.w, d = is.w * 0.82;
    const baseMZ = 0.020 + lift;
    const hgt = is.h * (1.28 + (seedN % 7) * 0.018);

    // sombra na água (uma mancha oval que treme)
    const sp = P(mx, my + d * 1.05, 0.004);
    const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, ISO * w * 2.0);
    sg.addColorStop(0, 'rgba(4,12,18,0.36)');
    sg.addColorStop(1, 'rgba(4,12,18,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, ISO * w * 2.0, ISO * w * 0.85, 0, 0, Math.PI * 2); ctx.fill();

    // água rasa em volta: um halo mais claro, de guache
    const shp = oct(mx, my, w * 1.42, d * 1.42, 0.012, 0.36);
    poly(shp, rgb(mix(c.sea[1], c.ink, 0.32)), 0.20);
    poly(oct(mx, my, w * 1.20, d * 1.20, 0.013, 0.36), rgb(mix(c.sea[1], c.ink, 0.40)), 0.26);

    // o barro: pedra escura em baixo, terra quente em cima
    const soilTop = mix(c.hill[0], c.sand[0], 0.42);
    const soilL = mix(c.hill[0], c.hill[1], 0.62);
    const soilR = mix(c.hill[1], [26, 22, 30], 0.30);
    islandPrism(mx, my, w, d, baseMZ, hgt, 0.36, soilTop, soilL, soilR, mix(soilR, [10, 8, 14], 0.22));

    // listras de barro (camadas suaves), só na face da luz
    ctx.save();
    for (let i = 1; i <= 2; i++) {
      const mz = baseMZ - hgt * (i / 3);
      const t0 = oct(mx, my, w * 0.995, d * 0.995, mz, 0.36);
      ctx.strokeStyle = rgb(mix(c.hill[1], [18, 14, 18], 0.5), 0.26);
      ctx.lineWidth = Math.max(1, ISO * 0.008);
      ctx.beginPath();
      ctx.moveTo(t0[6].x, t0[6].y); ctx.lineTo(t0[5].x, t0[5].y); ctx.lineTo(t0[4].x, t0[4].y);
      ctx.stroke();
    }
    ctx.restore();

    // o tapete de grama, um tico mais estreito e mais alto
    const gw = w * 0.92, gd = d * 0.92;
    islandPrism(mx, my, gw, gd, baseMZ + 0.008, hgt * 0.20, 0.36,
      c.grass[0], mix(c.grass[0], c.grass[1], 0.55), c.grass[1], mix(c.grass[1], [14, 26, 24], 0.30));

    // tufos de capim e pedrinhas soltas na grama
    for (let i = 0; i < 4; i++) {
      const a = (i * 2.1 + seedN) % 6.28;
      const tx = mx + Math.cos(a) * gw * 0.52, ty = my + Math.sin(a) * gd * 0.52;
      const q = P(tx, ty, baseMZ + 0.010);
      ctx.fillStyle = rgb(mix(c.grass[0], c.ink, 0.16), 0.8);
      ctx.beginPath(); ctx.ellipse(q.x, q.y, ISO * 0.018, ISO * 0.008, 0, 0, Math.PI * 2); ctx.fill();
    }

    // espuma em volta da base
    ctx.save();
    ctx.globalAlpha = 0.60;
    ctx.strokeStyle = rgb(c.ink);
    ctx.lineWidth = Math.max(1.6, ISO * 0.020);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sp2 = oct(mx, my, w * 1.10, d * 1.10, baseMZ - 0.008, 0.36);
    ctx.beginPath();
    ctx.moveTo(sp2[0].x, sp2[0].y);
    for (let i = 1; i <= 5; i++) ctx.lineTo(sp2[i].x, sp2[i].y);
    ctx.stroke();
    ctx.restore();

    // o que cresce em cima
    const topMZ = baseMZ + 0.010;
    const kind = is.kind;
    if (kind === 0) {
      drawRock(c, mx - w * 0.16, my - d * 0.06, topMZ, w * 0.42, w * 0.34, seedN);
      drawRock(c, mx + w * 0.34, my + d * 0.26, topMZ, w * 0.22, w * 0.18, seedN + 5);
    } else if (kind === 1) {
      drawTree(c, mx - w * 0.22, my - d * 0.10, topMZ, w * 0.72, seedN);
      drawRock(c, mx + w * 0.38, my + d * 0.24, topMZ, w * 0.26, w * 0.22, seedN + 3);
    } else {
      drawTree(c, mx - w * 0.26, my - d * 0.12, topMZ, w * 0.70, seedN);
      drawTree(c, mx + w * 0.30, my + d * 0.14, topMZ, w * 0.52, seedN + 11);
    }
  }

  function drawRock(c, mx, my, mz, rw, rh, seed) {
    const p = P(mx, my, mz);
    const r = ISO * rw;
    const stone = mix(c.hill[1], [140, 138, 132], 0.50);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = rgb(c.hill[1]);
    ctx.beginPath(); ctx.ellipse(r * 0.25, r * 0.16, r * 1.05, r * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    const pts = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const rr = r * (0.80 + 0.20 * Math.sin(seed + i * 1.9));
      pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.74 - ISO * rh * 0.30 });
    }
    poly(pts, rgb(mix(stone, c.ink, 0.10)));
    // sombra na metade direita
    const shPts = pts.map(pt => ({ x: pt.x * 0.55 + r * 0.35, y: pt.y + r * 0.06 }));
    poly(shPts, rgb(mix(stone, [24, 30, 40], 0.34)), 0.7);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = rgb(shade(stone, 0.40));
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.52 - ISO * rh * 0.14, r * 0.42, r * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawTree(c, mx, my, mz, rw, seed) {
    const p = P(mx, my, mz);
    const r = ISO * rw;
    const trunk = mix([120, 86, 58], c.hill[1], 0.20);
    const leaf = c.grass[0];
    const leafD = c.grass[1];
    ctx.save();
    ctx.translate(p.x, p.y);
    // sombra no chão
    ctx.globalAlpha = 0.30;
    ctx.fillStyle = rgb(c.hill[1]);
    ctx.beginPath(); ctx.ellipse(r * 0.55, r * 0.14, r * 0.95, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // tronco
    ctx.fillStyle = rgb(trunk);
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, 0);
    ctx.quadraticCurveTo(-r * 0.10, -r * 0.7, -r * 0.12, -r * 1.2);
    ctx.lineTo(r * 0.12, -r * 1.2);
    ctx.quadraticCurveTo(r * 0.10, -r * 0.7, r * 0.14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgb(shade(trunk, -0.26));
    ctx.beginPath();
    ctx.moveTo(r * 0.02, 0);
    ctx.lineTo(r * 0.03, -r * 1.2);
    ctx.lineTo(r * 0.12, -r * 1.2);
    ctx.quadraticCurveTo(r * 0.10, -r * 0.7, r * 0.14, 0);
    ctx.closePath();
    ctx.fill();
    // copa: três bolas de guache
    const sway = Math.sin(state.wave * 0.8 + seed) * r * 0.03;
    const blobs = [
      { x: -r * 0.42, y: -r * 1.52, rx: r * 0.64, ry: r * 0.60, col: leafD },
      { x: r * 0.44, y: -r * 1.58, rx: r * 0.60, ry: r * 0.56, col: leafD },
      { x: sway, y: -r * 2.02, rx: r * 0.80, ry: r * 0.74, col: leaf },
      { x: -r * 0.26 + sway, y: -r * 2.20, rx: r * 0.46, ry: r * 0.40, col: shade(leaf, 0.26) },
    ];
    blobs.forEach(b => {
      ctx.fillStyle = rgb(b.col);
      ctx.beginPath(); ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  /* ---------- a cabana do cais ---------- */
  function drawCabin(c) {
    const cb = state.cabin;
    if (!cb) return;
    const mx = cb.x, my = 0.30;
    const mz = 0.020;
    const wz = 0.040;

    // sombra e espuma do cais
    const sp = P(mx + 0.01, my + 0.10, 0.004);
    const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, ISO * 0.16);
    sg.addColorStop(0, 'rgba(4,12,18,0.30)');
    sg.addColorStop(1, 'rgba(4,12,18,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, ISO * 0.16, ISO * 0.07, 0, 0, Math.PI * 2); ctx.fill();

    // o cais: um tabuleiro curto de madeira, saindo da frente da cabana para o mar
    block(mx - 0.010, my + 0.086, 0.050, 0.020, mz - 0.002, 0.009,
      mix([214, 172, 114], c.ink, 0.08), mix([160, 124, 80], c.ink, 0.02), mix([112, 86, 56], c.ink, 0.0));
    // tábuas do cais
    ctx.save();
    for (let i = 1; i < 4; i++) {
      const a0 = P(mx - 0.010 - 0.050 + i * 0.025, my + 0.086 - 0.020, mz - 0.002);
      const b0 = P(mx - 0.010 - 0.050 + i * 0.025, my + 0.086 + 0.020, mz - 0.002);
      ctx.strokeStyle = rgb(mix([120, 92, 60], c.ink, 0.02), 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(b0.x, b0.y); ctx.stroke();
    }
    ctx.restore();
    // dois postes na ponta do cais
    [[-0.050, 0.078], [-0.050, 0.094]].forEach(([px, py]) => {
      const t0 = P(mx + px, my + py, mz + 0.012);
      const b0 = P(mx + px, my + py, mz - 0.016);
      ctx.strokeStyle = rgb(mix([146, 112, 74], c.ink, 0.04));
      ctx.lineWidth = Math.max(2, ISO * 0.014);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(b0.x, b0.y); ctx.stroke();
      ctx.fillStyle = rgb(mix([226, 190, 132], c.ink, 0.10));
      ctx.beginPath(); ctx.arc(t0.x, t0.y, Math.max(2, ISO * 0.011), 0, Math.PI * 2); ctx.fill();
    });

    // a casa: paredes de madeira quente
    const wall = mix([206, 158, 100], c.ink, 0.08);
    block(mx, my, wz, wz * 0.82, mz + 0.006, 0.034, mix([224, 178, 116], c.ink, 0.08), mix(wall, [255, 240, 210], 0.18), mix([138, 98, 62], c.ink, 0.0));

    // o telhado: duas águas (a da luz em barro claro, a da sombra em barro fundo)
    const rH = 0.040;
    const ridgeA = P(mx, my - wz * 0.82, mz + 0.006 + rH);
    const ridgeB = P(mx, my + wz * 0.82, mz + 0.006 + rH);
    const eL0 = P(mx - wz * 1.18, my - wz * 0.96, mz + 0.002);
    const eL1 = P(mx - wz * 1.18, my + wz * 0.96, mz + 0.002);
    const eR0 = P(mx + wz * 1.18, my - wz * 0.96, mz + 0.002);
    const eR1 = P(mx + wz * 1.18, my + wz * 0.96, mz + 0.002);
    poly([eL0, ridgeA, ridgeB, eL1], rgb(mix([204, 124, 88], c.ink, 0.06)));
    poly([ridgeA, eR0, eR1, ridgeB], rgb(mix([128, 78, 62], c.ink, 0.02)));
    // cumeeira iluminada
    ctx.save();
    ctx.strokeStyle = rgb(c.ink, 0.36);
    ctx.lineWidth = Math.max(1, ISO * 0.010);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ridgeA.x, ridgeA.y); ctx.lineTo(ridgeB.x, ridgeB.y); ctx.stroke();
    ctx.restore();

    // a porta aberta, com luz quente dentro, na face da esquerda
    const dP = P(mx - wz * 0.36, my + wz * 0.82, mz + 0.006);
    const dw = ISO * 0.012, dh = ISO * 0.022;
    ctx.fillStyle = 'rgba(10,14,18,0.88)';
    ctx.fillRect(dP.x - dw * 0.5, dP.y - dh, dw, dh);
    const grad = ctx.createLinearGradient(dP.x, dP.y - dh, dP.x, dP.y);
    grad.addColorStop(0, 'rgba(255,196,116,0.86)');
    grad.addColorStop(1, 'rgba(255,160,84,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(dP.x - dw * 0.5, dP.y - dh, dw, dh);

    // janela acesa na face da direita
    const jP = P(mx + wz * 0.30, my + wz * 0.82, mz + 0.006 + 0.013);
    ctx.fillStyle = 'rgba(255,214,146,0.94)';
    ctx.fillRect(jP.x - dw * 0.55, jP.y - dh * 0.55, dw * 1.1, dh * 0.5);
    ctx.strokeStyle = rgb(c.ink, 0.50);
    ctx.lineWidth = 1;
    ctx.strokeRect(jP.x - dw * 0.55, jP.y - dh * 0.55, dw * 1.1, dh * 0.5);

    // lampião pendurado, com halo quente
    const lP = P(mx - wz * 1.12, my + wz * 0.98, mz + 0.024);
    const halo = ctx.createRadialGradient(lP.x, lP.y, 0, lP.x, lP.y, ISO * 0.14);
    halo.addColorStop(0, 'rgba(255,198,120,0.46)');
    halo.addColorStop(1, 'rgba(255,198,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lP.x, lP.y, ISO * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,158,0.96)';
    ctx.beginPath(); ctx.arc(lP.x, lP.y, ISO * 0.009, 0, Math.PI * 2); ctx.fill();

    // a palavra que a capivara escreveu na areia
    if (state.sandWord) {
      const s = P(mx + wz * 1.5, my + wz * 1.55, 0.006);
      ctx.save();
      ctx.globalAlpha = 0.80;
      ctx.fillStyle = rgb(mix(c.sand[0], [255, 250, 236], 0.35));
      ctx.font = `italic ${Math.max(10, ISO * 0.060)}px "Georgia", serif`;
      ctx.textAlign = 'left';
      ctx.fillText(state.sandWord, s.x, s.y);
      ctx.restore();
    }
  }

  /* ---------- os bichos das ilhas, em 3/4 de cima ---------- */
  function drawCritters(c) {
    const list = state.critters;
    if (!list || !list.length) return;
    list.forEach(cr => {
      const targetX = cr.x != null ? cr.x : 0.5;
      const isl = state.islands
        .filter(i => !i.tidal)
        .reduce((best, i) => (Math.abs(i.x - targetX) < Math.abs(best.x - targetX) ? i : best), state.islands[0]);
      if (!isl) return;
      const mx = isl.x, my = isl.y;
      const mz = 0.034 + isl.h * 0.06;
      const p = P(mx, my, mz);
      const u = ISO * 0.0098 * (cr.scale || 1) * (0.60 + isl.w * 4);
      const t = state.t + (cr.ph || 0);
      const tone = mix(mix(c.hill[1], c.ink, 0.10), [64, 58, 52], 0.42);
      const rim = mix(tone, c.ink, 0.60);
      const belly = mix(tone, c.sand[0], 0.42);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = clamp(cr.alpha == null ? 1 : cr.alpha, 0, 1);

      // sombra no chão da ilha
      ctx.fillStyle = rgb(c.hill[1], 0.34);
      ctx.beginPath(); ctx.ellipse(u * 1.4, u * 2.0, u * 9.0, u * 3.6, 0, 0, Math.PI * 2); ctx.fill();

      if (!cr.awake) {
        // dormindo: um vulto baixinho, respirando
        const br = Math.sin(t * 0.8) * 0.35 + 0.65;
        ctx.fillStyle = rgb(tone, 0.90);
        ctx.beginPath(); ctx.ellipse(u * 1, -u * 1.8, u * 7.6, u * (3.6 + br * 1.2), 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(belly, 0.55);
        ctx.beginPath(); ctx.ellipse(u * 2.4, u * 0.4, u * 4.8, u * 1.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.70);
        ctx.beginPath(); ctx.arc(u * 6.8, -u * 3.2, u * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      if (cr.kind === 'castor') {
        // castor: corpo de pão, rabo largo na frente, dentes aparecendo
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(0, -u * 5.2, u * 7.0, u * 6.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(belly);
        ctx.beginPath(); ctx.ellipse(u * 1.6, -u * 3.4, u * 4.6, u * 3.8, 0, 0, Math.PI * 2); ctx.fill();
        // cabeça
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.arc(u * 4.4, -u * 10.8, u * 4.2, 0, Math.PI * 2); ctx.fill();
        // orelhas
        ctx.beginPath(); ctx.arc(u * 2.0, -u * 14.4, u * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 6.8, -u * 14.2, u * 1.5, 0, Math.PI * 2); ctx.fill();
        // focinho e dentes
        ctx.fillStyle = rgb(belly);
        ctx.beginPath(); ctx.ellipse(u * 7.8, -u * 9.6, u * 2.4, u * 1.8, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(248,242,228,0.96)';
        ctx.fillRect(u * 8.2, -u * 8.4, u * 1.0, u * 2.0);
        // rabo: uma reme, batendo
        const wag = Math.sin(t * 1.8) * u * 0.8;
        ctx.fillStyle = rgb(shade(tone, -0.2));
        ctx.beginPath(); ctx.ellipse(-u * 7.0, -u * 0.8 + wag * 0.3, u * 4.4, u * 1.8, 0.35, 0, Math.PI * 2); ctx.fill();
        // olho
        ctx.fillStyle = rgb(rim);
        ctx.beginPath(); ctx.arc(u * 5.6, -u * 11.4, u * 0.9, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'garca') {
        // garça: pernas finas, corpo enxuto, pescoço em S
        ctx.strokeStyle = rgb(tone); ctx.lineWidth = u * 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-u * 0.8, 0); ctx.lineTo(-u * 1.2, -u * 9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(u * 1.6, 0); ctx.lineTo(u * 1.0, -u * 9); ctx.stroke();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(0, -u * 12.0, u * 6.4, u * 4.6, -0.12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(belly, 0.75);
        ctx.beginPath(); ctx.ellipse(u * 1.4, -u * 10.6, u * 3.8, u * 2.4, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgb(tone); ctx.lineWidth = u * 2.1;
        ctx.beginPath();
        ctx.moveTo(u * 2.6, -u * 14.6);
        ctx.quadraticCurveTo(u * 8.8, -u * 19.0, u * 5.8, -u * 24.4);
        ctx.stroke();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.arc(u * 6.4, -u * 25.6, u * 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(u * 8.2, -u * 25.8);
        ctx.lineTo(u * 14.6, -u * 24.6);
        ctx.lineTo(u * 8.0, -u * 23.8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgb(rim);
        ctx.beginPath(); ctx.arc(u * 7.0, -u * 26.2, u * 0.7, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'sapo') {
        // sapo: agachado, redondo, olhos para cima
        const puff = 1 + Math.sin(t * 2.6) * 0.05;
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(0, -u * 4.2, u * 7.0 * puff, u * 4.4 * puff, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(belly, 0.72);
        ctx.beginPath(); ctx.ellipse(u * 0.4, -u * 2.6, u * 4.8, u * 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(u * 4.8, -u * 7.6, u * 3.2, u * 2.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 3.8, -u * 10.6, u * 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 7.2, -u * 10.2, u * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.95);
        ctx.beginPath(); ctx.arc(u * 4.0, -u * 10.8, u * 0.85, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 7.4, -u * 10.4, u * 0.80, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(-u * 4.8, -u * 0.8, u * 2.8, u * 1.3, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(u * 4.6, -u * 0.8, u * 2.8, u * 1.3, 0.2, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'tartaruga') {
        // tartaruga: casco em cúpula, pescoço devagar
        ctx.fillStyle = rgb(shade(tone, -0.15));
        ctx.beginPath(); ctx.ellipse(0, -u * 2.4, u * 8.4, u * 4.6, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(mix(tone, c.hill[0], 0.25));
        ctx.beginPath(); ctx.ellipse(-u * 0.6, -u * 5.0, u * 5.4, u * 2.0, -0.06, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(belly, 0.6);
        ctx.beginPath(); ctx.ellipse(0, -u * 2.2, u * 8.6, u * 1.2, 0, 0, Math.PI * 2); ctx.fill();
        const nod = Math.sin(t * 0.8) * u * 0.7;
        ctx.strokeStyle = rgb(tone); ctx.lineWidth = u * 2.1; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(u * 6.8, -u * 3.8);
        ctx.quadraticCurveTo(u * 11.2, -u * 5.6 + nod, u * 12.8, -u * 9.0 + nod);
        ctx.stroke();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.arc(u * 13.2, -u * 9.6 + nod, u * 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.9);
        ctx.beginPath(); ctx.arc(u * 13.7, -u * 9.9 + nod, u * 0.75, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgb(shade(tone, -0.32), 0.6); ctx.lineWidth = u * 0.5;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * u * 2.7, -u * 6.6);
          ctx.quadraticCurveTo(i * u * 2.8 + 0.8, -u * 4.8, i * u * 2.5, -u * 2.9);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  /* ---------- o farol ---------- */
  function drawLighthouse(c) {
    const mx = 0.19, my = 0.245;
    const base = P(mx, my, 0.022);
    const towerH = ISO * 0.26;
    const tw = ISO * 0.042;
    const stone = mix([224, 210, 186], c.ink, 0.10);
    const stoneR = mix([150, 140, 126], c.ink, 0.06);

    ctx.save();
    // sombra comprida na água/areia
    ctx.fillStyle = 'rgba(6,14,20,0.26)';
    ctx.beginPath(); ctx.ellipse(base.x + tw * 0.9, base.y + 6, tw * 2.6, tw * 0.9, 0, 0, Math.PI * 2); ctx.fill();

    // pedestal
    block(mx, my, 0.028, 0.028, 0.026, 0.016, mix(stone, c.ink, 0.08), stone, stoneR);
    // torre: um cone de pedra com faixas vermelhas de guache
    const topY = base.y - towerH;
    ctx.fillStyle = rgb(stone);
    ctx.beginPath();
    ctx.moveTo(base.x - tw, base.y);
    ctx.lineTo(base.x - tw * 0.54, topY);
    ctx.lineTo(base.x, topY);
    ctx.lineTo(base.x, base.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgb(stoneR);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x, topY);
    ctx.lineTo(base.x + tw * 0.54, topY);
    ctx.lineTo(base.x + tw, base.y);
    ctx.closePath(); ctx.fill();
    // faixas vermelhas
    const red = mix([214, 100, 84], c.ink, 0.06);
    for (let i = 0; i < 2; i++) {
      const k0 = 0.22 + i * 0.34, k1 = k0 + 0.15;
      const y0 = lerp(base.y, topY, k0), y1 = lerp(base.y, topY, k1);
      const w0 = lerp(tw, tw * 0.54, k0), w1 = lerp(tw, tw * 0.54, k1);
      ctx.fillStyle = rgb(red);
      ctx.beginPath();
      ctx.moveTo(base.x - w0, y0); ctx.lineTo(base.x - w1, y1);
      ctx.lineTo(base.x, y1); ctx.lineTo(base.x, y0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgb(shade(red, -0.32));
      ctx.beginPath();
      ctx.moveTo(base.x, y0); ctx.lineTo(base.x, y1);
      ctx.lineTo(base.x + w1, y1); ctx.lineTo(base.x + w0, y0);
      ctx.closePath(); ctx.fill();
    }
    // a lanterna no topo
    const capY = topY - ISO * 0.040;
    ctx.fillStyle = rgb(stone);
    ctx.fillRect(base.x - tw * 0.62, topY - ISO * 0.040, tw * 1.24, ISO * 0.040);
    ctx.fillStyle = (state.beacon > 0.02 || c.stars > 0.5) ? 'rgba(255,224,150,0.96)' : 'rgba(52,66,80,0.9)';
    ctx.fillRect(base.x - tw * 0.36, topY - ISO * 0.032, tw * 0.72, ISO * 0.026);
    // teto de chapéu
    ctx.fillStyle = rgb(mix([140, 80, 66], c.ink, 0.04));
    ctx.beginPath();
    ctx.moveTo(base.x - tw * 0.80, topY - ISO * 0.038);
    ctx.lineTo(base.x, topY - ISO * 0.074);
    ctx.lineTo(base.x + tw * 0.80, topY - ISO * 0.038);
    ctx.closePath(); ctx.fill();
    // luz do farol
    if (c.stars > 0.35 || state.beacon > 0.02) {
      const k = Math.max(c.stars * 0.7, state.beacon);
      const lampY = topY - ISO * 0.018;
      const halo = ctx.createRadialGradient(base.x, lampY, 0, base.x, lampY, ISO * 0.24);
      halo.addColorStop(0, `rgba(255,220,150,${0.50 * k})`);
      halo.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(base.x, lampY, ISO * 0.24, 0, Math.PI * 2); ctx.fill();
      // o leque de luz varrendo o mar
      const sweep = (state.wave * 0.35) % (Math.PI * 2);
      const a0 = sweep - 0.30, a1 = sweep + 0.30;
      const len = ISO * 0.95;
      const beam = ctx.createLinearGradient(base.x, lampY, base.x + Math.cos(sweep) * len, lampY + len * 0.55);
      beam.addColorStop(0, `rgba(255,232,176,${0.22 * k})`);
      beam.addColorStop(1, 'rgba(255,232,176,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(base.x, lampY);
      ctx.lineTo(base.x + Math.cos(a0) * len, lampY + Math.abs(Math.sin(a0)) * len * 0.5 + len * 0.24);
      ctx.lineTo(base.x + Math.cos(a1) * len, lampY + Math.abs(Math.sin(a1)) * len * 0.5 + len * 0.24);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* =========================================================
     O BARCO E A CAPIVARA (isométrico, arredondado)
     ========================================================= */
  function boatPos() {
    return P(state.boatX, state.boatY, 0);
  }

  function drawBoat(c) {
    const w = W(), h = H();
    const scale = clamp(Math.min(w, h) / 620, 0.66, 1.60) * (state.tall ? 0.86 : 1);
    const bp = boatPos();
    const swell = Math.sin(state.t * 0.55) * 2.2 + Math.sin(state.t * 1.17 + 1.3) * 1.0;
    const by = bp.y + swell * 1.8 - state.nibble * 1.6 + state.weightK * 2.4;
    const bx = bp.x;
    const tug = state.weightK;
    const rock = Math.sin(state.t * 0.55 + 1.1) * 0.030 + Math.sin(state.t * 1.31) * 0.010 + tug * 0.075;

    // sombra do barco na água
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = 'rgba(4,12,18,1)';
    ctx.beginPath();
    ctx.ellipse(bx + 6 * scale, by + 16 * scale, 74 * scale, 24 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // espuma na proa
    const moving = Math.abs(state.boatTarget - state.boatX) > 0.004;
    if (moving) {
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const a = 0.22 * (0.4 + 0.6 * Math.sin(state.t * 3 + i));
        ctx.globalAlpha = a;
        ctx.fillStyle = rgb(c.ink);
        ctx.beginPath();
        ctx.ellipse(bx - (64 + i * 7) * scale, by + (10 + i * 4) * scale, (7 - i) * 2 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rock);
    ctx.scale(scale, scale);

    // ---- casco: uma cumbuca de madeira, vista de cima em isométrico ----
    const hullIn = mix([176, 128, 82], c.ink, 0.04);
    const hullOutL = mix([196, 144, 92], c.ink, 0.06);
    const hullOutR = mix([118, 78, 50], c.ink, 0.02);
    const woodLight = mix([236, 200, 144], c.ink, 0.10);
    // sombra da borda de fora (dá volume)
    ctx.fillStyle = rgb(mix(hullOutR, [20, 14, 12], 0.30));
    ctx.beginPath(); ctx.ellipse(0, 6, 62, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(hullOutR);
    ctx.beginPath(); ctx.ellipse(0, 3, 61, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(hullOutL);
    ctx.beginPath(); ctx.ellipse(-2, 0, 61, 23.4, 0, 0, Math.PI * 2); ctx.fill();
    // bordo de madeira clara
    ctx.strokeStyle = rgb(woodLight);
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.ellipse(0, -1, 58, 21.5, 0, 0, Math.PI * 2); ctx.stroke();
    // a boca do barco
    ctx.fillStyle = rgb(hullIn);
    ctx.beginPath(); ctx.ellipse(0, -2, 53, 18.5, 0, 0, Math.PI * 2); ctx.fill();
    // tábuas do fundo
    ctx.strokeStyle = rgb(mix(hullIn, [60, 40, 24], 0.55), 0.55);
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, -2 + i * 4.5, 50 * Math.cos(i * 0.28), 2, 0, 0, Math.PI);
      ctx.stroke();
    }

    // o que as missões deixaram no barco
    const up = state.boatUpgrades || {};
    if (up.banco) {
      ctx.fillStyle = rgb(mix([176, 136, 92], c.ink, 0.06));
      ctx.beginPath(); ctx.ellipse(-20, 4, 16, 6, 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgb(mix([128, 96, 62], c.ink, 0.04));
      ctx.beginPath(); ctx.ellipse(-20, 5.5, 16, 3.4, 0.06, 0, Math.PI * 2); ctx.fill();
    }
    if (up.rede) {
      ctx.strokeStyle = rgb(c.ink, 0.42);
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(28, 2 - i * 4);
        ctx.quadraticCurveTo(42, 6 - i * 4, 54, 0 - i * 3);
        ctx.stroke();
      }
    }

    // ---- o mastro e a vela ----
    const mastX = 20, mastTop = -92;
    ctx.strokeStyle = rgb(mix([168, 130, 84], c.ink, 0.10));
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mastX, -6); ctx.lineTo(mastX, mastTop); ctx.stroke();
    // vela cheia, de guache: uma barriga de pano clara, quase opaca
    const billow = Math.sin(state.t * 0.7) * 3.2;
    const sailL = ctx.createLinearGradient(mastX, mastTop, mastX + 54, -10);
    sailL.addColorStop(0, rgb([252, 244, 226], 0.94));
    sailL.addColorStop(0.55, rgb([236, 222, 198], 0.90));
    sailL.addColorStop(1, rgb([200, 178, 148], 0.82));
    ctx.fillStyle = sailL;
    ctx.beginPath();
    ctx.moveTo(mastX + 3, mastTop + 5);
    ctx.bezierCurveTo(mastX + 34 + billow, mastTop + 26, mastX + 48 + billow, -40, mastX + 52 + billow, -12);
    ctx.quadraticCurveTo(mastX + 28, -20, mastX + 3, -12);
    ctx.closePath();
    ctx.fill();
    // a sombra do pano (dobra de trás)
    ctx.fillStyle = rgb([168, 146, 118], 0.60);
    ctx.beginPath();
    ctx.moveTo(mastX + 1, mastTop + 14);
    ctx.quadraticCurveTo(mastX - 20, -52, mastX - 18, -18);
    ctx.quadraticCurveTo(mastX - 8, -22, mastX + 1, -16);
    ctx.closePath();
    ctx.fill();
    // costura do pano
    ctx.strokeStyle = 'rgba(120,96,66,0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mastX + 6, mastTop + 18);
    ctx.quadraticCurveTo(mastX + 24, -46, mastX + 28 + billow * 0.6, -18);
    ctx.stroke();

    if (up.sino) {
      const sway = Math.sin(state.t * 2.4) * 3.2;
      ctx.strokeStyle = rgb(c.ink, 0.5);
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(mastX, mastTop); ctx.lineTo(mastX + sway, mastTop + 10); ctx.stroke();
      ctx.fillStyle = rgb(mix([232, 200, 126], c.ink, 0.10));
      ctx.beginPath(); ctx.arc(mastX + sway, mastTop + 14, 3.4, 0, Math.PI * 2); ctx.fill();
    }

    // ---- a capivara, de pé no meio do barco ----
    drawCapybara(c, -2, -4, tug);

    // ---- a vara de pesca ----
    const bend = tug;
    const tipX = 96, tipY = -2 + bend * 16;
    const rodG = ctx.createLinearGradient(26, -36, tipX, tipY);
    rodG.addColorStop(0, rgb(mix([190, 156, 96], c.ink, 0.10)));
    rodG.addColorStop(1, rgb(mix([150, 118, 70], c.ink, 0.06)));
    ctx.strokeStyle = rodG;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, -36);
    ctx.quadraticCurveTo(64, -42 + bend * 5, tipX, tipY);
    ctx.stroke();

    // o lampião da proa
    if (state.lampK > 0.01) {
      const lx = 50, ly = -22;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 130);
      g.addColorStop(0, `rgba(255,226,170,${0.62 * state.lampK})`);
      g.addColorStop(0.3, `rgba(255,206,140,${0.16 * state.lampK})`);
      g.addColorStop(1, 'rgba(255,206,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 130, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(16,20,24,0.9)';
      ctx.fillRect(lx - 3, ly - 2, 6, 8);
      ctx.fillStyle = `rgba(255,232,186,${0.95 * state.lampK})`;
      ctx.beginPath(); ctx.arc(lx, ly - 3, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();

    // luz do barco refletida na água à noite
    const night = clamp(c.stars, 0.25, 1);
    if (night > 0.3) {
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const yy = by + (20 + i * 9) * scale;
        const wid = (26 + i * 8) * scale * (0.6 + 0.4 * Math.sin(state.t * 1.6 + i));
        ctx.globalAlpha = 0.10 * (1 - i / 6) * night;
        ctx.fillStyle = '#ffcf92';
        ctx.beginPath();
        ctx.ellipse(bx + Math.sin(state.t * 0.9 + i) * 5 * scale, yy, wid, 1.8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* a capivara: corpo em volume, focinho comprido e quadrado,
     chapéu de palha com aba larga, de pé no barco */
  function drawCapybara(c, ox, oy, tug) {
    const fur = mix([176, 128, 86], c.ink, 0.06);
    const furMid = mix([140, 100, 66], c.ink, 0.04);
    const furDark = mix([86, 60, 40], c.ink, 0.02);
    const belly = mix([226, 186, 136], c.ink, 0.10);
    const rim = mix(c.ink, c.glow, 0.45);

    ctx.save();
    ctx.translate(ox, oy);

    // sombra no fundo do barco
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = 'rgba(8,14,18,1)';
    ctx.beginPath(); ctx.ellipse(-2, 2, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // corpo: uma bola de pão, mais clara na barriga
    const bodyG = ctx.createLinearGradient(-24, -48, 16, -12);
    bodyG.addColorStop(0, rgb(shade(fur, 0.16)));
    bodyG.addColorStop(0.55, rgb(fur));
    bodyG.addColorStop(1, rgb(furDark));
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(-4, -26, 23, 21, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(belly, 0.58);
    ctx.beginPath(); ctx.ellipse(0, -18, 15, 9.5, 0, 0, Math.PI * 2); ctx.fill();

    // pescoço
    ctx.fillStyle = rgb(furMid);
    ctx.beginPath(); ctx.ellipse(2, -40, 12, 11.5, 0.15, 0, Math.PI * 2); ctx.fill();

    // cabeça: focinho comprido e quadrado
    ctx.fillStyle = rgb(fur);
    ctx.beginPath(); ctx.ellipse(8, -48, 17, 12, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(mix(fur, [255, 244, 220], 0.22));
    ctx.beginPath(); ctx.ellipse(19, -46, 7.8, 6.8, -0.1, 0, Math.PI * 2); ctx.fill();
    // narinas
    ctx.fillStyle = rgb(furDark, 0.9);
    ctx.beginPath(); ctx.ellipse(23.4, -47.6, 1.6, 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20.8, -45.8, 1.5, 1.15, 0, 0, Math.PI * 2); ctx.fill();

    // orelhas redondas
    const ear = state.nibble * 1.0 + state.ear * 0.8;
    const earTilt = Math.sin(state.t * 9) * 0.10 * ear;
    ctx.fillStyle = rgb(furDark);
    ctx.save(); ctx.translate(-2, -57); ctx.rotate(-0.15 + earTilt - ear * 0.18);
    ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 4.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(4.4, -57.6); ctx.rotate(0.05 + earTilt * 0.6 - ear * 0.10);
    ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 3.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // olho fechado, tranquilo
    ctx.strokeStyle = rgb(furDark);
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(11, -51, 2.4, Math.PI * 0.10, Math.PI * 0.92);
    ctx.stroke();

    // brilho do dorso (a luz de cima)
    ctx.strokeStyle = rgb(rim, 0.38);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-4, -26, 23, 21, -0.06, Math.PI * 1.12, Math.PI * 1.86);
    ctx.stroke();

    // o chapéu de palha, com aba larga
    const straw = mix([232, 196, 124], c.ink, 0.08);
    const strawD = mix([166, 130, 78], c.ink, 0.05);
    const slipCycle = (state.t % 14) / 14;
    const slip = slipCycle > 0.82 ? Math.sin((slipCycle - 0.82) / 0.18 * Math.PI) * 1.0 : 0;
    ctx.save();
    ctx.translate(4, -63 + slip);
    ctx.rotate(-0.05);
    ctx.fillStyle = rgb(strawD);
    ctx.beginPath(); ctx.ellipse(0, 2.4, 23, 7.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(straw);
    ctx.beginPath(); ctx.ellipse(0, 0, 23, 6.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(shade(straw, 0.14));
    ctx.beginPath(); ctx.ellipse(-1, -4.8, 11.5, 8.2, 0, Math.PI, Math.PI * 2); ctx.fill();
    // fita do chapéu
    ctx.strokeStyle = rgb([150, 96, 56], 0.78);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -3.4);
    ctx.quadraticCurveTo(-1, -6.0, 9.4, -3.6);
    ctx.stroke();
    // pontinhos de palha
    ctx.globalAlpha = 0.30;
    ctx.strokeStyle = rgb(furDark);
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-18 + i * 6.4, 1.6);
      ctx.lineTo(-13 + i * 6.4, -0.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // bracinho curto segurando a vara
    ctx.strokeStyle = rgb(furMid);
    ctx.lineWidth = 5.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -28);
    ctx.quadraticCurveTo(23, -34 - tug * 3, 34, -34 + tug * 6);
    ctx.stroke();
    ctx.fillStyle = rgb(furDark);
    ctx.beginPath(); ctx.ellipse(35, -34 + tug * 6, 4.6, 3.6, 0.2, 0, Math.PI * 2); ctx.fill();

    // as outras patas no bordo
    ctx.fillStyle = rgb(furDark);
    ctx.beginPath(); ctx.ellipse(-14, -8, 6.0, 3.8, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(2, -7, 5.8, 3.7, 0.05, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  /* ---------- espuma e rastro ---------- */
  function drawWakeLines(c) {
    const moving = Math.abs(state.boatTarget - state.boatX) > 0.004;
    if (moving && (!state._wakeT || state.wave - state._wakeT > 0.14)) {
      state._wakeT = state.wave;
      state.wake.push({ x: state.boatX, y: state.boatY + rand(-0.01, 0.01), r: rand(0.012, 0.020), age: 0, a: 1 });
      if (state.wake.length > 60) state.wake.shift();
    }
    state.wake.forEach(wk => {
      const p = P(wk.x, wk.y);
      const r = ISO * wk.r * (1 + wk.age * 0.6);
      ctx.globalAlpha = wk.a * 0.26;
      ctx.strokeStyle = rgb(c.ink);
      ctx.lineWidth = Math.max(1, ISO * 0.01);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- peixes (quando o lampião/farol os revela) ---------- */
  function drawFish() {
    state.fish.forEach(f => {
      const p = P(clamp(f.x / Math.max(1, VW), 0.05, 0.95), clamp(f.y / Math.max(1, VH), 0.08, 0.95));
      const s = ISO * 0.030 * (f.scale || 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = (f.alpha || 0) * 0.55;
      ctx.rotate(f.tilt || 0);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.2);
      glow.addColorStop(0, f.rgbA ? f.rgbA(0.30) : hexA(f.color || '#bfe6e6', 0.3));
      glow.addColorStop(1, f.rgbA ? f.rgbA(0) : hexA(f.color || '#bfe6e6', 0));
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.color || '#bfe6e6';
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      const wag = Math.sin(state.t * 6 + (f.ph || 0)) * s * 0.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, 0);
      ctx.lineTo(-s * 1.7, -s * 0.5 + wag);
      ctx.lineTo(-s * 1.7, s * 0.5 + wag);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- a boia e a linha ---------- */
  function drawBobber(c) {
    const b = state.bobber;
    if (!b) return;
    const scale = clamp(Math.min(W(), H()) / 700, 0.62, 1.55);
    const bp = boatPos();
    const bx = bp.x + 96 * scale, by = bp.y - 2 * scale;
    const sub = b.sub || 0;

    const m = invP(b.x, b.y);
    const pb = P(clamp(m.x, 0.04, 0.96), clamp(m.y, 0.06, 0.94), 0.004);
    const ry = pb.y + sub * 0.6 + Math.sin(state.t * 1.6) * 1.2;

    ctx.save();
    // linha da vara até a boia
    ctx.strokeStyle = rgb(c.ink, 0.50);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo((bx + pb.x) / 2, Math.min(by, ry) - 26, pb.x, ry);
    ctx.stroke();

    // boia: bolinha alaranjada com brilho
    ctx.fillStyle = rgb(mix([238, 132, 78], c.ink, 0.06));
    ctx.beginPath(); ctx.arc(pb.x, ry - 3, 6.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(252,238,214,0.95)';
    ctx.beginPath(); ctx.arc(pb.x - 1.8, ry - 5.2, 2.0, 0, Math.PI * 2); ctx.fill();
    // ondulação em volta
    const pulse = (state.t * 0.9) % 1;
    ctx.globalAlpha = 0.38 * (1 - pulse);
    ctx.strokeStyle = rgb(c.ink);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(pb.x, ry + 2, 10 + pulse * 26, (10 + pulse * 26) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    // anel de luz quando o peixe morde
    if (b.hot) {
      const k = (state.t * 1.6) % 1;
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.strokeStyle = rgb(c.glow);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(pb.x, ry + 2, 12 + k * 40, (12 + k * 40) * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ---------- a descida: a água escurece e o peixe aparece ---------- */
  function drawDive(c) {
    const d = state.dive;
    if (!d || d.depth <= 0.01) return;
    const k = d.depth;
    ctx.save();
    ctx.fillStyle = `rgba(4,14,26,${0.12 + k * 0.52})`;
    ctx.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 5; i++) {
      const x = VW * (0.15 + i * 0.18) + Math.sin(state.t * 0.3 + i) * 18;
      const g = ctx.createLinearGradient(x, VH * 0.12, x + 60, VH);
      g.addColorStop(0, rgb(c.ink, 0.12 * (1 - k * 0.5)));
      g.addColorStop(1, rgb(c.ink, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, VH * 0.12); ctx.lineTo(x + 30, VH * 0.12); ctx.lineTo(x + 120, VH); ctx.lineTo(x + 44, VH);
      ctx.closePath(); ctx.fill();
    }
    if (d.fish) {
      const rise = d.reel || 0;
      const fy = VH * (0.78 - rise * 0.42) + Math.sin(state.t * 1.6) * 4;
      const fx = VW * (0.42 + 0.12 * Math.sin(state.t * 0.4)) + rise * (boatPos().x - VW * 0.45) * 0.3;
      const size = Math.min(VW, VH) * 0.030 * (d.fish.scale || 1) * (0.6 + k * 0.5);
      const col = d.fish.color;
      ctx.save();
      ctx.translate(fx, fy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2.6);
      g.addColorStop(0, hexA(col, 0.32));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, size * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.60, 0, 0, Math.PI * 2); ctx.fill();
      const wag = Math.sin(state.t * 4) * size * 0.12;
      ctx.beginPath();
      ctx.moveTo(-size * 0.9, 0);
      ctx.lineTo(-size * 1.7, -size * 0.6 + wag);
      ctx.lineTo(-size * 1.7, size * 0.6 + wag);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4fbfa';
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.12, size * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const ph = (state.t * 0.5 + i * 0.2) % 1;
        ctx.globalAlpha = (1 - ph) * 0.3;
        ctx.strokeStyle = rgb(c.ink);
        ctx.beginPath();
        ctx.arc(fx + Math.sin(i * 2 + state.t) * 14, fy - ph * VH * 0.4, 1.6 + i * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /* ---------- a descida: a água escurece e o peixe aparece ---------- */
  function drawDive(c) {
    const d = state.dive;
    if (!d || d.depth <= 0.01) return;
    const k = d.depth;
    ctx.save();
    // a tinta escura sobe por toda a tela como água funda
    ctx.fillStyle = `rgba(4,14,26,${0.12 + k * 0.52})`;
    ctx.fillRect(0, 0, VW, VH);
    // feixes de luz descendo, na diagonal
    for (let i = 0; i < 5; i++) {
      const x = VW * (0.15 + i * 0.18) + Math.sin(state.t * 0.3 + i) * 18;
      const g = ctx.createLinearGradient(x, VH * 0.12, x + 60, VH);
      g.addColorStop(0, rgb(c.ink, 0.12 * (1 - k * 0.5)));
      g.addColorStop(1, rgb(c.ink, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, VH * 0.12); ctx.lineTo(x + 30, VH * 0.12); ctx.lineTo(x + 120, VH); ctx.lineTo(x + 44, VH);
      ctx.closePath(); ctx.fill();
    }
    // o peixe lá embaixo
    if (d.fish) {
      const rise = d.reel || 0;
      const fy = VH * (0.78 - rise * 0.42) + Math.sin(state.t * 1.6) * 4;
      const fx = VW * (0.42 + 0.12 * Math.sin(state.t * 0.4)) + rise * (boatPos().x - VW * 0.45) * 0.3;
      const size = Math.min(VW, VH) * 0.030 * (d.fish.scale || 1) * (0.6 + k * 0.5);
      const col = d.fish.color;
      ctx.save();
      ctx.translate(fx, fy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2.6);
      g.addColorStop(0, hexA(col, 0.32));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, size * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.60, 0, 0, Math.PI * 2); ctx.fill();
      const wag = Math.sin(state.t * 4) * size * 0.12;
      ctx.beginPath();
      ctx.moveTo(-size * 0.9, 0);
      ctx.lineTo(-size * 1.7, -size * 0.6 + wag);
      ctx.lineTo(-size * 1.7, size * 0.6 + wag);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4fbfa';
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.12, size * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // bolhas
      for (let i = 0; i < 5; i++) {
        const ph = (state.t * 0.5 + i * 0.2) % 1;
        ctx.globalAlpha = (1 - ph) * 0.3;
        ctx.strokeStyle = rgb(c.ink);
        ctx.beginPath();
        ctx.arc(fx + Math.sin(i * 2 + state.t) * 14, fy - ph * VH * 0.4, 1.6 + i * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /* ---------- o momento do peixe (close da capivara) ---------- */
  function drawPresent(c) {
    const p = state.present;
    if (!p) return;
    const w = W(), h = H();
    const k = clamp(p.t / 1.2, 0, 1);
    const out = clamp((p.dur - p.t) / 1.2, 0, 1);
    const vis = Math.min(k, out);
    if (vis <= 0.01) return;

    const cx = w * 0.46;
    const cy = h * 0.50 + Math.sin(state.wave * 1.3) * 3;
    const size = Math.min(w, h) * 0.105 * (p.scale || 1) * (0.92 + vis * 0.08);
    const fur = mix([150, 110, 76], c.ink, 0.10);
    const furDark = mix([84, 58, 40], c.ink, 0.10);

    const vig = ctx.createRadialGradient(cx, cy, size * 1.2, cx, cy, size * 5.2);
    vig.addColorStop(0, `rgba(3,10,16,${0.48 * vis})`);
    vig.addColorStop(0.45, `rgba(3,10,16,${0.72 * vis})`);
    vig.addColorStop(1, `rgba(3,10,16,${0.94 * vis})`);
    ctx.save();
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    const breath = Math.sin(state.t * 0.9) * size * 0.035;
    ctx.globalAlpha = vis;
    ctx.fillStyle = rgb(fur);
    // corpo
    ctx.beginPath();
    ctx.ellipse(cx - size * 2.15, cy + size * 0.62 + breath, size * 1.62, size * 1.00, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // cabeça
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.15, cy + size * 0.14 + breath, size * 0.80, size * 0.52, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // barriga clara
    ctx.fillStyle = rgb(mix([196, 156, 112], c.ink, 0.12), 0.55);
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.35, cy + size * 0.42 + breath, size * 0.62, size * 0.30, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // orelha
    ctx.fillStyle = rgb(furDark);
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.60, cy - size * 0.36 + breath, size * 0.17, size * 0.12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // olho
    const blink = Math.sin(clamp(p.t / p.dur, 0, 1) * Math.PI) > 0.96 ? 0.2 : 1;
    ctx.fillStyle = 'rgba(16,12,10,0.92)';
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.42, cy - size * 0.02 + breath, size * 0.068, size * 0.068 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245,240,230,0.85)';
    ctx.beginPath();
    ctx.arc(cx - size * 1.45, cy - size * 0.05 + breath, size * 0.020, 0, Math.PI * 2);
    ctx.fill();
    // nariz e boca
    ctx.fillStyle = 'rgba(58,38,30,0.85)';
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.46, cy - size * 0.06 + breath, size * 0.075, size * 0.052, -0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,38,30,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.44, cy + size * 0.04 + breath);
    ctx.quadraticCurveTo(cx - size * 0.58, cy + size * 0.14 + breath, cx - size * 0.70, cy + size * 0.10 + breath);
    ctx.stroke();
    // chapéu
    ctx.save();
    ctx.translate(cx - size * 1.60, cy - size * 0.42 + breath);
    ctx.rotate(-0.16);
    const straw = mix([204, 172, 112], c.ink, 0.12);
    ctx.fillStyle = rgb(straw);
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.72, size * 0.20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(mix([166, 136, 88], c.ink, 0.16));
    ctx.beginPath(); ctx.ellipse(0, -size * 0.13, size * 0.34, size * 0.19, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();

    // o peixe, na frente dela
    const wig = Math.sin(state.wave * 2.2) * 0.06;
    ctx.save();
    ctx.translate(cx + size * 1.46, cy + size * 0.02);
    ctx.rotate(-0.08 + wig);
    const bodyGrad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    bodyGrad.addColorStop(0, hexA(p.color, 1));
    bodyGrad.addColorStop(1, hexA(p.color, 0.58));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.ellipse(0, 0, size * 1.02, size * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.9;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(i * size * 0.20, 0, size * 0.18, -0.9, 0.9); ctx.stroke();
    }
    const wag = Math.sin(state.wave * 3.1) * size * 0.11;
    ctx.fillStyle = hexA(p.color, 0.88);
    ctx.beginPath();
    ctx.moveTo(-size * 0.98, 0);
    ctx.lineTo(-size * 1.42, -size * 0.40 + wag);
    ctx.lineTo(-size * 1.42, size * 0.40 + wag);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = vis * 0.5;
    ctx.beginPath();
    ctx.ellipse(size * 0.02, -size * 0.34, size * 0.38, size * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = vis;
    ctx.fillStyle = '#f8fcfb';
    ctx.beginPath(); ctx.arc(size * 0.62, -size * 0.10, size * 0.072, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,16,20,0.92)';
    ctx.beginPath(); ctx.arc(size * 0.64, -size * 0.10, size * 0.031, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // as duas patas
    const hold = Math.min(1, p.t / 0.7) * (p.t < p.dur * 0.66 ? 1 : Math.max(0, 1 - (p.t - p.dur * 0.66) / 0.9));
    const paw = (px, py, rot) => {
      ctx.save();
      ctx.globalAlpha = vis * hold * 0.97;
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = rgb(furDark);
      ctx.beginPath(); ctx.ellipse(0, 0, size * 0.26, size * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(236,222,204,0.20)';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.arc(i * size * 0.11, -size * 0.075, size * 0.035, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    paw(cx + size * 1.08, cy - size * 0.30, -0.50);
    paw(cx + size * 1.90, cy + size * 0.30, 0.34);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ---------- baleia, bolha, bando, facho, sombras ---------- */
  function drawWhale(c) {
    const wh = state.whale;
    if (!wh) return;
    const k = wh.t / wh.dur;
    const vis = Math.min(1, k * 4) * Math.min(1, (1 - k) * 4);
    const mx = wh.dir > 0 ? -0.25 + k * 1.5 : 1.25 - k * 1.5;
    const p = P(mx, 0.70 + Math.sin(state.wave * 0.6) * 0.02, 0.004);
    const L = ISO * 0.38;
    ctx.save();
    // a sombra que passa por baixo do quadrado
    ctx.globalAlpha = vis * 0.40;
    ctx.fillStyle = 'rgba(8,20,28,1)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, L, L * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,20,28,0.9)';
    ctx.beginPath();
    ctx.moveTo(p.x + L * wh.dir, p.y - L * 0.05);
    ctx.quadraticCurveTo(p.x + L * 0.3 * wh.dir, p.y - L * 0.20, p.x - L * 0.4 * wh.dir, p.y - L * 0.12);
    ctx.quadraticCurveTo(p.x - L * 0.9 * wh.dir, p.y - L * 0.04, p.x - L * 1.1 * wh.dir, p.y - L * 0.22);
    ctx.quadraticCurveTo(p.x - L * 0.95 * wh.dir, p.y + L * 0.10, p.x - L * 0.6 * wh.dir, p.y + L * 0.16);
    ctx.quadraticCurveTo(p.x - L * 0.1 * wh.dir, p.y + L * 0.26, p.x + L * wh.dir, p.y + L * 0.08);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawBubble(c) {
    const b = state.bubble;
    if (!b) return;
    const k = clamp(b.t / b.dur, 0, 1);
    const p = P(b.x, 0.70, 0.004 + k * 0.05);
    const r = ISO * (0.02 + k * 0.06);
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - k * 0.4);
    ctx.strokeStyle = 'rgba(220,245,245,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p.x, p.y - k * ISO * 0.30, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = 'rgba(200,240,245,1)';
    ctx.beginPath(); ctx.arc(p.x, p.y - k * ISO * 0.30, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(p.x - r * 0.35, p.y - k * ISO * 0.30 - r * 0.35, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLeviathan(c) {
    if (!state.lev) {
      const near = Math.abs(((state.day - 0.76) + 1) % 1);
      if (near < 0.02 && Math.random() < 0.004) {
        state.lev = { x: -0.2, y: 0.16, ph: rand(0, 6), life: 0, dir: Math.random() > 0.5 ? 1 : -1 };
      }
      return;
    }
    const L = state.lev;
    L.life += 0.016;
    L.x += L.dir * 0.0016;
    if (L.life > 26 || L.x > 1.3 || L.x < -0.3) { state.lev = null; return; }
    const fade = Math.min(1, L.life / 5) * Math.min(1, (26 - L.life) / 5);
    const p = P(L.x, L.y, 0.006);
    const size = ISO * 0.14;
    ctx.save();
    ctx.globalAlpha = 0.22 * fade;
    ctx.fillStyle = rgb(mix(c.ink, c.glow, 0.4));
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x - i * size * 0.5 * L.dir, p.y, size * (0.42 - i * 0.08), size * (0.15 - i * 0.03), 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFlock(c) {
    const fl = state.flock;
    if (!fl) return;
    fl.t += 0.016;
    if (fl.t > fl.dur) { state.flock = null; return; }
    const k = fl.t / fl.dur;
    const fade = Math.min(1, k * 6) * Math.min(1, (1 - k) * 6);
    const baseX = (fl.dir > 0 ? -0.1 + k * 1.2 : 1.1 - k * 1.2) * VW;
    const baseY = fl.y * VH * 0.55;

    ctx.save();
    ctx.globalAlpha = 0.55 * fade;
    ctx.strokeStyle = rgb(mix(c.ink, [10, 16, 20], 0.55));
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    fl.birds.forEach((b, i) => {
      const x = baseX + b.dx * VW * 0.05 + Math.sin(state.t * 0.8 + i) * 4;
      const y = baseY + b.dy * VH * 0.05 + Math.cos(state.t * 0.6 + i * 1.3) * 3;
      const flap = Math.sin(state.t * 5 + i * 1.7) * 4;
      const sz = 5.5 + b.sz * 3.5;
      ctx.beginPath();
      ctx.moveTo(x - sz, y + flap * 0.4);
      ctx.quadraticCurveTo(x - sz * 0.4, y - sz * 0.5 - flap * 0.4, x, y);
      ctx.quadraticCurveTo(x + sz * 0.4, y - sz * 0.5 - flap * 0.4, x + sz, y + flap * 0.4);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawBeamReveal(c) {
    const k = state.beacon;
    if (k < 0.02) return;
    const mx = state.revealPoint ? state.revealPoint.x : state.boatX;
    const p = P(clamp(mx, 0.08, 0.92), 0.62, 0.004);
    const R = ISO * 0.42;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
    g.addColorStop(0, `rgba(150,225,235,${0.28 * k})`);
    g.addColorStop(0.6, `rgba(120,200,220,${0.12 * k})`);
    g.addColorStop(1, 'rgba(120,200,220,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, R, R * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.26 * k;
    ctx.strokeStyle = 'rgba(255,240,200,1)';
    ctx.lineWidth = 1.4;
    const lh = P(0.19, 0.24, 0.30);
    ctx.beginPath(); ctx.moveTo(lh.x, lh.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    if (state.revealPoint) {
      const pulse = 0.6 + 0.4 * Math.sin(state.wave * 3);
      const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 0.36 * pulse);
      rg.addColorStop(0, `rgba(255,236,190,${0.42 * k})`);
      rg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, R * 0.36 * pulse, R * 0.18 * pulse, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawShadows(c) {
    const k = state.lampK;
    if (k < 0.02) return;
    state.shadows.forEach(sh => {
      const p = P(sh.x, 0.2 + sh.y * 0.75, 0.004);
      const bp = boatPos();
      const d = Math.hypot(p.x - bp.x, p.y - bp.y);
      const near = clamp(1 - d / (ISO * 0.55), 0, 1);
      if (near <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = 0.30 * near * k;
      ctx.fillStyle = '#04121a';
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(state.wave * 0.4 + sh.ph) * 0.25);
      const sz = ISO * 0.040 * sh.scale;
      ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-sz * 0.9, 0);
      ctx.lineTo(-sz * 1.7, -sz * 0.44);
      ctx.lineTo(-sz * 1.7, sz * 0.44);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawLights(c) {
    state.lights.forEach(l => {
      const flick = 0.72 + 0.28 * Math.sin(state.t * l.s + l.ph);
      const grd = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      grd.addColorStop(0, rgb(c.ink, 0.42 * flick));
      grd.addColorStop(0.45, rgb(c.glow, 0.10 * flick));
      grd.addColorStop(1, rgb(c.ink, 0));
      ctx.globalAlpha = l.a * clamp(c.stars + 0.25, 0, 1);
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawPetals(c) {
    state.petals.forEach(pt => {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = pt.alpha * 0.55;
      ctx.fillStyle = rgb(c.ink);
      ctx.beginPath(); ctx.ellipse(0, 0, pt.r, pt.r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawRipples(c) {
    state.ripples.forEach(r => {
      const m = invP(r.x, r.y);
      const p = P(clamp(m.x, 0.04, 0.96), clamp(m.y, 0.06, 0.94), 0.004);
      ctx.globalAlpha = r.alpha * 0.35;
      ctx.strokeStyle = rgb(c.ink);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r.rad * (1 + i * 0.6), r.rad * (1 + i * 0.6) * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- abertura: o mar escuro com uma estrela, de cima ---------- */
  function drawOpening() {
    if (!(state.opening > 0)) return;
    const w = W(), h = H();
    const k = state.opening;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    const og = ctx.createLinearGradient(0, 0, 0, h);
    og.addColorStop(0, '#08141e');
    og.addColorStop(0.5, '#0b1c28');
    og.addColorStop(1, '#050d12');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, w, h);

    const sx = w * 0.66, sy = h * 0.22;
    const tw = 0.7 + 0.3 * Math.sin(state.wave * 1.1);
    ctx.globalAlpha = Math.min(1, k * 1.6) * tw;
    ctx.fillStyle = '#fdfdff';
    ctx.beginPath(); ctx.arc(sx, sy, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha *= 0.30;
    ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();

    ctx.globalAlpha = Math.min(1, k * 1.6) * 0.35;
    for (let i = 0; i < 6; i++) {
      const yy = h * 0.55 + i * 12 + Math.sin(state.wave * 0.9 + i) * 2;
      ctx.fillRect(sx - 3 + Math.sin(state.wave + i) * 4, yy, 6 + (i % 2) * 4, 1);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFinal(c) {
    const f = state.finalWord;
    if (!f) return;
    const k = f.t / f.dur;
    const vis = Math.min(1, k * 6) * Math.min(1, (1 - k) * 5);
    ctx.save();
    ctx.globalAlpha = vis * 0.85;
    ctx.fillStyle = '#f2fbf7';
    const fs = Math.max(11, Math.min(W(), H()) * 0.026);
    ctx.font = `300 ${fs}px "Georgia", "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '0.34em';
    ctx.fillText(f.text, W() / 2, H() * 0.62);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawDim() {
    const k = state.dimK;
    if (k < 0.01) return;
    ctx.save();
    ctx.globalAlpha = 0.42 * k;
    ctx.fillStyle = '#03080d';
    ctx.fillRect(0, 0, W(), H());
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function spawnLight(x, y, r) {
    state.lights.push({
      x, y, r: r || rand(50, 120), s: rand(0.5, 1.4), ph: rand(0, 6.28), a: 0,
      age: 0, dur: rand(5, 10), vy: rand(-0.05, 0.02), vx: rand(-0.02, 0.02),
    });
    if (state.lights.length > 16) state.lights.shift();
  }

  /* =========================================================
     O LAÇO: relógio, movimento, ordem das camadas
     ========================================================= */
  function update(dt) {
    state.t += dt;
    const prevDay = state.day;
    state.day = (state.day + (dt * 1000 * state.daySpeed) / DAY_MS) % 1;
    if (state.day < prevDay) state.dayTotal += 1;

    // inércia do barco no plano: x manda, y acompanha de leve
    const wantX = (state.boatTarget - state.boatX) * 0.55;
    state.vx += (wantX - state.vx) * Math.min(1, dt * 2.2);
    state.boatX += state.vx * dt;
    state.boatTargetY = 0.62;
    const wantY = (state.boatTargetY - state.boatY) * 0.6;
    state.vy += (wantY - state.vy) * Math.min(1, dt * 2.0);
    state.boatY += state.vy * dt;

    state.zoomK += (state.zoom - state.zoomK) * Math.min(1, dt * 1.6);
    state.distK += (state.dist - state.distK) * Math.min(1, dt * 1.6);
    state.wave += dt;
    state.weightK += ((state.weight || 0) - state.weightK) * Math.min(1, dt * 2.4);
    if (state.opening > 0) state.opening = Math.max(0, state.opening - dt * 0.16);

    if (state.fireSky > 0) state.fireSky = Math.max(0, state.fireSky - dt * 0.20);
    state.dimK += ((state.dim || 0) - state.dimK) * Math.min(1, dt * 1.2);

    if (state.bubble) { state.bubble.t += dt; if (state.bubble.t > state.bubble.dur) state.bubble = null; }
    if (state.finalWord) { state.finalWord.t += dt; if (state.finalWord.t > state.finalWord.dur + 1) state.finalWord = null; }
    if (state.whale) { state.whale.t += dt; if (state.whale.t > state.whale.dur) state.whale = null; }
    if (state.present) { state.present.t += dt; if (state.present.t > state.present.dur) state.present = null; }
    state.lampK += ((state.lamp ? 1 : 0) - state.lampK) * Math.min(1, dt * 1.4);
    if (state.lamp && Math.random() < dt * 0.6 && state.shadows.length < 5) {
      state.shadows.push({ x: Math.random(), y: rand(0.25, 0.85), scale: rand(0.7, 1.8), ph: rand(0, 6.28), v: rand(-0.02, 0.02) });
    }
    state.shadows.forEach(sh => {
      sh.x += sh.v * dt;
      if (sh.x < -0.1) sh.x = 1.1; if (sh.x > 1.1) sh.x = -0.1;
    });
    state.wake.forEach(w => { w.age += dt; w.a = Math.max(0, 1 - w.age / 6); });
    state.wake = state.wake.filter(w => w.a > 0.02);

    state.lights.forEach(l => {
      l.age += dt;
      l.a = Math.max(0, Math.sin(clamp(l.age / l.dur, 0, 1) * Math.PI)) * 0.9;
      l.y += l.vy * dt * 60;
      l.x += l.vx * dt * 60;
    });
    state.lights = state.lights.filter(l => l.age < l.dur);

    state.fish.forEach(f => {
      f.age += dt;
      f.x += f.vx * dt * 60;
      f.y += f.vy * dt * 60;
      f.vy += Math.sin(state.t * 2 + f.ph) * 0.004;
      f.alpha = clamp(Math.min(1, f.age * 1.3, (f.life - f.age) * 0.8), 0, 1);
      f.tilt = Math.atan2(f.vy, Math.abs(f.vx)) * 0.55;
    });
    state.fish = state.fish.filter(f => f.age < f.life && f.x > -140 && f.x < VW + 140);

    state.petals.forEach(pt => {
      pt.x += pt.vx * dt * 60; pt.y += pt.vy * dt * 60; pt.rot += pt.vr * dt;
      pt.alpha = Math.max(0, pt.alpha - dt * 0.055);
    });
    state.petals = state.petals.filter(pt => pt.x > -20 && pt.x < VW + 20 && pt.alpha > 0);

    state.ripples.forEach(r => { r.rad += dt * 20; r.alpha -= dt * 0.26; });
    state.ripples = state.ripples.filter(r => r.alpha > 0);

    if (state.nibble > 0) state.nibble = Math.max(0, state.nibble - dt * 1.4);
    if (state.ear > 0) state.ear = Math.max(0, state.ear - dt * 0.22);
  }

  let lastClock = 0;
  function guardarErro(e) {
    try {
      if (!state.errors) state.errors = [];
      state.errors.push(String(e && e.stack || e));
      if (state.errors.length > 8) state.errors.shift();
      if (window.console) console.error('[Maré] erro no quadro:', e);
    } catch (_) {}
  }

  function frame(now) {
    try {
      frameBody(now);
    } catch (e) {
      guardarErro(e);
      try {
        const c = fireClimate(climate());
        ctx.clearRect(0, 0, W(), H());
        drawSky(c);
        drawWater(c);
        drawBoat(c);
      } catch (e2) { guardarErro(e2); }
    }
    requestAnimationFrame(frame);
  }

  function frameBody(now) {
    const dt = Math.min(0.05, (now - (state.last || now)) / 1000);
    state.last = now;
    try { update(dt); } catch (e) { guardarErro(e); }

    if (state.introZoom > 0) state.introZoom = Math.max(0, state.introZoom - dt * 0.20);

    const c = fireClimate(climate());
    ctx.clearRect(0, 0, W(), H());

    // câmera: um respiro que chega de longe, e o zoom suave da ação
    const iz = state.introZoom;
    ctx.save();
    if (iz > 0.001) {
      const k = iz * iz * (3 - 2 * iz);
      const s0 = 1 + k * 0.5;
      ctx.translate(W() / 2, H() * 0.52);
      ctx.scale(s0, s0);
      ctx.translate(-W() / 2, -H() * 0.52);
    }
    const z = 1 + (state.zoomK - 1) * state.distK;
    if (Math.abs(z - 1) > 0.001) {
      const bp = boatPos();
      ctx.translate(bp.x, bp.y);
      ctx.scale(z, z);
      ctx.translate(-bp.x, -bp.y);
    }

    drawSky(c);
    drawWater(c);

    // durante o momento do peixe, o mundo sai de cena: só a capivara e o peixe
    const presenting = !!(state.present && state.present.t > 0.5);

    if (!presenting) {
      // ilhas ordenadas de trás para a frente (y crescente)
      const order = state.islands.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y));
      const boatD = state.boatX + state.boatY;
      let boatDrawn = false;
      order.forEach(is => {
        const d = is.x + is.y;
        if (!boatDrawn && d > boatD) {
          drawWakeLines(c);
          drawFish();
          drawShadows(c);
          drawBeamReveal(c);
          drawBoat(c);
          drawBobber(c);
          boatDrawn = true;
        }
        drawIsland(c, is);
      });
      if (!boatDrawn) {
        drawWakeLines(c); drawFish(); drawShadows(c); drawBeamReveal(c);
        drawBoat(c); drawBobber(c);
      }
      drawCritters(c);
      drawCabin(c);
      drawLighthouse(c);
      drawLeviathan(c);
      drawDive(c);
    } else {
      // o peixe é o único que fica no centro do quadro
      drawDim();
    }
    drawPresent(c);
    drawWhale(c);
    drawBubble(c);
    drawRipples(c);
    drawPetals(c);
    drawFlock(c);
    drawLights(c);
    drawOpening();
    drawFinal(c);
    drawDim();
    ctx.restore();

    // informa a hora do jogo para a interface
    if (now - lastClock > 250) {
      lastClock = now;
      if (window.Mar && window.Mar.onClock) {
        try { window.Mar.onClock(state.day); } catch (e) { guardarErro(e); }
      }
    }
  }

  /* ---------- api ---------- */
  function fishColorRgb(color) {
    const n = parseInt(color.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (a) => `rgba(${r},${g},${b},${a})`;
  }

  window.Mar = {
    onClock: null,
    init(opts = {}) {
      resize();
      try {
        clearTimeout(state.__openGuard);
        state.__openGuard = setTimeout(() => { state.opening = 0; }, 12000);
      } catch (_) {}
      state.daySpeed = opts.daySpeed || 1;
      state.day = typeof opts.startDay === 'number' ? opts.startDay : 0.06;
      if (document.addEventListener) document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          const away = (Date.now() - state.hiddenAt) / 1000;
          if (away > 1) state.day = (state.day + (away * 1000) / DAY_MS) % 1;
        } else {
          state.hiddenAt = Date.now();
        }
      });
      window.addEventListener('resize', resize, { passive: true });
      requestAnimationFrame(frame);
    },
    get errors() { return state.errors || []; },
    debug() { return { opening: state.opening, day: state.day, boatX: state.boatX, boatY: state.boatY, t: state.t, errors: (state.errors || []).slice(-2), last: state.last }; },
    get day() { return state.day; },
    get dayTotal() { return state.dayTotal; },
    setDay(d) { state.day = ((d % 1) + 1) % 1; },
    setDaySpeed(s) { state.daySpeed = s; },
    clockText() {
      const totalMin = state.day * 24 * 60;
      const hh = Math.floor(totalMin / 60) % 24;
      const mm = Math.floor(totalMin % 60);
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    },
    hourName() {
      const h = (state.day * 24) % 24;
      if (h < 4.5) return 'madrugada';
      if (h < 7) return 'primeira luz';
      if (h < 11) return 'manhã';
      if (h < 14) return 'meio-dia';
      if (h < 17) return 'tarde';
      if (h < 19.5) return 'pôr do sol';
      if (h < 22) return 'crepúsculo';
      return 'noite';
    },
    bob() {
      state.nibble = 1;
      const bp = boatPos();
      this.ripple(bp.x + 60, bp.y + 10);
    },
    ripple(x, y) {
      state.ripples.push({
        x: x == null ? rand(W() * 0.2, W() * 0.8) : x,
        y: y == null ? rand(H() * 0.35, H() * 0.9) : y,
        rad: 4, alpha: 1,
      });
      if (state.ripples.length > 10) state.ripples.shift();
    },
    sailTo(x) { state.boatTarget = clamp(x, 0.14, 0.86); },
    dropLine(k) { state.lineDown = clamp(k, 0, 1); },
    spawnFish(color, fromRight) {
      state.fish.push({
        x: fromRight ? VW + 20 : -20,
        y: rand(H() * 0.30, H() * 0.85),
        vx: fromRight ? -rand(0.45, 1.15) : rand(0.45, 1.15),
        vy: rand(-0.04, 0.04),
        color, rgbA: fishColorRgb(color), alpha: 0, age: 0, life: rand(7, 13), ph: rand(0, 6.28), tilt: 0,
        scale: 1,
      });
      if (state.fish.length > 12) state.fish.shift();
    },
    petals(n = 14) {
      for (let i = 0; i < n; i++) {
        state.petals.push({
          x: rand(-40, W() * 0.3), y: rand(0, H() * 0.5),
          vx: rand(0.3, 1.0), vy: rand(0.1, 0.4), rot: rand(0, 6),
          vr: rand(-0.02, 0.02), r: rand(2.5, 6), alpha: rand(0.4, 1),
        });
      }
    },
    glow(x, y) { spawnLight(x, y); },
    setBobber(b) { state.bobber = b; },
    setHook(sp) { if (state.dive) state.dive.fish = sp; },
    setDive(d) { state.dive = d; },
    feel(k = 1) { state.ear = clamp((state.ear || 0) + k, 0, 1.4); },
    setFocus(k) {
      k = clamp(k, 0, 1);
      state.zoom = 1 + k * 0.55;
      state.dist = 1 - k * 0.35;
    },
    get islands() { return state.islands; },
    setCritters(list) { state.critters = list; },
    setBeacon(k) { state.beacon = clamp(k, 0, 1); },
    get lighthouseX() { return 0.19; },
    setWeight(k) { state.weight = clamp(k, 0, 1); },
    beginOpening(sec = 6) {
      state.opening = 1;
      try {
        clearTimeout(state.__openGuard);
        state.__openGuard = setTimeout(() => { state.opening = 0; }, 12000);
      } catch (_) {}
    },
    finalWord(text = 'o mar continua', dur = 3.4) { state.finalWord = { t: 0, dur, text }; },
    fireSunset(on) { state.fireSky = on ? 1 : 0; },
    climateNow() { return fireClimate(climate()); },
    setBoatUpgrades(u) { state.boatUpgrades = u || {}; },
    setCabin(x) { state.cabin = x == null ? null : { x }; },
    setSandWord(t) { state.sandWord = t || null; },
    get cabinX() { return state.cabin ? state.cabin.x : null; },
    get fireActive() { return state.fireSky > 0.05; },
    introFromFar() { state.introZoom = 1; },
    showWhale() { state.whale = { t: 0, dur: 22, dir: Math.random() > 0.5 ? 1 : -1 }; },
    whaleBubble() { state.bubble = { t: 0, dur: 4.5, x: state.boatX + rand(-0.04, 0.04) }; },
    setRevealPoint(x) { state.revealPoint = x == null ? null : { x }; },
    setDim(k) { state.dim = clamp(k, 0, 1); },
    get whaleActive() { return !!state.whale; },
    presentFish(f) {
      state.present = f ? { t: 0, dur: 4.2, color: f.color, scale: f.scale || 1 } : null;
    },
    setLamp(v) { state.lamp = !!v; },
    startFlock() {
      state.flock = {
        t: 0, dur: 16, y: rand(0.1, 0.26), dir: Math.random() > 0.5 ? 1 : -1,
        birds: Array.from({ length: 7 }, () => ({ dx: rand(-1, 1), dy: rand(-0.6, 0.6), sz: Math.random() })),
      };
    },
    get flockActive() { return !!state.flock; },
    get lamp() { return !!state.lamp; },
    get tide() { return tideAt(); },
    addCritter(cr) { (state.critters = state.critters || []).push(cr); },
    // ajuda o jogo: tela → plano do mundo
    toWorld(x, y) { return invP(x, y); },
    get size() { return { w: W(), h: H(), horizon: H() * 0.58, boatX: state.boatX, boatY: state.boatY }; },
  };
})();
