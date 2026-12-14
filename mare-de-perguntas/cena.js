/* =========================================================
   Maré de Perguntas — cena
   Um mar que tem horas próprias: um dia inteiro em 20 minutos,
   dividido em 8 momentos, sempre em transição suave.

   Momentos: noite fechada → primeira luz → manhã → meio-dia
             → tarde dourada → pôr do sol → crepúsculo → noite
   ========================================================= */
(() => {
  const canvas = document.getElementById('mar');
  const ctx = canvas.getContext('2d');
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let VW = 0, VH = 0, horizon = 0;

  const W = () => VW;
  const H = () => VH;

  /* ---------- o relógio do mar ---------- */
  const DAY_MS = 20 * 60 * 1000; // um dia inteiro a cada 20 minutos

  // O dia não tem marcos: é um arco contínuo do escuro ao escuro.
  // Quatro climas-âncora, atravessados sem nenhum degrau visível.
  const ANCHORS = [
    { // noite
      sky: [[3, 8, 15], [6, 16, 28], [12, 28, 42]],
      sea: [[3, 10, 16], [7, 20, 30], [2, 8, 12]],
      ink: [180, 210, 224], glow: [150, 190, 230], glowA: 0.24,
      sun: [220, 232, 250], sunA: 0.28, sunR: 0.026,
      stars: 1, mist: 0.32,
    },
    { // primeira luz / manhã
      sky: [[30, 62, 96], [96, 140, 166], [176, 202, 208]],
      sea: [[24, 58, 76], [42, 92, 108], [16, 44, 58]],
      ink: [236, 244, 244], glow: [226, 238, 244], glowA: 0.30,
      sun: [255, 244, 224], sunA: 0.30, sunR: 0.028,
      stars: 0, mist: 0.58,
    },
    { // tarde dourada
      sky: [[48, 92, 134], [130, 148, 152], [232, 190, 146]],
      sea: [[28, 66, 82], [56, 96, 102], [20, 46, 56]],
      ink: [255, 240, 214], glow: [255, 206, 150], glowA: 0.40,
      sun: [255, 220, 168], sunA: 0.38, sunR: 0.032,
      stars: 0, mist: 0.50,
    },
    { // pôr do sol / crepúsculo
      sky: [[26, 30, 58], [104, 68, 92], [226, 130, 98]],
      sea: [[22, 30, 44], [48, 42, 54], [16, 22, 32]],
      ink: [255, 214, 178], glow: [255, 156, 114], glowA: 0.46,
      sun: [255, 176, 126], sunA: 0.50, sunR: 0.034,
      stars: 0.12, mist: 0.40,
    },
  ];

  // cruza os âncoras sem emenda: noite→manhã→tarde→sol→noite
  function climate() {
    const d = state.day;
    // dia 0 = meia-noite; 0.25 = 6h; 0.5 = meio-dia; 0.75 = 18h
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
      ink: M(a.ink, b.ink),
      glow: M(a.glow, b.glow),
      glowA: L(a.glowA, b.glowA),
      sun: M(a.sun, b.sun),
      sunA: L(a.sunA, b.sunA),
      sunR: L(a.sunR, b.sunR),
      stars: L(a.stars, b.stars),
      mist: L(a.mist, b.mist),
    };
  }

  // o céu que não existe: laranja impossível, mar roxo, ilhas pretas
  function fireClimate(c) {
    const k = state.fireSky || 0;
    if (k <= 0.001) return c;
    const out = Object.assign({}, c);
    // o alto do céu continua escuro: só o horizonte pega fogo
    const kt = k * 0.55, km = k * 0.85;
    out.sky = [mix(c.sky[0], [72, 40, 74], kt), mix(c.sky[1], [206, 96, 76], km), mix(c.sky[2], [248, 150, 78], k)];
    out.sea = [mix(c.sea[0], [64, 32, 84], k), mix(c.sea[1], [96, 44, 92], km), mix(c.sea[2], [44, 22, 58], k)];
    out.ink = mix(c.ink, [26, 12, 22], k);
    out.glow = mix(c.glow, [255, 176, 110], k);
    out.glowA = lerp(c.glowA, 1.15, k);
    out.sun = mix(c.sun, [255, 150, 80], k);
    out.sunR = lerp(c.sunR, 1.55, k);
    out.stars = lerp(c.stars, 0.05, k);
    out.mist = lerp(c.mist || 0, 0.35, k);
    return out;
  }

  const state = {
    day: 0,               // 0..1 dentro do dia
    daySpeed: 1,          // multiplicador (para testes)
    t: 0,
    boatX: 0.5, boatTarget: 0.5,
    lineDown: 0.35,
    nibble: 0,
    lights: [], fish: [], stars: [], petals: [], ripples: [],
    last: 0, hiddenAt: 0, ear: 0,
    bobber: null, dive: null, critters: null, beacon: 0, beaconDay: -1, dayTotal: 0, lamp: 0, lampK: 0, shadows: [], flock: null,
    weight: 0, weightK: 0, vx: 0, tiltExtra: 0, present: null, opening: 0, whale: null,
    zoom: 1, zoomK: 1, dist: 0, distK: 0, wave: 0, wake: [], islands: [],
    finalWord: null, fireSky: 0, cabin: null, boatUpgrades: {},
    bubble: null, revealPoint: null, tall: false, fit: 1, introZoom: 0, sandWord: null, dim: 0, dimK: 0,
  };

  const lerp = (a, b, k) => a + (b - a) * k;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const noise = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.13 + 1.7) * 0.28 + Math.sin(x * 4.31 + 4.1) * 0.12;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const rgb = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const smooth = (k) => k * k * (3 - 2 * k);

  // posição do sol/lua: arco baixo de leste a oeste ao longo do dia
  // sol nasce às 6h, se põe às 18h; a lua faz o mesmo arco, meio dia defasada
  function arcAt(offset) {
    const ang = (state.day - 0.25 + offset) * Math.PI * 2;
    return {
      x: 0.5 + Math.cos(ang) * 0.42,
      y: 0.42 - Math.sin(ang) * 0.30,   // negativo = acima do horizonte
      up: Math.sin(ang) > -0.02,
    };
  }
  const sunPos = () => arcAt(0);
  const moonPos = () => arcAt(0.5);

  // quem está iluminando agora (para o reflexo na água)
  function lightBody() {
    const s = sunPos(), m = moonPos();
    return s.y < 0.46 ? { p: s, isSun: true } : { p: m, isSun: false };
  }

  // o vento muda de intensidade com a hora: manso de manhã, mais solto à tarde
  function windAt() {
    const d = state.day;
    const day = Math.sin((d - 0.25) * Math.PI * 2) * 0.5 + 0.5; // 0 noite, 1 meio-dia
    return 0.55 + day * 0.75;
  }

  // a água é mais clara e rasa perto do meio-dia, mais funda e escura à noite
  function waterMood() {
    const day = Math.sin((state.day - 0.25) * Math.PI * 2) * 0.5 + 0.5;
    return { clarity: 0.35 + day * 0.65, depth: 1 - day * 0.35 };
  }

  function buildStars() {
    state.stars = [];
    const n = Math.round(clamp((VW * VH) / 11000, 60, 260));
    for (let i = 0; i < n; i++) {
      state.stars.push({
        x: Math.random(), y: Math.pow(Math.random(), 0.8) * 0.44,
        r: rand(0.35, 1.5), p: rand(0, Math.PI * 2), s: rand(0.15, 0.7),
      });
    }
  }

  function resize() {
    buildIslands();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth;
    VH = window.innerHeight;
    canvas.width = Math.floor(VW * DPR);
    canvas.height = Math.floor(VH * DPR);
    canvas.style.width = VW + 'px';
    canvas.style.height = VH + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // em pé, o mar sobe um pouco e tudo encolhe para caber
    state.tall = VH > VW * 1.15;
    horizon = Math.round(VH * (state.tall ? 0.42 : 0.47));
    state.fit = state.tall ? clamp(VW / VH, 0.42, 0.86) : 1;
    buildStars();
  }

  /* ---------- céu ---------- */
  function drawSky(c) {
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, rgb(c.sky[0]));
    g.addColorStop(0.55, rgb(c.sky[1]));
    g.addColorStop(0.88, rgb(c.sky[2]));
    g.addColorStop(1, rgb(mix(c.sky[2], c.ink, 0.18)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W(), horizon + 1);

    // estrelas, que aparecem e somem com o dia
    if (c.stars > 0.01) {
      state.stars.forEach(s => {
        const tw = 0.4 + 0.6 * Math.sin(state.t * s.s + s.p);
        ctx.globalAlpha = clamp(tw, 0, 1) * 0.85 * c.stars;
        ctx.fillStyle = rgb(c.ink, 0.95);
        ctx.beginPath();
        ctx.arc(s.x * W(), s.y * H(), s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    drawSun(c);

    // bandas de névoa
    for (let i = 0; i < 3; i++) {
      const y = horizon * (0.56 + i * 0.15);
      const h = horizon * (0.1 + i * 0.05);
      const ng = ctx.createLinearGradient(0, y - h, 0, y + h);
      ng.addColorStop(0, rgb(c.ink, 0));
      ng.addColorStop(0.5, rgb(c.ink, (0.03 - i * 0.006) * c.mist * 1.6));
      ng.addColorStop(1, rgb(c.ink, 0));
      ctx.fillStyle = ng;
      ctx.fillRect(0, y - h, W(), h * 2);
    }

    // névoa do horizonte: é ela que costura céu e mar
    const hz = ctx.createLinearGradient(0, horizon - H() * 0.16, 0, horizon + 2);
    hz.addColorStop(0, rgb(c.ink, 0));
    hz.addColorStop(1, rgb(mix(c.sky[2], c.ink, 0.35), 0.30 * c.mist));
    ctx.fillStyle = hz;
    ctx.fillRect(0, horizon - H() * 0.16, W(), H() * 0.16 + 2);
  }

  function drawSun(c) {
    const sun = sunPos();
    const moon = moonPos();
    const low = (p) => clamp(1 - Math.abs(p.y - 0.42) * 3.2, 0, 1);

    // sol
    if (sun.y < 0.50) {
      const r = Math.min(W(), H()) * c.sunR * (1 + low(sun) * 0.55);
      const sx = sun.x * W(), sy = sun.y * H();
      const haloR = Math.min(W(), H()) * 0.30;
      const halo = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, haloR);
      halo.addColorStop(0, rgb(c.sun, c.sunA * 0.55));
      halo.addColorStop(0.25, rgb(c.sun, c.sunA * 0.18));
      halo.addColorStop(1, rgb(c.sun, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W(), horizon);
      const disc = ctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      disc.addColorStop(0, rgb(c.sun, 1));
      disc.addColorStop(0.8, rgb(c.sun, 0.92));
      disc.addColorStop(1, rgb(c.sun, 0));
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // lua: disco frio, com halo curto e manchas
    if (moon.y < 0.50 && c.stars > 0.25) {
      const r = Math.min(W(), H()) * 0.026;
      const mx = moon.x * W(), my = moon.y * H();
      const haloR = Math.min(W(), H()) * 0.16;
      const halo = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, haloR);
      halo.addColorStop(0, `rgba(220,232,246,${0.20 * c.stars})`);
      halo.addColorStop(0.4, `rgba(200,218,240,${0.07 * c.stars})`);
      halo.addColorStop(1, 'rgba(200,218,240,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(mx - haloR, my - haloR, haloR * 2, haloR * 2);
      const disc = ctx.createRadialGradient(mx, my, r * 0.2, mx, my, r);
      disc.addColorStop(0, `rgba(245,248,252,${0.95 * c.stars})`);
      disc.addColorStop(0.85, `rgba(232,240,250,${0.85 * c.stars})`);
      disc.addColorStop(1, `rgba(232,240,250,0)`);
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(mx, my, r * 1.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(160,180,205,${0.20 * c.stars})`;
      [[-0.34,-0.2,0.26],[0.22,0.15,0.19],[-0.05,0.4,0.14]].forEach(([dx,dy,sr]) => {
        ctx.beginPath();
        ctx.arc(mx + dx * r, my + dy * r, sr * r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // um farol apagado, sempre na mesma direção, sempre distante
  // sete ilhotas na névoa, cada uma com uma silhueta própria
  function buildIslands() {
    const n = 8;
    state.islands = [];
    for (let i = 0; i < n; i++) {
      state.islands.push({
        x: 0.10 + ((i * 0.137 + 0.05) % 0.84),
        w: 0.02 + Math.random() * 0.035,
        h: 0.012 + Math.random() * 0.045,
        ph: Math.random() * 6.28,
        sp: 0.6 + Math.random() * 0.8,
        kind: i % 3, // pedra, mato, árvore solitária
        far: 0.55 + Math.random() * 0.45,
      });
    }
  }

  // a maré: sobe e desce duas vezes por dia (0 = baixa, 1 = alta)
  function tideAt() {
    return 0.5 + 0.5 * Math.sin((state.day - 0.1) * Math.PI * 4);
  }

  // a cabana da margem: madeira, lampião aceso e a porta aberta
  function drawCabin(c) {
    const cb = state.cabin;
    if (!cb) return;
    const w = W(), h = H();
    const x = cb.x * w;
    const base = horizon + 1;
    const s0 = Math.min(w, h) * 0.055;

    ctx.save();
    ctx.globalAlpha = clamp(0.55 + c.stars * 0.25, 0, 1);
    // sombra/pontilhado na água
    ctx.fillStyle = 'rgba(6,14,18,0.20)';
    ctx.beginPath();
    ctx.ellipse(x, base + s0 * 0.12, s0 * 1.5, s0 * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // corpo de madeira
    const wood = mix([104, 82, 60], c.ink, 0.32);
    ctx.fillStyle = rgb(wood);
    ctx.beginPath();
    ctx.moveTo(x - s0, base);
    ctx.lineTo(x - s0 * 0.92, base - s0 * 0.95);
    ctx.lineTo(x + s0 * 0.92, base - s0 * 0.95);
    ctx.lineTo(x + s0, base);
    ctx.closePath();
    ctx.fill();

    // telhado inclinado, com beiral
    ctx.fillStyle = rgb(mix([74, 58, 44], c.ink, 0.35));
    ctx.beginPath();
    ctx.moveTo(x - s0 * 1.16, base - s0 * 0.88);
    ctx.lineTo(x - s0 * 0.10, base - s0 * 1.42);
    ctx.lineTo(x + s0 * 1.12, base - s0 * 0.86);
    ctx.lineTo(x + s0 * 0.86, base - s0 * 0.80);
    ctx.lineTo(x - s0 * 0.06, base - s0 * 1.32);
    ctx.lineTo(x - s0 * 0.94, base - s0 * 0.84);
    ctx.closePath();
    ctx.fill();

    // porta aberta: um retângulo escuro com a luz de dentro
    const doorW = s0 * 0.42;
    const doorH = s0 * 0.62;
    ctx.fillStyle = 'rgba(10,14,18,0.86)';
    ctx.fillRect(x - doorW * 1.5, base - doorH, doorW, doorH);
    const inside = ctx.createLinearGradient(x - doorW * 1.5, base, x - doorW * 0.5, base - doorH);
    inside.addColorStop(0, 'rgba(255,196,120,0.55)');
    inside.addColorStop(1, 'rgba(255,170,96,0.06)');
    ctx.fillStyle = inside;
    ctx.fillRect(x - doorW * 1.5, base - doorH, doorW, doorH);

    // janela quadrada, acesa
    ctx.fillStyle = 'rgba(255,206,140,0.78)';
    ctx.fillRect(x + s0 * 0.30, base - s0 * 0.72, s0 * 0.26, s0 * 0.24);
    ctx.strokeStyle = rgb(c.ink, 0.5);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + s0 * 0.30, base - s0 * 0.72, s0 * 0.26, s0 * 0.24);
    ctx.beginPath();
    ctx.moveTo(x + s0 * 0.43, base - s0 * 0.72);
    ctx.lineTo(x + s0 * 0.43, base - s0 * 0.48);
    ctx.stroke();

    // lampião pendurado ao lado da porta
    const lx = x - s0 * 1.72, ly = base - s0 * 0.80;
    ctx.strokeStyle = rgb(c.ink, 0.6);
    ctx.beginPath(); ctx.moveTo(lx, ly - s0 * 0.16); ctx.lineTo(lx, ly); ctx.stroke();
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, s0 * 1.5);
    halo.addColorStop(0, 'rgba(255,198,120,0.34)');
    halo.addColorStop(1, 'rgba(255,198,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lx, ly, s0 * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,150,0.95)';
    ctx.beginPath(); ctx.arc(lx, ly, s0 * 0.06, 0, Math.PI * 2); ctx.fill();

    // a palavra que a capivara escreveu na areia, na noite anterior
    if (state.sandWord) {
      const sx = x + s0 * 1.9, sy = base + s0 * 0.30;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = rgb(mix([226, 214, 186], c.ink, 0.30));
      ctx.font = `italic ${Math.max(8, s0 * 0.20)}px "Georgia", serif`;
      ctx.textAlign = 'left';
      ctx.fillText(state.sandWord, sx, sy);
      ctx.restore();
    }

    // caminho de tábuas até a água
    ctx.strokeStyle = rgb(mix([96, 82, 66], c.ink, 0.4), 0.7);
    ctx.lineWidth = Math.max(1, s0 * 0.045);
    ctx.beginPath();
    ctx.moveTo(x - s0 * 0.6, base + s0 * 0.02);
    ctx.lineTo(x - s0 * 1.1, base + s0 * 0.16);
    ctx.stroke();
    ctx.restore();
  }

  function drawIslands(c) {
    const fog = clamp(c.mist, 0, 1);
    const tide = tideAt();
    // a ilha 9 só existe na maré baixa
    if (!state.islands.find(i => i.tidal)) {
      state.islands.push({ x: 0.47, w: 0.030, h: 0.030, kind: 2, far: 0.9, tidal: true, ph: 1.1, sp: 1 });
    }
    state.islands.forEach((is, i) => {
      const x = is.x * W();
      const base = horizon + 1;
      const w = is.w * W();
      let h = is.h * H();
      const depthFade = 0.30 + (1 - is.far) * 0.35;
      if (is.tidal) {
        // só aparece quando a maré está baixa; afunda sem alarde
        const show = clamp((0.42 - tide) / 0.24, 0, 1);
        if (show <= 0.01) return;
        h *= show;
      }
      const tone = mix(mix(c.sky[2], c.ink, 0.18), c.sky[1], 0.5);
      ctx.save();
      ctx.globalAlpha = clamp(depthFade * (1 - fog * 0.35), 0, 1);
      ctx.fillStyle = rgb(tone, 0.9);
      // a ilha, uma corcova achatada
      ctx.beginPath();
      ctx.moveTo(x - w, base);
      ctx.quadraticCurveTo(x - w * 0.3, base - h, x + w * 0.1, base - h * 0.92);
      ctx.quadraticCurveTo(x + w * 0.7, base - h * 0.7, x + w, base);
      ctx.closePath();
      ctx.fill();
      // vegetação: dois ou três tufos
      if (is.kind !== 0) {
        for (let k = 0; k < 2 + is.kind; k++) {
          const tx = x + (k - 1) * w * 0.22;
          const th = h * (0.35 + (k % 2) * 0.2);
          ctx.beginPath();
          ctx.ellipse(tx, base - h * 0.9 - th * 0.3, w * 0.07, th * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // reflexo
      ctx.globalAlpha = clamp(0.10 * depthFade, 0, 1);
      ctx.beginPath();
      ctx.ellipse(x, base + 3, w * 0.85, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // os quatro bichos das ilhas: silhuetas fortes, um gesto cada
  function drawCritters(c) {
    const list = state.critters;
    if (!list || !list.length) return;
    const tone = mix(mix([16, 22, 26], c.ink, 0.06), c.glow, 0.10);
    const rim = mix(c.ink, c.glow, 0.55);

    list.forEach(cr => {
      const x = (cr.x != null ? cr.x : 0.5) * W();
      const base = horizon + 3;
      const u = Math.min(W(), H()) * 0.0019 * (cr.scale || 1); // unidade de desenho
      const t = state.t + (cr.ph || 0);

      ctx.save();
      ctx.translate(x, base);
      ctx.globalAlpha = clamp(cr.alpha == null ? 1 : cr.alpha, 0, 1);

      if (!cr.awake) {
        // dormindo: só um vulto baixinho e a respiração
        const br = Math.sin(t * 0.8) * 0.4 + 0.6;
        ctx.fillStyle = rgb(tone, 0.55);
        ctx.beginPath();
        ctx.ellipse(0, -u * 2, u * 9, u * (3 + br), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = rgb(rim);
        ctx.beginPath(); ctx.arc(u * 7, -u * 5, u * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      if (cr.kind === 'castor') {
        // corpo redondo + rabo largo batendo na pedra
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(-u * 2, -u * 8, u * 9, u * 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 4, -u * 15, u * 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(u * 8, -u * 14, u * 3.4, u * 2.4, 0, 0, Math.PI * 2); ctx.fill();
        // orelhas
        ctx.beginPath(); ctx.arc(u * 2.4, -u * 19, u * 1.6, 0, Math.PI * 2); ctx.fill();
        // rabo
        const wag = Math.sin(t * 2.2) * u * 1.2;
        ctx.beginPath();
        ctx.ellipse(-u * 12, -u * 2 + wag * 0.3, u * 6, u * 2.2, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // olho
        ctx.fillStyle = rgb(rim, 0.9);
        ctx.beginPath(); ctx.arc(u * 6, -u * 16, u * 0.9, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'garca') {
        // pernas finas, corpo compacto, pescoço comprido imóvel
        ctx.strokeStyle = rgb(tone); ctx.lineWidth = u * 1.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-u * 1, 0); ctx.lineTo(-u * 1, -u * 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(u * 2, 0); ctx.lineTo(u * 2, -u * 12); ctx.stroke();
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(0, -u * 16, u * 7, u * 5, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(u * 3, -u * 19);
        ctx.quadraticCurveTo(u * 9, -u * 26, u * 6, -u * 33);
        ctx.lineTo(u * 8, -u * 33);
        ctx.quadraticCurveTo(u * 12, -u * 25, u * 6, -u * 18);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 8.4, -u * 34.5, u * 2.4, 0, Math.PI * 2); ctx.fill();
        // bico
        ctx.beginPath();
        ctx.moveTo(u * 10.4, -u * 34.6);
        ctx.lineTo(u * 17, -u * 33.4);
        ctx.lineTo(u * 10.2, -u * 32.6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.9);
        ctx.beginPath(); ctx.arc(u * 9, -u * 35, u * 0.7, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'sapo') {
        // redondo, agachado, olhos grandes, papo pulsando
        const puff = 1 + Math.sin(t * 3.2) * 0.08;
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(0, -u * 5, u * 8 * puff, u * 5 * puff, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(u * 5, -u * 9, u * 4.4, u * 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 4, -u * 12, u * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 8, -u * 11.6, u * 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.95);
        ctx.beginPath(); ctx.arc(u * 4, -u * 12.2, u * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(u * 8, -u * 11.8, u * 0.85, 0, Math.PI * 2); ctx.fill();
        // patas
        ctx.fillStyle = rgb(tone);
        ctx.beginPath(); ctx.ellipse(-u * 6, -u * 1, u * 3, u * 1.6, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(u * 5, -u * 1, u * 3, u * 1.6, 0.2, 0, Math.PI * 2); ctx.fill();
      }

      if (cr.kind === 'tartaruga') {
        // casco como um seixo grande, pescoço saindo devagar
        ctx.fillStyle = rgb(tone);
        ctx.beginPath();
        ctx.ellipse(0, -u * 5, u * 11, u * 5.4, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, -u * 4.4, u * 11, u * 1.5, 0, 0, Math.PI * 2); ctx.fill();
        // pescoço e cabeça
        const nod = Math.sin(t * 0.9) * u * 0.8;
        ctx.strokeStyle = rgb(tone); ctx.lineWidth = u * 2.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(u * 9, -u * 6);
        ctx.quadraticCurveTo(u * 15, -u * 9 + nod, u * 17, -u * 12 + nod);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(u * 17.4, -u * 12.6 + nod, u * 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(rim, 0.85);
        ctx.beginPath(); ctx.arc(u * 18, -u * 13.2 + nod, u * 0.8, 0, Math.PI * 2); ctx.fill();
        // rachaduras do casco
        ctx.strokeStyle = rgb(tone, 0.5); ctx.lineWidth = u * 0.5;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * u * 3.4, -u * 9.6);
          ctx.quadraticCurveTo(i * u * 3.6 + 1, -u * 6, i * u * 3.2, -u * 3);
          ctx.stroke();
        }
      }

      ctx.restore();
    });
  }

  function drawLighthouse(c) {
    const x = W() * 0.19;
    const base = horizon + 2;
    const h = Math.min(W(), H()) * 0.075;
    const wdt = h * 0.16;
    const fog = clamp(c.mist * 0.85, 0.15, 0.85);
    const tone = mix(mix(c.sky[2], c.ink, 0.25), c.sky[1], 0.35);

    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - fog * 0.45);
    ctx.fillStyle = rgb(tone, 0.85);
    // ilhota
    ctx.beginPath();
    ctx.ellipse(x, base, wdt * 3.1, h * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    // torre, afinando para cima
    ctx.beginPath();
    ctx.moveTo(x - wdt * 0.9, base);
    ctx.lineTo(x - wdt * 0.5, base - h);
    ctx.lineTo(x + wdt * 0.5, base - h);
    ctx.lineTo(x + wdt * 0.9, base);
    ctx.closePath();
    ctx.fill();
    // casa do lampião
    ctx.fillRect(x - wdt * 0.62, base - h - h * 0.16, wdt * 1.24, h * 0.16);
    // telhado
    ctx.beginPath();
    ctx.moveTo(x - wdt * 0.75, base - h - h * 0.16);
    ctx.lineTo(x, base - h - h * 0.34);
    ctx.lineTo(x + wdt * 0.75, base - h - h * 0.16);
    ctx.closePath();
    ctx.fill();

    // o vidro do farol: apagado, mas com um resto de brilho
    const lit = state.beacon || 0;
    ctx.globalAlpha = clamp(0.30 * (1 - fog * 0.4) + lit * 0.9, 0, 1);
    ctx.fillStyle = rgb(mix(c.ink, [255, 226, 170], 0.55 + lit * 0.45));
    ctx.fillRect(x - wdt * 0.22, base - h - h * 0.12, wdt * 0.44, h * 0.09);

    // quando acende: um facho girando devagar e um halo enorme
    if (lit > 0.01) {
      const lampY = base - h - h * 0.075;
      const glow = ctx.createRadialGradient(x, lampY, 0, x, lampY, Math.min(W(), H()) * 0.34);
      glow.addColorStop(0, `rgba(255,232,182,${0.55 * lit})`);
      glow.addColorStop(0.18, `rgba(255,214,150,${0.16 * lit})`);
      glow.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - W() * 0.4, lampY - H() * 0.4, W() * 0.8, H() * 0.8);

      // facho: um cone que varre o mar
      const ang = -Math.PI * 0.5 + Math.sin(state.wave * 0.7) * 0.55;
      ctx.save();
      ctx.translate(x, lampY);
      ctx.rotate(ang);
      const beam = ctx.createLinearGradient(0, 0, W() * 0.5, 0);
      beam.addColorStop(0, `rgba(255,236,196,${0.26 * lit})`);
      beam.addColorStop(1, 'rgba(255,236,196,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W() * 0.5, -H() * 0.09);
      ctx.lineTo(W() * 0.5, H() * 0.09);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // reflexo trêmulo do farol na água
    ctx.globalAlpha = 0.12 * (1 - fog * 0.5);
    for (let i = 0; i < 6; i++) {
      const yy = base + 4 + i * h * 0.11;
      const ww = wdt * (1.5 + i * 0.5) * (0.6 + 0.4 * Math.sin(state.t * 1.1 + i));
      ctx.fillRect(x - ww / 2, yy, ww, 1);
    }
    ctx.restore();
  }

  /* ---------- água ---------- */
  function drawWater(c) {
    const w = W(), h = H(), depth = h - horizon;
    const depthInfo = waterMood();

    const g = ctx.createLinearGradient(0, horizon, 0, h);
    g.addColorStop(0, rgb(mix(c.sea[1], c.ink, 0.30)));
    g.addColorStop(0.09, rgb(c.sea[1]));
    g.addColorStop(0.42, rgb(mix(c.sea[0], c.ink, 0.10 * depthInfo.clarity)));
    g.addColorStop(1, rgb(mix(c.sea[2], [0, 0, 0], 0.22 + depthInfo.depth * 0.16)));
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, w, depth);

    drawReflections(c);

    // cristas
    const crests = 64;
    for (let i = 0; i < crests; i++) {
      const k = i / crests;
      const persp = Math.pow(k, 1.75);
      const y = horizon + persp * depth * 0.97 + 4 + rand(-1, 1) * lerp(0.4, 7, persp);
      const len = lerp(12, 150, persp) * rand(0.3, 1.05);
      const thick = lerp(0.45, 1.7, persp);
      const drift = (state.t * lerp(3, 14, persp) * windAt() + i * 173) % (w + len) - len;
      const bob = Math.sin(state.t * lerp(0.5, 1.1, persp) + i * 1.9) * lerp(0.4, 2.6, persp);
      const a = lerp(0.09, 0.22, persp) * (0.35 + 0.65 * Math.sin(i * 2.7 + state.t * 0.6));
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.strokeStyle = rgb(c.ink);
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(drift, y + bob);
      ctx.quadraticCurveTo(drift + len * 0.5, y + bob - thick * 1.8, drift + len, y + bob);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // ondulação larga
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) / 6;
      const y = horizon + Math.pow(k, 1.35) * depth * 0.9;
      const hgt = lerp(10, 46, k);
      const gg = ctx.createLinearGradient(0, y - hgt, 0, y + hgt);
      gg.addColorStop(0, i % 2 ? rgb(c.ink, 0) : 'rgba(0,0,0,0)');
      gg.addColorStop(0.5, i % 2 ? rgb(c.ink, 0.035 * k) : `rgba(0,0,0,${0.10 * k})`);
      gg.addColorStop(1, i % 2 ? rgb(c.ink, 0) : 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, y - hgt, w, hgt * 2);
    }

    // quando o sol se aproxima do horizonte, uma linha de fogo se acende nele
    const sunset = Math.max(0, 1 - Math.abs(((state.day - 0.76) + 1) % 1) * 9);
    if (sunset > 0.02) {
      const sy = horizon - 2;
      const warm = mix([255, 226, 180], [255, 138, 96], sunset);
      const sg = ctx.createLinearGradient(0, sy - 26, 0, sy + 8);
      sg.addColorStop(0, rgb(warm, 0));
      sg.addColorStop(0.55, rgb(warm, 0.16 * sunset));
      sg.addColorStop(1, rgb(warm, 0));
      ctx.fillStyle = sg;
      ctx.fillRect(0, sy - 26, w, 34);
      // fio duro no meio, que só o pôr do sol tem
      ctx.globalAlpha = 0.30 * sunset;
      ctx.fillStyle = rgb(warm);
      ctx.fillRect(0, sy - 0.5, w, 1.1);
      ctx.globalAlpha = 1;
    }

    const hh = (state.day * 24) % 24;

    // primeira luz: névoa baixa rolando na superfície
    if (hh > 4.4 && hh < 6.8) {
      const k = 1 - Math.abs(hh - 5.6) / 1.4;
      for (let i = 0; i < 4; i++) {
        const y = horizon + depth * (0.04 + i * 0.05);
        const g = ctx.createLinearGradient(0, y - 12, 0, y + 12);
        g.addColorStop(0, rgb(c.ink, 0));
        g.addColorStop(0.5, rgb(c.ink, 0.10 * clamp(k, 0, 1)));
        g.addColorStop(1, rgb(c.ink, 0));
        ctx.fillStyle = g;
        const drift = Math.sin(state.wave * 0.25 + i) * 30;
        ctx.fillRect(drift, y - 12, w, 24);
      }
    }

    // noite: estrelas refletidas e bioluminescência fraca
    if (hh > 20 || hh < 4.2) {
      const k = hh > 20 ? 1 : clamp(1 - hh / 4.2, 0, 1);
      ctx.globalAlpha = 0.5 * k;
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 137.5) % 1) * w;
        const sy = horizon + ((i * 61.7) % 1) * depth * 0.55;
        ctx.fillStyle = rgb(c.ink, 0.25 + 0.25 * Math.sin(state.wave * 2 + i));
        ctx.fillRect(sx, sy, 1.1, 1.1);
      }
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 91.3 + state.wave * 4) % 1) * w;
        const by = horizon + ((i * 43.1) % 1) * depth * 0.8;
        ctx.globalAlpha = 0.10 * k * (0.4 + 0.6 * Math.sin(state.wave * 1.4 + i * 2));
        ctx.fillStyle = '#8fe0d4';
        ctx.beginPath(); ctx.arc(bx, by, 2.2 + Math.sin(state.wave + i) * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // profundidade de campo: o mar se dissolve em névoa perto do horizonte
    const dof = ctx.createLinearGradient(0, horizon - 6, 0, horizon + depth * 0.30);
    dof.addColorStop(0, rgb(mix(c.sky[2], c.ink, 0.40), 0.30 * c.mist));
    dof.addColorStop(0.35, rgb(mix(c.sky[2], c.ink, 0.35), 0.11 * c.mist));
    dof.addColorStop(1, rgb(c.ink, 0));
    ctx.fillStyle = dof;
    ctx.fillRect(0, horizon - 6, w, depth * 0.30);

    // horizonte costurado
    const edge = ctx.createLinearGradient(0, horizon - 2, 0, horizon + depth * 0.09);
    edge.addColorStop(0, rgb(mix(c.sea[1], c.ink, 0.45), 0.18 * (0.5 + c.mist)));
    edge.addColorStop(0.3, rgb(mix(c.sea[1], c.ink, 0.3), 0.09 * (0.5 + c.mist)));
    edge.addColorStop(1, rgb(c.ink, 0));
    ctx.fillStyle = edge;
    ctx.fillRect(0, horizon - 2, w, depth * 0.09);
  }

  // espuma na proa e rastro atrás do barco
  function drawWake(c) {
    const w = W(), hh = H();
    const scale = clamp(Math.min(w, hh) / 620, 0.72, 1.9);
    const moving = Math.abs(state.boatTarget - state.boatX) > 0.004;
    const cx = state.boatX * w;
    const y = horizon + 16;

    // espuma na proa
    if (moving) {
      const t = state.wave;
      for (let i = 0; i < 5; i++) {
        const a = 0.18 * (0.4 + 0.6 * Math.sin(t * 3 + i));
        ctx.globalAlpha = a;
        ctx.fillStyle = rgb(c.ink);
        ctx.beginPath();
        ctx.ellipse(cx - 54 * scale + i * 4 * scale, y + Math.sin(t * 4 + i) * 1.5,
          (5 - i) * 1.6 * scale, 1.6 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // registra o rastro
      if (!state._wakeT || state.wave - state._wakeT > 0.16) {
        state._wakeT = state.wave;
        state.wake.push({ x: cx - 50 * scale, y: y + rand(-2, 3), r: rand(2, 5) * scale, age: 0, a: 1 });
        if (state.wake.length > 90) state.wake.shift();
      }
    }
    ctx.globalAlpha = 1;

    // rastro antigo
    state.wake.forEach(wk => {
      ctx.globalAlpha = wk.a * 0.16;
      ctx.fillStyle = rgb(c.ink);
      ctx.beginPath();
      ctx.ellipse(wk.x, wk.y, wk.r * (1 + wk.age * 0.5), wk.r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawReflections(c) {
    const w = W(), h = H(), depth = h - horizon;
    const body = lightBody();
    const mx = body.p.x * w;

    // coluna de luz do sol/lua na água
    for (let i = 0; i < 26; i++) {
      const k = Math.pow((i + Math.random() * 0.8) / 26, 1.25);
      const y = horizon + 3 + k * depth * 0.82 + rand(-2, 2);
      const spread = lerp(0.010, 0.155, k) * w;
      const shimmer = 0.5 + 0.5 * Math.sin(state.t * (0.7 + k) + i * 2.3);
      const wobble = Math.sin(state.t * 0.45 + i * 0.9) * spread * (0.2 + k * 0.5);
      const base = body.isSun ? c.glowA * 2.2 : (0.22 * c.stars);
      const alpha = (0.05 + shimmer * 0.16) * (1 - k * 0.55) * base * (0.55 + Math.random() * 0.45);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = rgb(c.glow);
      ctx.beginPath();
      ctx.ellipse(mx + wobble + rand(-1, 1) * spread * 0.2, y,
        spread * (0.18 + shimmer * 0.55), lerp(0.7, 3.1, k), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- barco ---------- */
  function drawBoat(c) {
    const w = W(), h = H();
    const scale = state.tall ? clamp(w / 520, 0.72, 1.5) : clamp(Math.min(w, h) / 620, 0.72, 1.9);
    const bx = state.boatX * w;
    const swell = Math.sin(state.t * 0.55) * 1.6 + Math.sin(state.t * 1.17 + 1.3) * 0.7;
    const by = horizon + 10 + swell * 2.6 + (state.nibble * -2.2) + (state.weightK || 0) * 3.4;
    const tug = state.weightK; // 0..1 — o quanto o peixe está puxando agora
    const tilt = Math.sin(state.t * 0.55 + 1.1) * 0.026 + Math.sin(state.t * 1.31) * 0.008 + tug * 0.10;
    const byTug = tug * 3.4;
    const night = clamp(1 - c.stars, 0.25, 1);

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

    ctx.strokeStyle = rgb(c.ink, 0.38);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(8, -74);
    ctx.stroke();

    // o que as missões deixaram no barco, e fica
    const up = state.boatUpgrades || {};
    if (up.toldo) {
      ctx.strokeStyle = rgb(c.ink, 0.42);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-30, -26); ctx.lineTo(-30, -54);
      ctx.moveTo(-6, -24); ctx.lineTo(-6, -52);
      ctx.stroke();
      ctx.fillStyle = rgb(mix([156, 140, 112], c.ink, 0.28), 0.9);
      ctx.beginPath();
      ctx.moveTo(-34, -54);
      ctx.quadraticCurveTo(-16, -62, -2, -52);
      ctx.quadraticCurveTo(-16, -48, -34, -50);
      ctx.fill();
    }
    if (up.banco) {
      ctx.fillStyle = rgb(mix([146, 116, 82], c.ink, 0.24));
      ctx.fillRect(-24, -22, 26, 3.4);
      ctx.fillStyle = rgb(mix([120, 94, 66], c.ink, 0.28));
      ctx.fillRect(-22, -19, 2.4, 9);
      ctx.fillRect(-3, -19, 2.4, 9);
    }
    if (up.rede) {
      ctx.strokeStyle = rgb(c.ink, 0.26);
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(26, -14 - i * 3);
        ctx.quadraticCurveTo(40, -8 - i * 3, 52, -16 - i * 2);
        ctx.stroke();
      }
    }
    if (up.sino) {
      const sway = Math.sin(state.t * 2.4) * 2.4;
      ctx.strokeStyle = rgb(c.ink, 0.45);
      ctx.beginPath(); ctx.moveTo(8, -74); ctx.lineTo(8 + sway, -80); ctx.stroke();
      ctx.fillStyle = rgb(mix([210, 190, 140], c.ink, 0.25));
      ctx.beginPath(); ctx.arc(8 + sway, -83, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    if (up.lampiao) {
      const lg = ctx.createRadialGradient(30, -12, 0, 30, -12, 34);
      lg.addColorStop(0, 'rgba(255,200,130,0.45)');
      lg.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(30, -12, 34, 0, Math.PI * 2); ctx.fill();
    }

    // quatro estações ao longo de muitos dias de mar (8 dias cada)
    const season = Math.sin(((state.dayTotal || 0) + state.day) * Math.PI * 0.25);
    const cold = clamp(-season, 0, 1);
    if (cold > 0.05) {
      // lona sobre a popa, amarrada com corda
      ctx.fillStyle = rgb(mix([150, 138, 116], c.ink, 0.30), 0.75 * cold);
      ctx.beginPath();
      ctx.moveTo(-34, -26);
      ctx.quadraticCurveTo(-14, -50, 6, -30);
      ctx.quadraticCurveTo(-12, -22, -34, -26);
      ctx.fill();
      ctx.strokeStyle = rgb(c.ink, 0.30 * cold);
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-32 + i * 12, -27);
        ctx.lineTo(-28 + i * 12, -38);
        ctx.stroke();
      }
    }

    const billow = Math.sin(state.t * 0.7) * 4;
    const sail = ctx.createLinearGradient(10, -74, 58, -6);
    sail.addColorStop(0, rgb(c.ink, 0.34));
    sail.addColorStop(0.6, rgb(c.ink, 0.14));
    sail.addColorStop(1, rgb(c.ink, 0.05));
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(10, -74);
    ctx.bezierCurveTo(42 + billow, -62, 56 + billow, -32, 58 + billow, -7);
    ctx.quadraticCurveTo(32, -11, 10, -5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgb(c.ink, 0.12);
    ctx.beginPath();
    ctx.moveTo(6, -40);
    ctx.quadraticCurveTo(-30, -26, -36, -8);
    ctx.quadraticCurveTo(-14, -12, 6, -8);
    ctx.closePath();
    ctx.fill();

    // quando o jogo controla a boia, a cena não desenha a dela
    if (!state.bobber) {
      const lineLen = 26 + state.lineDown * 40;
      const sway = Math.sin(state.t * 0.8) * (2 + state.nibble * 5);
      ctx.strokeStyle = rgb(c.ink, 0.45);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(46, -26);
      ctx.quadraticCurveTo(54 + sway * 0.5, -26 + lineLen * 0.45, 52 + sway, -26 + lineLen);
      ctx.stroke();
      ctx.fillStyle = rgb(c.glow);
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(52 + sway, -26 + lineLen, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    /* ---- a capivara pescadora, de perfil, virada para o mar ---- */
    const fur = mix([74, 55, 44], c.ink, 0.12);
    const furMid = mix([54, 39, 31], c.ink, 0.08);
    const furDark = mix([32, 23, 18], c.ink, 0.05);
    const rim = mix(c.ink, c.glow, 0.45);

    // rabo atras, minimo
    ctx.fillStyle = rgb(furDark);
    ctx.beginPath();
    ctx.ellipse(-31, -14, 3.4, 2.4, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // corpo sentado: volume de pão, um pouco inclinado
    const body = ctx.createLinearGradient(-34, -32, -6, -6);
    body.addColorStop(0, rgb(mix(fur, c.ink, 0.18)));
    body.addColorStop(0.55, rgb(fur));
    body.addColorStop(1, rgb(furDark));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(-18, -17, 15, 13.5, -0.10, 0, Math.PI * 2);
    ctx.fill();

    // contraluz no dorso
    ctx.strokeStyle = rgb(rim, 0.32);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-18, -17, 15, 13.5, -0.10, Math.PI * 1.12, Math.PI * 1.92);
    ctx.stroke();

    // pescocinho: liga corpo e cabeca
    ctx.fillStyle = rgb(furMid);
    ctx.beginPath();
    ctx.ellipse(-8, -27, 7, 8.5, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // cabeca: focinho comprido e quadrado da capivara
    ctx.fillStyle = rgb(fur);
    ctx.beginPath();
    ctx.ellipse(-1.5, -33, 11, 8.4, -0.06, 0, Math.PI * 2);
    ctx.fill();
    // ponta do focinho mais clara e achatada
    ctx.fillStyle = rgb(mix(fur, c.ink, 0.22));
    ctx.beginPath();
    ctx.ellipse(6.6, -31.4, 5.2, 4.6, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // narinas
    ctx.fillStyle = rgb(furDark, 0.9);
    ctx.beginPath(); ctx.ellipse(9.4, -32.6, 1.05, 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7.4, -31.4, 1.0, 0.75, 0, 0, Math.PI * 2); ctx.fill();

    // orelhas redondas: a de trás se mexe primeiro quando algo acontece
    const ear = state.nibble * 1.0 + state.ear * 0.8;
    const earTilt = Math.sin(state.t * 9) * 0.10 * ear;
    ctx.fillStyle = rgb(furDark);
    ctx.save();
    ctx.translate(-8.6, -39.4);
    ctx.rotate(-0.15 + earTilt - ear * 0.18);
    ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 2.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(-4.2, -39.6);
    ctx.rotate(0.05 + earTilt * 0.6 - ear * 0.10);
    ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 2.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // interior da orelha, quente
    if (ear > 0.1) {
      ctx.fillStyle = rgb(mix([120, 80, 66], c.ink, 0.15), 0.55 * Math.min(1, ear));
      ctx.beginPath();
      ctx.ellipse(-4.4, -39.8, 1.2, 1.4, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // olho: fechado, tranquilo
    ctx.strokeStyle = rgb(furDark);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-2.4, -35.6, 1.5, Math.PI * 0.12, Math.PI * 0.92);
    ctx.stroke();

    // chapeu de palha: escorrega um milimetro de vez em quando e volta
    const slipCycle = (state.t % 14) / 14;
    const slip = slipCycle > 0.82 ? Math.sin((slipCycle - 0.82) / 0.18 * Math.PI) * 0.9 : 0;
    ctx.save();
    ctx.translate(0, slip);
    const straw = mix([168, 142, 98], c.ink, 0.16);
    ctx.fillStyle = rgb(straw, 0.96);
    ctx.beginPath();
    ctx.ellipse(-4.5, -41.6, 11.5, 2.5, -0.10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-5.6, -44.2, 5.8, 3.8, -0.08, Math.PI, Math.PI * 2);
    ctx.fill();
    // fita do chapeu
    ctx.strokeStyle = rgb(furDark, 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10.4, -43.0);
    ctx.quadraticCurveTo(-5.6, -41.4, -0.4, -43.2);
    ctx.stroke();

    // bracinho curto segurando a vara
    ctx.strokeStyle = rgb(furMid);
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(20, -27 - state.weightK * 4, 44, -26 + state.weightK * 7);
    ctx.stroke();
    ctx.restore();

    // a vara dobra em arco quando o peixe é grande
    const bend = state.weightK;
    if (bend > 0.01) {
      ctx.strokeStyle = rgb(mix([150, 126, 86], c.ink, 0.25), 0.9);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8, -21);
      ctx.quadraticCurveTo(30, -28 + bend * 6, 50, -24 + bend * 16);
      ctx.stroke();
    }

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

    ctx.strokeStyle = rgb(c.ink, 0.28);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-58, -6);
    ctx.quadraticCurveTo(-2, -1, 60, -8);
    ctx.stroke();

    // lampião da proa: acende com o item do castor e varre as sombras
    if (state.lampK > 0.01) {
      const lx = 52, ly = -16;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 120);
      g.addColorStop(0, `rgba(255,226,170,${0.55 * state.lampK})`);
      g.addColorStop(0.25, `rgba(255,206,140,${0.18 * state.lampK})`);
      g.addColorStop(1, 'rgba(255,206,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 120, 0, Math.PI * 2); ctx.fill();
      // corpo do lampião
      ctx.fillStyle = 'rgba(12,18,22,0.9)';
      ctx.fillRect(lx - 2.6, ly - 1, 5.2, 7);
      ctx.fillStyle = `rgba(255,232,186,${0.95 * state.lampK})`;
      ctx.beginPath(); ctx.arc(lx, ly - 1.6, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    // lanterninha só acende quando escurece
    if (night > 0.45) {
      const lg = ctx.createRadialGradient(-2, -34, 0, -2, -34, 46);
      lg.addColorStop(0, `rgba(255,214,150,${0.42 * night})`);
      lg.addColorStop(0.4, `rgba(255,196,120,${0.10 * night})`);
      lg.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(-2, -34, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,215,154,${night})`;
      ctx.beginPath();
      ctx.arc(-2, -34, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (state.lampK > 0.01) {
      for (let i = 0; i < 6; i++) {
        const yy = by + (12 + i * 10) * scale;
        const wid = (26 + i * 10) * scale * (0.7 + 0.3 * Math.sin(state.t * 1.2 + i));
        ctx.globalAlpha = 0.16 * (1 - i / 7) * state.lampK;
        ctx.fillStyle = '#ffdca8';
        ctx.beginPath();
        ctx.ellipse(bx + 30 * scale + Math.sin(state.t * 0.7 + i) * 6 * scale, yy, wid, 1.4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 5; i++) {
      const yy = by + (14 + i * 9) * scale;
      const wid = (18 + i * 7) * scale * (0.6 + 0.4 * Math.sin(state.t * 1.6 + i));
      ctx.globalAlpha = 0.13 * (1 - i / 6) * night;
      ctx.fillStyle = '#ffcf92';
      ctx.beginPath();
      ctx.ellipse(bx + 4 * scale + Math.sin(state.t * 0.9 + i) * 5 * scale, yy, wid, 1.1 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- vida ---------- */
  function drawLights(c) {
    state.lights.forEach(l => {
      const flick = 0.72 + 0.28 * Math.sin(state.t * l.s + l.ph);
      const grd = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      grd.addColorStop(0, rgb(c.ink, 0.42 * flick));
      grd.addColorStop(0.45, rgb(c.glow, 0.10 * flick));
      grd.addColorStop(1, rgb(c.ink, 0));
      ctx.globalAlpha = l.a * clamp(c.stars + 0.25, 0, 1);
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // o grande peixe do pôr do sol: uma sombra enorme, lenta, no horizonte
  function drawLeviathan(c) {
    if (!state.lev) {
      // nasce perto do pôr do sol (18h = 0.75) e some sozinho
      const near = Math.abs(((state.day - 0.76) + 1) % 1);
      if (near < 0.02 && Math.random() < 0.004) {
        state.lev = { x: -0.2, y: 0, ph: rand(0, 6), life: 0, dir: Math.random() > 0.5 ? 1 : -1 };
      }
      return;
    }
    const L = state.lev;
    L.life += 0.016;
    L.x += L.dir * 0.0016;
    if (L.life > 26 || L.x > 1.3 || L.x < -0.3) { state.lev = null; return; }
    const fade = Math.min(1, L.life / 5) * Math.min(1, (26 - L.life) / 5);
    const y = horizon - H() * 0.006 + Math.sin(L.life * 0.6) * 3;
    const x = L.x * W();
    const size = Math.min(W(), H()) * 0.10;

    ctx.save();
    ctx.globalAlpha = 0.22 * fade;
    ctx.fillStyle = rgb(mix(c.ink, c.glow, 0.4));
    // corpo em três arcos, como uma corcova saindo da água
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x + i * size * 0.55, y, size * (0.55 - i * 0.1), size * (0.16 - i * 0.03), 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    // cauda
    ctx.beginPath();
    ctx.moveTo(x - size * 0.1, y);
    ctx.quadraticCurveTo(x - size * 0.7, y - size * 0.55, x - size * 1.05, y - size * 0.1);
    ctx.quadraticCurveTo(x - size * 0.6, y - size * 0.12, x - size * 0.1, y);
    ctx.fill();
    // respingo
    ctx.globalAlpha = 0.10 * fade;
    ctx.beginPath();
    ctx.ellipse(x + size * 0.4, y + 4, size * 1.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // sombras de peixes que passam fundo: só o lampião as revela
  // um bando atravessa o céu: quando passa, o mundo inteiro fica quieto
  function drawFlock(c) {
    const fl = state.flock;
    if (!fl) return;
    fl.t += 0.016;
    if (fl.t > fl.dur) { state.flock = null; return; }
    const k = fl.t / fl.dur;
    const fade = Math.min(1, k * 6) * Math.min(1, (1 - k) * 6);
    const baseX = (fl.dir > 0 ? -0.1 + k * 1.2 : 1.1 - k * 1.2) * W();
    const baseY = fl.y * H();

    ctx.save();
    ctx.globalAlpha = 0.55 * fade;
    ctx.strokeStyle = rgb(mix(c.ink, [10, 16, 20], 0.55));
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    fl.birds.forEach((b, i) => {
      const x = baseX + b.dx * W() * 0.05 + Math.sin(state.t * 0.8 + i) * 3;
      const y = baseY + b.dy * H() * 0.05 + Math.cos(state.t * 0.6 + i * 1.3) * 2.5;
      const flap = Math.sin(state.t * 5 + i * 1.7) * 3.2;
      const sz = 4.5 + b.sz * 3;
      ctx.beginPath();
      ctx.moveTo(x - sz, y + flap * 0.4);
      ctx.quadraticCurveTo(x - sz * 0.4, y - sz * 0.5 - flap * 0.4, x, y);
      ctx.quadraticCurveTo(x + sz * 0.4, y - sz * 0.5 - flap * 0.4, x + sz, y + flap * 0.4);
      ctx.stroke();
    });
    ctx.restore();
  }

  // o facho do farol: 8 s de água transparente, e você vê os peixes lá embaixo
  function drawBeamReveal(c) {
    const k = state.beacon;
    if (k < 0.02) return;
    const w = W(), h = H();
    const alvo = state.revealPoint ? state.revealPoint.x : state.boatX;
    const bx = alvo * w;
    const cy = horizon + (h - horizon) * 0.52;
    const R = Math.min(w, h) * 0.30;

    ctx.save();
    // clareia um círculo no mar: a água fica "de vidro"
    const g = ctx.createRadialGradient(bx, cy, 0, bx, cy, R);
    g.addColorStop(0, `rgba(190,235,240,${0.26 * k})`);
    g.addColorStop(0.6, `rgba(160,215,230,${0.14 * k})`);
    g.addColorStop(1, 'rgba(160,215,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, cy, R, 0, Math.PI * 2); ctx.fill();

    // um fio de luz descendo do farol até o ponto
    const lh = { x: 0.19 };
    ctx.globalAlpha = 0.28 * k;
    ctx.strokeStyle = 'rgba(255,240,200,1)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lh.x * w, horizon - 60);
    ctx.lineTo(bx, cy);
    ctx.stroke();

    // o ponto revelado: um brilho na superfície, onde o antigo vai passar
    if (state.revealPoint) {
      const px = state.revealPoint.x * w;
      const py = horizon + (h - horizon) * 0.52;
      const pulse = 0.6 + 0.4 * Math.sin(state.wave * 3);
      const rg = ctx.createRadialGradient(px, py, 0, px, py, R * 0.30 * pulse);
      rg.addColorStop(0, `rgba(255,236,190,${0.35 * k})`);
      rg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(px, py, R * 0.30 * pulse, 0, Math.PI * 2); ctx.fill();
    }

    // os peixes que estão lá embaixo aparecem como silhuetas nítidas
    if (state.fish) {
      state.fish.forEach(f => {
        const fx = f.x;
        const fy = f.y;
        const d = Math.hypot(fx - bx, fy - cy);
        if (d > R * 1.2) return;
        const near = clamp(1 - d / (R * 1.2), 0, 1);
        ctx.globalAlpha = clamp(0.35 + near * 0.55, 0, 1) * k;
        ctx.fillStyle = f.color || '#cfe8e4';
        ctx.beginPath();
        ctx.ellipse(fx, fy, 14 + (f.scale || 1) * 8, 5 + (f.scale || 1) * 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // rabinho
        ctx.beginPath();
        ctx.moveTo(fx - 14 - (f.scale || 1) * 8, fy);
        ctx.lineTo(fx - 26 - (f.scale || 1) * 10, fy - 7);
        ctx.lineTo(fx - 26 - (f.scale || 1) * 10, fy + 7);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawShadows(c) {
    const k = state.lampK;
    if (k < 0.02) return;
    const w = W(), h = H();
    state.shadows.forEach(sh => {
      const x = sh.x * w;
      const y = horizon + sh.y * (h - horizon);
      const d = Math.hypot(x - state.boatX * w, y - horizon - 40);
      const near = clamp(1 - d / (Math.min(w, h) * 0.55), 0, 1);
      if (near <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = 0.30 * near * k;
      ctx.fillStyle = '#020609';
      ctx.translate(x, y);
      ctx.rotate(Math.sin(state.wave * 0.4 + sh.ph) * 0.2);
      const sz = Math.min(w, h) * 0.020 * sh.scale;
      ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-sz * 0.9, 0);
      ctx.lineTo(-sz * 1.7, -sz * 0.5);
      ctx.lineTo(-sz * 1.7, sz * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawFish() {
    const deep = horizon + (H() - horizon) * 0.12;
    state.fish.forEach(f => {
      ctx.save();
      ctx.translate(f.x, clamp(f.y, deep, H() - 10));
      ctx.rotate(f.tilt);

      ctx.globalAlpha = f.alpha * 0.18;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(f.vx > 0 ? -16 : 16, 0);
      ctx.lineTo(f.vx > 0 ? -56 : 56, 0);
      ctx.stroke();

      ctx.globalAlpha = f.alpha;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
      glow.addColorStop(0, f.rgbA(0.30));
      glow.addColorStop(1, f.rgbA(0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.2, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      const wag = Math.sin(state.t * 6 + f.ph) * 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-13.5, -4 + wag);
      ctx.lineTo(-13.5, 4 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = f.alpha * 0.75;
      ctx.fillStyle = '#f4fbfa';
      ctx.beginPath();
      ctx.arc(4.2, -0.9, 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // a boia e a linha, controladas pelo jogo
  function drawBobber(c) {
    const b = state.bobber;
    if (!b) return;
    const scale = clamp(Math.min(W(), H()) / 620, 0.72, 1.9);
    const bx = state.boatX * W();
    const by = horizon + 10 + Math.sin(state.t * 0.55) * 3.2;
    const tipX = bx + 46 * scale;
    const tipY = by - 26 * scale;
    const sub = b.sub || 0;

    ctx.save();
    // linha
    ctx.strokeStyle = rgb(c.ink, 0.42);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + b.x) / 2, Math.min(tipY, b.y) - 10, b.x, b.y + sub);
    ctx.stroke();

    // a boia
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = rgb(c.glow);
    ctx.beginPath();
    ctx.arc(b.x, b.y + sub, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(b.x, b.y + sub, 8, 0, Math.PI * 2);
    ctx.fill();

    // anel de luz quando o peixe morde
    if (b.hot) {
      const k = (state.t * 1.6) % 1;
      ctx.globalAlpha = (1 - k) * 0.5;
      ctx.strokeStyle = rgb(c.glow);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + sub, 6 + k * 26, (6 + k * 26) * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // a descida: o mundo escurece e o peixe aparece lá embaixo
  function drawDive(c) {
    const d = state.dive;
    if (!d || d.depth <= 0.01) return;
    const w = W(), h = H(), depth = h - horizon;
    const k = d.depth;

    // tint de profundidade
    ctx.fillStyle = `rgba(2,10,18,${0.10 + k * 0.55})`;
    ctx.fillRect(0, horizon, w, depth);

    // feixes de luz vindos de cima
    for (let i = 0; i < 5; i++) {
      const x = w * (0.2 + i * 0.16) + Math.sin(state.t * 0.3 + i) * 20;
      const g = ctx.createLinearGradient(x, horizon, x + 40, h);
      g.addColorStop(0, rgb(c.ink, 0.10 * (1 - k * 0.5)));
      g.addColorStop(1, rgb(c.ink, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, horizon); ctx.lineTo(x + 26, horizon); ctx.lineTo(x + 90, h); ctx.lineTo(x + 34, h);
      ctx.closePath(); ctx.fill();
    }

    // o peixe, subindo conforme o jogador puxa
    if (d.fish) {
      const rise = d.reel || 0;
      const fy = horizon + depth * (0.72 - rise * 0.55) + Math.sin(state.t * 1.6) * 4;
      const fx = w * (0.35 + 0.22 * Math.sin(state.t * 0.4)) + rise * (state.boatX * w - w * 0.45) * 0.4;
      const size = Math.min(w, h) * 0.020 * (d.fish.scale || 1) * (0.55 + k * 0.55);
      const col = d.fish.color;

      ctx.save();
      ctx.translate(fx, fy);
      // halo
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 3);
      g.addColorStop(0, hexA(col, 0.30));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, size * 3, 0, Math.PI * 2); ctx.fill();

      // corpo
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      // cauda
      const wag = Math.sin(state.t * 4) * size * 0.12;
      ctx.beginPath();
      ctx.moveTo(-size * 0.9, 0);
      ctx.lineTo(-size * 1.7, -size * 0.6 + wag);
      ctx.lineTo(-size * 1.7, size * 0.6 + wag);
      ctx.closePath(); ctx.fill();
      // olho
      ctx.fillStyle = '#f4fbfa';
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.12, size * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // a linha continua até o peixe
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = rgb(c.ink);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(state.boatX * w + 40 * clamp(Math.min(w, h) / 620, 0.72, 1.9), horizon + 4);
      ctx.quadraticCurveTo(fx + 30, (horizon + fy) * 0.55, fx + size * 0.9, fy);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // bolhas
      for (let i = 0; i < 5; i++) {
        const ph = (state.t * 0.5 + i * 0.2) % 1;
        ctx.globalAlpha = (1 - ph) * 0.3;
        ctx.strokeStyle = rgb(c.ink);
        ctx.beginPath();
        ctx.arc(fx + Math.sin(i * 2 + state.t) * 12, fy - ph * depth * 0.5, 1.6 + i * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // vinheta de profundidade
    const vg = ctx.createLinearGradient(0, horizon, 0, h);
    vg.addColorStop(0, 'rgba(2,8,14,0)');
    vg.addColorStop(1, `rgba(2,8,14,${0.35 + k * 0.4})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, horizon, w, depth);
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // o momento do peixe: um close da capivara segurando ele com as duas patas
  function drawPresent(c) {
    const p = state.present;
    if (!p) return;
    const w = W(), h = H();
    const k = clamp(p.t / 1.2, 0, 1);
    const out = clamp((p.dur - p.t) / 1.2, 0, 1);
    const vis = Math.min(k, out);
    if (vis <= 0.01) return;

    const cx = w * 0.46;
    const cy = h * 0.48 + Math.sin(state.wave * 1.3) * 3;
    const size = Math.min(w, h) * 0.105 * (p.scale || 1) * (0.92 + vis * 0.08);
    const fur = mix([124, 92, 66], c.ink, 0.10);
    const furDark = mix([74, 52, 38], c.ink, 0.12);

    // fundo escurece suave, para o gesto ganhar
    const vig = ctx.createRadialGradient(cx, cy, size * 1.2, cx, cy, size * 5.2);
    vig.addColorStop(0, `rgba(3,10,16,${0.30 * vis})`);
    vig.addColorStop(0.45, `rgba(3,10,16,${0.58 * vis})`);
    vig.addColorStop(1, `rgba(3,10,16,${0.86 * vis})`);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // respiração: o corpo inteiro sobe e desce devagar
    const breath = Math.sin(state.t * 0.9) * size * 0.035;

    // ---- corpo e cabeça da capivara, atrás do peixe ----
    ctx.globalAlpha = vis;
    ctx.fillStyle = rgb(fur);
    // ombro/corpo grande, saindo do quadro pela esquerda
    ctx.beginPath();
    ctx.ellipse(cx - size * 2.15, cy + size * 0.62 + breath, size * 1.62, size * 1.00, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // focinho alongado, olhando para a direita
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.15, cy + size * 0.14 + breath, size * 0.80, size * 0.52, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // orelha
    ctx.fillStyle = rgb(furDark);
    ctx.beginPath();
    ctx.ellipse(cx - size * 1.60, cy - size * 0.36 + breath, size * 0.17, size * 0.12, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // olho: fecha devagar, uma vez, enquanto olha o peixe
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

    // o chapéu de palha, torto
    ctx.save();
    ctx.translate(cx - size * 1.62, cy - size * 0.50 + breath);
    ctx.rotate(-0.16);
    const straw = mix([176, 150, 104], c.ink, 0.14);
    ctx.fillStyle = rgb(straw);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.72, size * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(mix([160, 134, 92], c.ink, 0.18));
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.13, size * 0.34, size * 0.19, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- o peixe, na frente dela ----
    const wig = Math.sin(state.wave * 2.2) * 0.06;
    ctx.save();
    ctx.translate(cx + size * 1.34, cy + size * 0.00);
    ctx.rotate(-0.08 + wig);

    const bodyGrad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    bodyGrad.addColorStop(0, hexA(p.color, 1));
    bodyGrad.addColorStop(1, hexA(p.color, 0.58));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.02, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // escamas
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 0.9;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(i * size * 0.20, 0, size * 0.18, -0.9, 0.9);
      ctx.stroke();
    }

    // cauda
    const wag = Math.sin(state.wave * 3.1) * size * 0.11;
    ctx.fillStyle = hexA(p.color, 0.88);
    ctx.beginPath();
    ctx.moveTo(-size * 0.98, 0);
    ctx.lineTo(-size * 1.42, -size * 0.40 + wag);
    ctx.lineTo(-size * 1.42, size * 0.40 + wag);
    ctx.closePath();
    ctx.fill();

    // nadadeira
    ctx.globalAlpha = vis * 0.5;
    ctx.beginPath();
    ctx.ellipse(size * 0.02, -size * 0.34, size * 0.38, size * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // olho do peixe
    ctx.globalAlpha = vis;
    ctx.fillStyle = '#f8fcfb';
    ctx.beginPath(); ctx.arc(size * 0.62, -size * 0.10, size * 0.072, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,16,20,0.92)';
    ctx.beginPath(); ctx.arc(size * 0.64, -size * 0.10, size * 0.031, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ---- as duas patas segurando o peixe na frente dela ----
    const hold = Math.min(1, p.t / 0.7) * (p.t < p.dur * 0.66 ? 1 : Math.max(0, 1 - (p.t - p.dur * 0.66) / 0.9));
    const paw = (px, py, rot) => {
      ctx.save();
      ctx.globalAlpha = vis * hold * 0.97;
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = rgb(furDark);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.26, size * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      // dedinhos
      ctx.fillStyle = 'rgba(236,222,204,0.20)';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * size * 0.11, -size * 0.075, size * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    paw(cx + size * 0.98, cy + size * 0.34, -0.34);
    paw(cx + size * 1.86, cy + size * 0.26, 0.30);

    // ---- devolver: ele desce e a água responde ----
    const back = clamp((p.t - p.dur * 0.68) / (p.dur * 0.28), 0, 1);
    if (back > 0) {
      ctx.globalAlpha = 0.40 * (1 - back);
      ctx.strokeStyle = 'rgba(226,244,238,0.6)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + size * 0.3, cy + size * (0.7 + back * 0.9) + i * 8, size * (0.7 + i * 0.4) * (0.5 + back), size * 0.09, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // a baleia antiga: passa por baixo do barco, do tamanho de uma casa
  // a bolha da baleia: sobe devagar e estoura na superfície
  function drawBubble(c) {
    const b = state.bubble;
    if (!b) return;
    const w = W(), h = H();
    const k = clamp(b.t / b.dur, 0, 1);
    const x = b.x * w;
    const y = h - (h - horizon) * (0.15 + k * 0.95);
    const r = Math.min(w, h) * (0.012 + k * 0.030);
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - k * 0.4);
    ctx.strokeStyle = 'rgba(220,245,245,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = 'rgba(200,240,245,1)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWhale(c) {
    const wh = state.whale;
    if (!wh) return;
    const w = W(), h = H();
    const k = wh.t / wh.dur;
    const vis = Math.min(1, k * 4) * Math.min(1, (1 - k) * 4);
    const x = (wh.dir > 0 ? -0.25 + k * 1.5 : 1.25 - k * 1.5) * w;
    const y = horizon + (h - horizon) * 0.62 + Math.sin(state.wave * 0.6) * 6;
    const L = Math.min(w, h) * 0.30;

    ctx.save();
    ctx.globalAlpha = vis * 0.62;
    ctx.fillStyle = 'rgba(9,22,29,0.95)';
    ctx.beginPath();
    ctx.moveTo(x + L * wh.dir, y);
    ctx.quadraticCurveTo(x + L * 0.4 * wh.dir, y - L * 0.20, x - L * 0.40 * wh.dir, y - L * 0.15);
    ctx.quadraticCurveTo(x - L * 0.95 * wh.dir, y - L * 0.06, x - L * 1.15 * wh.dir, y - L * 0.20);
    ctx.quadraticCurveTo(x - L * 0.98 * wh.dir, y + L * 0.05, x - L * 0.75 * wh.dir, y + L * 0.12);
    ctx.quadraticCurveTo(x - L * 0.2 * wh.dir, y + L * 0.22, x + L * wh.dir, y + L * 0.04);
    ctx.fill();

    // marcas de barcos antigos: arranhões claros
    ctx.globalAlpha = vis * 0.30;
    ctx.strokeStyle = '#cfe3dd';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const mx = x + L * (0.1 - i * 0.22) * wh.dir;
      ctx.beginPath();
      ctx.moveTo(mx, y - L * 0.10);
      ctx.lineTo(mx + L * 0.07 * wh.dir, y - L * 0.01);
      ctx.stroke();
    }

    // olho
    ctx.globalAlpha = vis * 0.5;
    ctx.fillStyle = '#e8f4ee';
    ctx.beginPath(); ctx.arc(x + L * 0.62 * wh.dir, y - L * 0.01, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawOpening() {
    if (!(state.opening > 0)) return;
    const w = W(), h = H();
    const k = state.opening; // 1 -> 0
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    const og = ctx.createLinearGradient(0, 0, 0, h);
    og.addColorStop(0, '#0a1620');
    og.addColorStop(0.5, '#0c1c26');
    og.addColorStop(1, '#050d12');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, w, h);

    // uma única estrela, em cima da água escura
    const sx = w * 0.66, sy = h * 0.22;
    const tw = 0.7 + 0.3 * Math.sin(state.wave * 1.1);
    ctx.globalAlpha = Math.min(1, k * 1.6) * tw;
    ctx.fillStyle = '#fdfdff';
    ctx.beginPath(); ctx.arc(sx, sy, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha *= 0.30;
    ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();

    // o reflexo da estrela, tremendo na água
    ctx.globalAlpha = Math.min(1, k * 1.6) * 0.35;
    for (let i = 0; i < 6; i++) {
      const yy = h * 0.55 + i * 12 + Math.sin(state.wave * 0.9 + i) * 2;
      ctx.fillRect(sx - 3 + Math.sin(state.wave + i) * 4, yy, 6 + (i % 2) * 4, 1);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // a frase final: escrita pequena na água, por três segundos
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
    ctx.fillText(f.text, W() / 2, H() * 0.60);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // um antigo por perto: a luz baixa sem aviso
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

  function drawPetals(c) {
    state.petals.forEach(pt => {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = pt.alpha * 0.55;
      ctx.fillStyle = rgb(c.ink);
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.r, pt.r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawRipples(c) {
    state.ripples.forEach(r => {
      ctx.globalAlpha = r.alpha * 0.3;
      ctx.strokeStyle = rgb(c.ink);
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
    const prevDay = state.day;
    state.day = (state.day + (dt * 1000 * state.daySpeed) / DAY_MS) % 1;
    if (state.day < prevDay) state.dayTotal += 1;

    // inércia: o barco tem velocidade própria, acelera devagar e demora a parar
    const want = (state.boatTarget - state.boatX) * 0.55;
    state.vx += (want - state.vx) * Math.min(1, dt * 2.2);
    state.boatX += state.vx * dt;
    state.zoomK += (state.zoom - state.zoomK) * Math.min(1, dt * 1.6);
    state.distK += (state.dist - state.distK) * Math.min(1, dt * 1.6);
    state.wave += dt;
    state.weightK += ((state.weight || 0) - state.weightK) * Math.min(1, dt * 2.4);
    if (state.opening > 0) state.opening = Math.max(0, state.opening - dt * 0.16);

    // o pôr do sol impossível dura um minuto de mar
    if (state.fireSky > 0) state.fireSky = Math.max(0, state.fireSky - dt * 0.20);

    state.dimK += ((state.dim || 0) - state.dimK) * Math.min(1, dt * 1.2);

    if (state.bubble) {
      state.bubble.t += dt;
      if (state.bubble.t > state.bubble.dur) state.bubble = null;
    }

    if (state.finalWord) {
      state.finalWord.t += dt;
      if (state.finalWord.t > state.finalWord.dur + 1) state.finalWord = null;
    }

    // a baleia passa por baixo, devagar
    if (state.whale) {
      state.whale.t += dt;
      if (state.whale.t > state.whale.dur) state.whale = null;
    }

    if (state.present) {
      state.present.t += dt;
      if (state.present.t > state.present.dur) state.present = null;
    }
    state.lampK += ((state.lamp ? 1 : 0) - state.lampK) * Math.min(1, dt * 1.4);
    if (state.lamp && Math.random() < dt * 0.6 && state.shadows.length < 5) {
      state.shadows.push({ x: Math.random(), y: rand(0.25, 0.85), scale: rand(0.7, 1.8), ph: rand(0, 6.28), v: rand(-0.02, 0.02) });
    }
    state.shadows.forEach(sh => {
      sh.x += sh.v * dt;
      if (sh.x < -0.1) sh.x = 1.1; if (sh.x > 1.1) sh.x = -0.1;
    });
    // rastro: some devagar
    state.wake.forEach(w => { w.age += dt; w.a = Math.max(0, 1 - w.age / 9); });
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
      pt.x += pt.vx * dt * 60;
      pt.y += pt.vy * dt * 60;
      pt.rot += pt.vr * dt;
      pt.alpha = Math.max(0, pt.alpha - dt * 0.055);
    });
    state.petals = state.petals.filter(pt => pt.x > -20 && pt.x < VW + 20 && pt.alpha > 0);

    state.ripples.forEach(r => { r.rad += dt * 20; r.alpha -= dt * 0.26; });
    state.ripples = state.ripples.filter(r => r.alpha > 0);

    if (state.nibble > 0) state.nibble = Math.max(0, state.nibble - dt * 1.4);
    if (state.ear > 0) state.ear = Math.max(0, state.ear - dt * 0.22);
  }

  let lastClock = 0;
  // aplica o zoom da câmera em torno do centro do barco
  function withCamera(fn) {
    const cx = state.boatX * W();
    const cy = horizon + 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1 + (state.zoomK - 1) * state.distK, 1 + (state.zoomK - 1) * state.distK);
    ctx.translate(-cx, -cy);
    fn();
    ctx.restore();
  }

  // nada que quebre dentro de um quadro pode matar o desenho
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
    }
    requestAnimationFrame(frame);
  }

  function frameBody(now) {
    const dt = Math.min(0.05, (now - (state.last || now)) / 1000);
    state.last = now;
    try { update(dt); } catch (e) { guardarErro(e); }

    // o mar chega de longe: um respiro antes de recomeçar
    if (state.introZoom > 0) {
      state.introZoom = Math.max(0, state.introZoom - dt * 0.20);
    }

    const c = fireClimate(climate());
    horizon = Math.round(H() * (state.tall ? 0.42 : 0.47));

    ctx.clearRect(0, 0, W(), H());

    // câmera chegando de longe: escala suavemente de 1.45 até 1
    const iz = state.introZoom;
    ctx.save();
    if (iz > 0.001) {
      const k = iz * iz * (3 - 2 * iz);       // smooth
      const s0 = 1 + k * 0.45;
      ctx.translate(W() / 2, H() * 0.55);
      ctx.scale(s0, s0);
      ctx.translate(-W() / 2, -H() * 0.55);
    }

    drawSky(c);
    drawWater(c);
    drawIslands(c);
    drawCabin(c);
    drawLighthouse(c);
    drawCritters(c);
    drawWake(c);
    drawLeviathan(c);
    drawDive(c);
    drawShadows(c);
    drawBeamReveal(c);
    drawFlock(c);
    drawLights(c);
    // durante o momento do peixe, o mundo sai de cena: só a capivara e o peixe
    const presenting = !!(state.present && state.present.t > 0.5);
    if (!presenting) { drawFish(); drawBoat(c); drawBobber(c); }
    drawPresent(c);
    drawWhale(c);
    drawBubble(c);
    drawRipples(c);
    drawPetals(c);
    drawOpening();
    drawFinal(c);
    drawDim();
    ctx.restore();

    // informa a hora do jogo para a interface
    const nowMs = now;
    if (nowMs - lastClock > 250) {
      lastClock = nowMs;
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
      state.daySpeed = opts.daySpeed || 1;
      state.day = typeof opts.startDay === 'number' ? opts.startDay : 0.06;
      // o mundo continua mesmo com a aba escondida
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
    get day() { return state.day; },
    get dayTotal() { return state.dayTotal; },
    setDay(d) { state.day = ((d % 1) + 1) % 1; },
    setDaySpeed(s) { state.daySpeed = s; },
    // hora do jogo, sem marcos: o relógio corre de 00:00 a 24:00 em 20 min
    clockText() {
      const totalMin = state.day * 24 * 60;
      const hh = Math.floor(totalMin / 60) % 24;
      const mm = Math.floor(totalMin % 60);
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    },
    // as horas maiores dão nome ao ar, mas sem virar capítulo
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
      const scale = clamp(Math.min(W(), H()) / 620, 0.72, 1.9);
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
    sailTo(x) { state.boatTarget = clamp(x, 0.14, 0.86); },
    dropLine(k) { state.lineDown = clamp(k, 0, 1); },
    spawnFish(color, fromRight) {
      const deep = horizon + (H() - horizon) * 0.14;
      state.fish.push({
        x: fromRight ? VW + 20 : -20,
        y: rand(deep, H() - 14),
        vx: fromRight ? -rand(0.45, 1.15) : rand(0.45, 1.15),
        vy: rand(-0.04, 0.04),
        color, rgbA: fishColorRgb(color), alpha: 0, age: 0, life: rand(7, 13), ph: rand(0, 6.28), tilt: 0,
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
    // câmera: perto ao pescar, alta ao navegar
    setFocus(k) {
      k = clamp(k, 0, 1);
      // pescando: tudo perto e maior. navegando: tudo menor, mais mar visível.
      state.zoom = 1 + k * 0.55;
      state.dist = 1 - k * 0.35;
    },
    get islands() { return state.islands; },
    setCritters(list) { state.critters = list; },
    setBeacon(k) { state.beacon = clamp(k, 0, 1); },
    get lighthouseX() { return 0.19; },
    setWeight(k) { state.weight = clamp(k, 0, 1); },
    beginOpening(sec = 6) { state.opening = 1; },
    finalWord(text = 'o mar continua', dur = 3.4) { state.finalWord = { t: 0, dur, text }; },
    fireSunset(on) { state.fireSky = on ? 1 : 0; },
    climateNow() { return fireClimate(climate()); },
    setBoatUpgrades(u) { state.boatUpgrades = u || {}; },
    setCabin(x) { state.cabin = x == null ? null : { x }; },
    setSandWord(t) { state.sandWord = t || null; },
    get cabinX() { return state.cabin ? state.cabin.x : null; },
    get fireActive() { return state.fireSky > 0.05; },
    introFromFar() { state.introZoom = 1; },
    showWhale() {
      state.whale = { t: 0, dur: 22, dir: Math.random() > 0.5 ? 1 : -1 };
    },
    whaleBubble() {
      state.bubble = { t: 0, dur: 4.5, x: state.boatX + rand(-0.04, 0.04) };
    },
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
    get size() { return { w: W(), h: H(), horizon, boatX: state.boatX }; },
  };
})();
