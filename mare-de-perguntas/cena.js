/* =========================================================
   Maré de Perguntas — cena
   Um mar noturno pintado em canvas 2D, em camadas.
   Sem imagens, sem bibliotecas: só tinta, luz e tempo.
   ========================================================= */
(() => {
  const canvas = document.getElementById('mar');
  const ctx = canvas.getContext('2d');
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let VW = 0, VH = 0, horizon = 0;

  const W = () => VW;
  const H = () => VH;

  /* ---------- estado ---------- */
  const state = {
    t: 0,
    mood: 'calmo',
    moodMix: { calmo: 1, cheio: 0, dourado: 0, profundo: 0 },
    boatX: 0.5, boatTarget: 0.5,
    lineDown: 0.35,
    nibble: 0,
    lights: [],
    fish: [],
    stars: [],
    petals: [],
    ripples: [],
    moonX: 0.73, moonY: 0.19,
    last: 0,
  };

  const moods = {
    calmo:    { top: [8, 21, 34],  mid: [18, 47, 64],  low: [9, 27, 38],   ink: [214, 240, 240], accent: '#bfe6e6' },
    cheio:    { top: [9, 20, 50],  mid: [26, 52, 92],  low: [11, 24, 46],  ink: [198, 220, 255], accent: '#a9c4f5' },
    dourado:  { top: [28, 24, 46], mid: [98, 62, 66],  low: [38, 32, 40],  ink: [255, 214, 178], accent: '#f4cf9f' },
    profundo: { top: [4, 13, 20],  mid: [9, 31, 35],   low: [3, 12, 16],   ink: [152, 210, 196], accent: '#8fcbc0' },
  };

  const lerp = (a, b, k) => a + (b - a) * k;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ruído suave e barato: ondas que não parecem senoides
  const noise = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.13 + 1.7) * 0.28 + Math.sin(x * 4.31 + 4.1) * 0.12;

  function mixPalette() {
    const m = state.moodMix;
    const keys = Object.keys(moods);
    const out = { top: [0,0,0], mid: [0,0,0], low: [0,0,0], ink: [0,0,0], accent: '#bfe6e6' };
    let total = 0;
    keys.forEach(k => total += m[k]);
    keys.forEach(k => {
      const w = m[k] / (total || 1);
      ['top','mid','low','ink'].forEach(c => {
        for (let i = 0; i < 3; i++) out[c][i] += moods[k][c][i] * w;
      });
    });
    const main = keys.reduce((a, b) => (m[a] >= m[b] ? a : b));
    out.accent = moods[main].accent;
    return out;
  }
  const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /* ---------- setup ---------- */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth;
    VH = window.innerHeight;
    canvas.width = Math.floor(VW * DPR);
    canvas.height = Math.floor(VH * DPR);
    canvas.style.width = VW + 'px';
    canvas.style.height = VH + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    horizon = Math.round(VH * 0.47);
    state.moonX = VW > 900 ? 0.74 : 0.7;
    buildStars();
  }

  function buildStars() {
    state.stars = [];
    const n = Math.round(clamp((VW * VH) / 11000, 60, 260));
    for (let i = 0; i < n; i++) {
      const y = Math.pow(Math.random(), 0.75) * 0.4;
      state.stars.push({
        x: Math.random(), y, r: rand(0.35, 1.45),
        p: rand(0, Math.PI * 2), s: rand(0.15, 0.7),
      });
    }
  }

  /* ---------- céu ---------- */
  function drawSky(p) {
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, rgb(p.top));
    g.addColorStop(0.55, rgb(mix(p.top, p.mid, 0.55)));
    g.addColorStop(0.86, rgb(mix(p.mid, p.ink, 0.10)));
    g.addColorStop(1, rgb(mix(p.mid, p.ink, 0.20)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W(), horizon + 1);

    // estrelas
    state.stars.forEach(s => {
      const tw = 0.4 + 0.6 * Math.sin(state.t * s.s + s.p);
      ctx.globalAlpha = clamp(tw, 0, 1) * 0.8;
      ctx.fillStyle = rgb(p.ink, 0.95);
      ctx.beginPath();
      ctx.arc(s.x * W(), s.y * H(), s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    drawMoon(p);

    // bandas de névoa bem finas, para dar profundidade ao céu
    for (let i = 0; i < 3; i++) {
      const y = horizon * (0.58 + i * 0.14);
      const h = horizon * (0.1 + i * 0.05);
      const ng = ctx.createLinearGradient(0, y - h, 0, y + h);
      ng.addColorStop(0, rgb(p.ink, 0));
      ng.addColorStop(0.5, rgb(p.ink, 0.028 - i * 0.006));
      ng.addColorStop(1, rgb(p.ink, 0));
      ctx.fillStyle = ng;
      ctx.fillRect(0, y - h, W(), h * 2);
    }

    // névoa do horizonte
    const hz = ctx.createLinearGradient(0, horizon - H() * 0.14, 0, horizon + 2);
    hz.addColorStop(0, rgb(mix(p.mid, p.ink, 0.2), 0));
    hz.addColorStop(1, rgb(mix(p.mid, p.ink, 0.2), 0.28));
    ctx.fillStyle = hz;
    ctx.fillRect(0, horizon - H() * 0.14, W(), H() * 0.14 + 2);
  }

  function drawMoon(p) {
    const r = Math.min(W(), H()) * 0.027;
    const mx = state.moonX * W();
    const my = state.moonY * H();

    // halo largo
    const halo = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, r * 9);
    halo.addColorStop(0, rgb(p.ink, 0.16));
    halo.addColorStop(0.28, rgb(p.ink, 0.06));
    halo.addColorStop(1, rgb(p.ink, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(mx - r * 9, my - r * 9, r * 18, r * 18);

    // disco, com borda esfumada
    const disc = ctx.createRadialGradient(mx, my, r * 0.2, mx, my, r);
    disc.addColorStop(0, rgb(p.ink, 1));
    disc.addColorStop(0.82, rgb(p.ink, 0.92));
    disc.addColorStop(1, rgb(p.ink, 0));
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(mx, my, r * 1.04, 0, Math.PI * 2);
    ctx.fill();

    // manchas lunares
    ctx.fillStyle = rgb(mix(p.ink, p.mid, 0.35), 0.22);
    [[-0.34, -0.2, 0.28], [0.22, 0.15, 0.21], [-0.05, 0.42, 0.16], [0.3, -0.4, 0.13]].forEach(([dx, dy, sr]) => {
      ctx.beginPath();
      ctx.arc(mx + dx * r, my + dy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /* ---------- água ---------- */
  function drawWater(p) {
    const w = W(), h = H(), depth = h - horizon;

    // corpo da água: claro no horizonte, escuro perto de nós
    const g = ctx.createLinearGradient(0, horizon, 0, h);
    g.addColorStop(0, rgb(mix(p.mid, p.ink, 0.30)));
    g.addColorStop(0.09, rgb(p.mid));
    g.addColorStop(0.42, rgb(p.low));
    g.addColorStop(1, rgb(mix(p.top, [0, 0, 0], 0.25)));
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, w, depth);

    drawReflections(p);

    // cristas em perspectiva: pequenas e densas longe, largas e raras perto
    const crests = 64;
    for (let i = 0; i < crests; i++) {
      const k = i / crests;
      const persp = Math.pow(k, 1.75);
      const y = horizon + persp * depth * 0.97 + 4 + rand(-1, 1) * lerp(0.4, 7, persp);
      const len = lerp(12, 150, persp) * rand(0.3, 1.05);
      const thick = lerp(0.45, 1.7, persp);
      const drift = (state.t * lerp(3, 14, persp) + i * 173) % (w + len) - len;
      const bob = Math.sin(state.t * lerp(0.5, 1.1, persp) + i * 1.9) * lerp(0.4, 2.6, persp);
      const a = lerp(0.09, 0.22, persp) * (0.35 + 0.65 * Math.sin(i * 2.7 + state.t * 0.6));

      ctx.globalAlpha = Math.max(0, a);
      ctx.strokeStyle = rgb(p.ink);
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(drift, y + bob);
      ctx.quadraticCurveTo(drift + len * 0.5, y + bob - thick * 1.8, drift + len, y + bob);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // brilho rente ao horizonte, escondendo a emenda
    const edge = ctx.createLinearGradient(0, horizon - 2, 0, horizon + depth * 0.09);
    edge.addColorStop(0, rgb(mix(p.mid, p.ink, 0.45), 0.18));
    edge.addColorStop(0.3, rgb(mix(p.mid, p.ink, 0.3), 0.09));
    edge.addColorStop(1, rgb(p.ink, 0));
    ctx.fillStyle = edge;
    ctx.fillRect(0, horizon - 2, w, depth * 0.09);

    // ondulação larga: faixas horizontais com borda esfumada
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) / 6;
      const y = horizon + Math.pow(k, 1.35) * depth * 0.9;
      const hgt = lerp(10, 46, k);
      const gg = ctx.createLinearGradient(0, y - hgt, 0, y + hgt);
      const tint = i % 2 ? rgb(p.ink) : 'rgba(0,0,0,1)';
      gg.addColorStop(0, i % 2 ? rgb(p.ink, 0) : 'rgba(0,0,0,0)');
      gg.addColorStop(0.5, i % 2 ? rgb(p.ink, 0.035 * k) : `rgba(0,0,0,${0.10 * k})`);
      gg.addColorStop(1, i % 2 ? rgb(p.ink, 0) : 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, y - hgt, w, hgt * 2);
    }
  }

  function drawReflections(p) {
    const w = W(), h = H(), depth = h - horizon;
    const mx = state.moonX * w;

    // coluna de luz da lua: lascas irregulares, que se alargam perto de nós
    const shards = 26;
    for (let i = 0; i < shards; i++) {
      const k = Math.pow((i + Math.random() * 0.8) / shards, 1.25);
      const y = horizon + 3 + k * depth * 0.82 + rand(-2, 2);
      const spread = lerp(0.010, 0.155, k) * w;
      const shimmer = 0.5 + 0.5 * Math.sin(state.t * (0.7 + k) + i * 2.3);
      const wobble = Math.sin(state.t * 0.45 + i * 0.9) * spread * (0.2 + k * 0.5);
      const alpha = (0.05 + shimmer * 0.16) * (1 - k * 0.55) * (0.55 + Math.random() * 0.45);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = rgb(p.ink);
      ctx.beginPath();
      ctx.ellipse(mx + wobble + rand(-1, 1) * spread * 0.2, y,
        spread * (0.18 + shimmer * 0.55), lerp(0.7, 3.1, k), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // reflexo curto das estrelas mais fortes
    ctx.globalAlpha = 0.10;
    state.stars.forEach((s, i) => {
      if (i % 7 !== 0) return;
      const x = s.x * w;
      const y = horizon + 6 + (1 - s.y) * depth * 0.12;
      ctx.fillStyle = rgb(p.ink);
      ctx.fillRect(x, y, 0.9, lerp(3, 9, Math.random()));
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- barco ---------- */
  function drawBoat(p) {
    const w = W(), h = H();
    const scale = clamp(Math.min(w, h) / 780, 0.62, 1.45);
    const bx = state.boatX * w;
    const by = horizon + 10 + Math.sin(state.t * 0.55) * 3.2;
    const tilt = Math.sin(state.t * 0.55 + 1.1) * 0.016;

    // sombra na água, antes de girar
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#03080b';
    ctx.beginPath();
    ctx.ellipse(bx, by + 17 * scale, 62 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    // mastro
    ctx.strokeStyle = rgb(p.ink, 0.38);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(8, -74);
    ctx.stroke();

    // vela principal
    const billow = Math.sin(state.t * 0.7) * 4;
    const sail = ctx.createLinearGradient(10, -72, 52, -6);
    sail.addColorStop(0, rgb(p.ink, 0.34));
    sail.addColorStop(0.6, rgb(p.ink, 0.14));
    sail.addColorStop(1, rgb(p.ink, 0.05));
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(10, -74);
    ctx.bezierCurveTo(42 + billow, -62, 56 + billow, -32, 58 + billow, -7);
    ctx.quadraticCurveTo(32, -11, 10, -5);
    ctx.closePath();
    ctx.fill();

    // vela de proa
    ctx.fillStyle = rgb(p.ink, 0.12);
    ctx.beginPath();
    ctx.moveTo(6, -40);
    ctx.quadraticCurveTo(-30, -26, -36, -8);
    ctx.quadraticCurveTo(-14, -12, 6, -8);
    ctx.closePath();
    ctx.fill();

    // linha de pesca
    const lineLen = 30 + state.lineDown * 104;
    const sway = Math.sin(state.t * 0.8) * (3 + state.nibble * 7);
    ctx.strokeStyle = rgb(p.ink, 0.5);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(52, -26);
    ctx.quadraticCurveTo(64 + sway * 0.5, -26 + lineLen * 0.45, 60 + sway, -26 + lineLen);
    ctx.stroke();

    // boia
    ctx.fillStyle = p.accent;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(60 + sway, -26 + lineLen + Math.sin(state.t * 2.6) * 1.3, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(60 + sway, -26 + lineLen + Math.sin(state.t * 2.6) * 1.3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // pescador: corpo curvado, chapéu
    const cape = 'rgba(3,8,11,0.94)';
    ctx.fillStyle = cape;
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.quadraticCurveTo(-23, -22, -17, -25);
    ctx.quadraticCurveTo(-10, -26, -9, -18);
    ctx.lineTo(-8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16, -29, 4.6, 0, Math.PI * 2);
    ctx.fill();
    // chapéu
    ctx.beginPath();
    ctx.ellipse(-16, -33, 8.4, 1.9, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-16, -35, 4.4, 3.1, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // braço até a vara
    ctx.strokeStyle = cape;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -21);
    ctx.quadraticCurveTo(18, -32, 52, -26);
    ctx.stroke();

    // casco: borda de cima curva, quilha suave
    const hull = ctx.createLinearGradient(0, -8, 0, 20);
    hull.addColorStop(0, '#22333d');
    hull.addColorStop(0.45, '#16242c');
    hull.addColorStop(1, '#070d12');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(-58, -6);
    ctx.quadraticCurveTo(-2, -1, 60, -8);
    ctx.quadraticCurveTo(48, 8, 24, 15);
    ctx.quadraticCurveTo(0, 19, -24, 15);
    ctx.quadraticCurveTo(-48, 9, -58, -6);
    ctx.closePath();
    ctx.fill();

    // borda iluminada
    ctx.strokeStyle = rgb(p.ink, 0.28);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-58, -6);
    ctx.quadraticCurveTo(-2, -1, 60, -8);
    ctx.stroke();

    // lanterninha
    const lg = ctx.createRadialGradient(-2, -34, 0, -2, -34, 46);
    lg.addColorStop(0, 'rgba(255,214,150,0.42)');
    lg.addColorStop(0.4, 'rgba(255,196,120,0.10)');
    lg.addColorStop(1, 'rgba(255,196,120,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(-2, -34, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd79a';
    ctx.beginPath();
    ctx.arc(-2, -34, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // reflexo quente da lanterna: só uma linha trêmula na água
    for (let i = 0; i < 5; i++) {
      const yy = by + (14 + i * 9) * scale;
      const wid = (18 + i * 7) * scale * (0.6 + 0.4 * Math.sin(state.t * 1.6 + i));
      ctx.globalAlpha = 0.13 * (1 - i / 6);
      ctx.fillStyle = '#ffcf92';
      ctx.beginPath();
      ctx.ellipse(bx + 4 * scale + Math.sin(state.t * 0.9 + i) * 5 * scale, yy, wid, 1.1 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- vida ---------- */
  function drawLights(p) {
    state.lights.forEach(l => {
      const flick = 0.72 + 0.28 * Math.sin(state.t * l.s + l.ph);
      const grd = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      grd.addColorStop(0, rgb(p.ink, 0.42 * flick));
      grd.addColorStop(0.45, rgb(hexToRgb(p.accent), 0.10 * flick));
      grd.addColorStop(1, rgb(p.ink, 0));
      ctx.globalAlpha = l.a;
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawFish() {
    const deep = horizon + (H() - horizon) * 0.12;
    state.fish.forEach(f => {
      ctx.save();
      ctx.translate(f.x, clamp(f.y, deep, H() - 10));
      ctx.rotate(f.tilt);

      // rastro
      ctx.globalAlpha = f.alpha * 0.18;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(f.vx > 0 ? -16 : 16, 0);
      ctx.lineTo(f.vx > 0 ? -56 : 56, 0);
      ctx.stroke();

      // halo
      ctx.globalAlpha = f.alpha;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
      glow.addColorStop(0, rgb(hexToRgb(f.color), 0.30));
      glow.addColorStop(1, rgb(hexToRgb(f.color), 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // corpo
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.2, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      // cauda
      const wag = Math.sin(state.t * 6 + f.ph) * 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-13.5, -4 + wag);
      ctx.lineTo(-13.5, 4 + wag);
      ctx.closePath();
      ctx.fill();
      // olho
      ctx.globalAlpha = f.alpha * 0.75;
      ctx.fillStyle = '#f4fbfa';
      ctx.beginPath();
      ctx.arc(4.2, -0.9, 0.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawPetals(p) {
    state.petals.forEach(pt => {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = pt.alpha * 0.55;
      ctx.fillStyle = rgb(p.ink);
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.r, pt.r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawRipples(p) {
    state.ripples.forEach(r => {
      ctx.globalAlpha = r.alpha * 0.3;
      ctx.strokeStyle = rgb(p.ink);
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.rad * (1 + i * 0.6), r.rad * (0.18 + i * 0.09), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  function spawnLight(x, y, r) {
    state.lights.push({
      x, y, r: r || rand(50, 120), s: rand(0.5, 1.4), ph: rand(0, 6.28), a: 0,
      age: 0, dur: rand(5, 10), vy: rand(-0.05, 0.02), vx: rand(-0.02, 0.02),
    });
    if (state.lights.length > 16) state.lights.shift();
  }

  /* ---------- laço ---------- */
  function update(dt) {
    state.t += dt;

    Object.keys(state.moodMix).forEach(k => {
      const target = k === state.mood ? 1 : 0;
      state.moodMix[k] += (target - state.moodMix[k]) * Math.min(1, dt * 0.9);
    });

    state.boatX += (state.boatTarget - state.boatX) * Math.min(1, dt * 0.35);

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
      pt.x += pt.vx * dt * 60;
      pt.y += pt.vy * dt * 60;
      pt.rot += pt.vr * dt;
      pt.alpha = Math.max(0, pt.alpha - dt * 0.055);
    });
    state.petals = state.petals.filter(pt => pt.x > -20 && pt.x < VW + 20 && pt.alpha > 0);

    state.ripples.forEach(r => { r.rad += dt * 20; r.alpha -= dt * 0.26; });
    state.ripples = state.ripples.filter(r => r.alpha > 0);

    if (state.nibble > 0) state.nibble = Math.max(0, state.nibble - dt * 1.4);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - (state.last || now)) / 1000);
    state.last = now;
    update(dt);

    const p = mixPalette();
    ctx.clearRect(0, 0, W(), H());
    drawSky(p);
    drawWater(p);
    drawLights(p);
    drawFish();
    drawBoat(p);
    drawRipples(p);
    drawPetals(p);

    requestAnimationFrame(frame);
  }

  /* ---------- api ---------- */
  window.Mar = {
    init() {
      resize();
      window.addEventListener('resize', resize, { passive: true });
      setInterval(() => {
        if (Math.random() < 0.55) spawnLight(rand(W() * 0.1, W() * 0.9), rand(H() * 0.05, H() * 0.3), rand(40, 90));
      }, 5200);
      requestAnimationFrame(frame);
    },
    bob() {
      state.nibble = 1;
      const scale = clamp(Math.min(W(), H()) / 780, 0.62, 1.45);
      this.ripple(state.boatX * W() + 60 * scale, horizon + 10 + (state.lineDown * 104) * scale);
    },
    ripple(x, y) {
      state.ripples.push({
        x: x == null ? rand(W() * 0.2, W() * 0.8) : x,
        y: y == null ? rand(horizon + 20, H() * 0.9) : y,
        rad: 4, alpha: 1,
      });
      if (state.ripples.length > 10) state.ripples.shift();
    },
    setMood(m) { if (moods[m]) state.mood = m; },
    sailTo(x) { state.boatTarget = clamp(x, 0.14, 0.86); },
    dropLine(k) { state.lineDown = clamp(k, 0, 1); },
    spawnFish(color, fromRight) {
      const deep = horizon + (H() - horizon) * 0.14;
      state.fish.push({
        x: fromRight ? VW + 20 : -20,
        y: rand(deep, H() - 14),
        vx: fromRight ? -rand(0.45, 1.15) : rand(0.45, 1.15),
        vy: rand(-0.04, 0.04),
        color, alpha: 0, age: 0, life: rand(7, 13), ph: rand(0, 6.28), tilt: 0,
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
    get size() { return { w: W(), h: H(), horizon }; },
  };
})();
