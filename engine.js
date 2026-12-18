(() => {
  'use strict';
  // Starlight 5.0 Ultimate Cinema & Poetry Edition
  const byId = id => document.getElementById(id);
  let canvas = byId('starCanvas');
  const MAX_COUNT = 45000;
  const defaultCount = typeof matchMedia === 'function' && matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 16000 : 28000;
  let activeCount = defaultCount;
  let qualityTier = defaultCount <= 16000 ? 'balanced' : 'cinema';
  let particleText = '追上光，成为光';
  const stars = 1500, fireworks = 400, trail = 9, ringSteps = 1024;
  const steady = MAX_COUNT + stars, total = steady + fireworks * trail + 2 * ringSteps;
  const { sin, cos, sqrt, random, PI } = Math;
  const tau = 2 * PI;
  const noise = () => random() + random() + random() - 1.5;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const palettes = {
    gold: ['#ffe3b3', '#f29b4b', '#7caeff'],
    aurora: ['#7df2ff', '#8d7bff', '#eef6ff'],
    sakura: ['#ffc1d8', '#ff9666', '#fff2e6'],
    tangerine: ['#ffe8a3', '#ff7e33', '#ff5e6c']
  };
  const names = ['tree', 'prince', 'butterfly', 'castle', 'landscape', 'moon', 'fireworks', 'saturn', 'galaxy', 'heart', 'lotus', 'helix', 'orange', 'wings', 'dragon', 'whale', 'ferris', 'text'];
  const flashModes = ['off', 'diamond', 'aurora', 'party'];
  const flashLabels = ['🌟 闪烁', '💎 钻石闪', '🌌 极光闪', '💥 星爆闪'];
  const points = new Float32Array(total * 4);
  const seeds = new Float32Array(total).map(() => random());
  const sparkle = new Float32Array(total).map(() => Number(random() < 0.095));
  const space = new Float32Array(total * 3);
  const rotation = new Float32Array(9);
  let exploded = false, expansion = 0, velocity = 0;
  const origin = new Float32Array(MAX_COUNT * 4);
  const target = new Float32Array(MAX_COUNT * 4);
  let shape = 'tree', palette = 'gold', morph = 1;
  let clock = 0, burst = 4, orbit = true, cruise = 0;
  let yaw = 0, pitch = 0, speedX = 0, speedY = 0, scale = 1;
  let width, height, density, unit, center, galleryFit, stageHeight, render;
  const neutral = { active: false, rotX: 0, rotY: 0, spread: 1, zoom: 1 };
  let hand = neutral;
  let dualHand = { active: false, x1: 0.3, y1: 0.5, x2: 0.7, y2: 0.5, spread: 0 };
  const smooth = { ...neutral };
  const pointers = new Map();

  const originColor = new Float32Array(MAX_COUNT * 3);
  const targetColor = new Float32Array(MAX_COUNT * 3);
  const colors = new Float32Array(MAX_COUNT * 3);
  const fireOrigin = new Float32Array(total * 4);
  const defaults = {
    size: 1, glow: 1, spread: 0, speed: 1, breath: 1, trail: 0.35, sparkle: 1, bokeh: 1,
    musicReact: 0.85, nativeColor: true, flashMode: 'off', rainbow: 0, vortex: 0
  };
  const params = { ...defaults };
  let pureMode = false, vortexStart = -Infinity;
  let butterfly = 0, butterflyStart = 0, landscape = 0, landscapeStart = 0;
  const animatedShapes = ['wings', 'dragon', 'whale', 'ferris', 'text'];
  const animation = new Float32Array(animatedShapes.length), animationStart = animation.slice();
  let wheelAngle = 0, wheelStart = 0;
  let effExpansion = 0, manualSpread = 0, nativeMix = 1, fire = 0, fireStart = 0, beatSmooth = 0;
  let dirty = false, generated = activeCount;
  const gold = [1.45, 1.12, 0.52], snow = [0.95, 0.98, 1.05], ice = [0.68, 1.02, 1.45];
  const leaf = [0.24, 0.82, 0.38], pink = [1.55, 0.62, 0.72], ruby = [1.45, 0.12, 0.24];
  const violet = [0.87, 0.48, 1.48], cyan = [0.22, 1.18, 1.38];
  const pine = [0.12, 0.46, 0.24], needle = [0.28, 0.78, 0.38], scarlet = [1.65, 0.26, 0.42];
  const ochre = [0.55, 0.36, 0.18], sand = [1.18, 0.86, 0.42];
  const amber = [0.95, 0.36, 0.08], honey = [1.55, 0.78, 0.22];
  const ornaments = [[1.55, 0.28, 0.34], [1.5, 1.15, 0.4], [0.45, 1.05, 1.55], [1.5, 0.58, 0.9]];
  const shells = [
    [-0.48, 0.42, 0.08, 0.45], [0.39, 0.53, -0.2, 0.41], [0.04, 0.02, 0.28, 0.53],
    [-0.67, -0.23, -0.21, 0.32], [0.59, -0.13, 0.12, 0.39],
    [-0.22, -0.54, -0.09, 0.37], [0.35, -0.56, -0.27, 0.29]
  ];
  const shellColors = [ornaments[1], ornaments[2], ornaments[0], [0.22, 1.42, 0.94], violet];
  const goldenAngle = PI * (3 - sqrt(5));
  const wishes = [
    [-0.82, 0.18], [-0.63, 0.6], [-0.36, 0.82], [0.04, 0.72], [0.46, 0.79],
    [0.83, 0.56], [0.76, -0.07], [-0.64, -0.38], [0.52, -0.51]
  ];

  const wingGold = [1.55, 1.25, 0.55], wingBlue = [0.35, 0.98, 1.60];
  const wingPurple = [0.95, 0.52, 1.55], wingRose = [1.55, 0.48, 0.85];
  const stone = [0.46, 0.60, 0.95], slate = [0.72, 0.76, 1.15], gilt = [1.62, 1.24, 0.54];
  // Tower centres (x,z), eaves, spire height and cylinder radius.
  const towers = [
    [-0.56, -0.26, 0.27, 0.62, 0.115], [0.56, -0.26, 0.27, 0.62, 0.115],
    [-0.40, 0.26, 0.045, 0.34, 0.11], [0.40, 0.26, 0.045, 0.34, 0.11],
    [0, -0.09, 0.52, 0.91, 0.155]
  ];
  const river = [0.16, 0.62, 0.74], foothill = [0.12, 0.44, 0.42];
  const jade = [0.28, 0.86, 0.62], sunrise = [1.52, 1.18, 0.52];
  const moonGold = [1.52, 1.32, 0.92], filament = [1.15, 0.98, 0.68];
  const lanterns = [
    [-0.66, 0.53], [-0.41, 0.72], [-0.08, 0.43], [0.16, 0.60], [0.29, 0.07],
    [0.51, 0.34], [0.74, 0.16], [0.58, -0.34], [0.06, -0.24]
  ];
  const craters = [[-0.43, 0.13, 0.075], [-0.27, -0.29, 0.10], [-0.46, -0.12, 0.045],
    [-0.16, -0.45, 0.037], [-0.37, 0.32, 0.034], [-0.055, -0.39, 0.023]];
  const bell = x => Math.exp(-x * x);
  const partOf = i => (i * 37 + Math.floor(i / 100) * 17) % 100;
  // Trace each wing from the leading edge to the trailing edge, then fan out from the thorax.
  const forewing = [[0, 0.09], [0.20, 0.43], [0.53, 0.64], [0.86, 0.718],
    [0.945, 0.61], [0.87, 0.36], [0.73, 0.14], [0.56, 0.01], [0.23, -0.02]];
  const hindwing = [[0.17, 0.015], [0.50, 0.008], [0.70, -0.13], [0.65, -0.32],
    [0.51, -0.44], [0.32, -0.51], [0.16, -0.40], [0.04, -0.17]];
  function wingCurve(path, t, axis) {
    const k = Math.floor(t), f = t - k;
    const a = path[Math.max(0, k - 1)][axis], b = path[k][axis];
    const c = path[k + 1][axis], d = path[Math.min(k + 2, path.length - 1)][axis];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }

  function putParticle(i, x, y, z, color, weight = 1, end = color, mix = 0) {
    const p = i * 4, c = i * 3;
    target[p] = x;
    target[p + 1] = y;
    target[p + 2] = z;
    target[p + 3] = weight;
    for (let k = 0; k < 3; k++) targetColor[c + k] = color[k] + (end[k] - color[k]) * mix;
  }

  function textLines(text) {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length > 1) return [...lines.slice(0, 2), lines.slice(2).join(' ')].filter(Boolean);
    const chars = Array.from(text);
    const rows = Math.min(3, Math.ceil(chars.length / 8));
    const result = [];
    for (let left = rows; left > 1; left--) {
      let cut = Math.ceil(chars.length / left);
      // Prefer nearby word breaks and keep closing punctuation with the preceding line.
      for (const offset of [0, -1, 1, -2, 2]) {
        if (/[\s，。！？、,.!?]/.test(chars[cut + offset - 1])) {
          cut += offset;
          break;
        }
      }
      if (/[，。！？、,.!?]/.test(chars[cut])) cut++;
      result.push(chars.splice(0, cut).join('').trim());
    }
    return [...result, chars.join('').trim()].filter(Boolean);
  }

  // Reuse the raster for the incremental density batches, including an empty fallback mask.
  let textMask;
  function rasterizeText() {
    const bitmap = document.createElement('canvas');
    const w = bitmap.width = 960, h = bitmap.height = 440;
    const pixels = [], edges = [];
    const ctx = bitmap.getContext('2d');
    if (!ctx) return { pixels, edges };
    const lines = textLines(particleText);
    const font = size => "bold " + size + "px 'Noto Serif SC', 'Songti SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.font = font(100);
    const widest = Math.max(...lines.map(line => ctx.measureText(line).width), 1);
    const size = Math.floor(Math.min(w * 0.84 * 100 / widest, h * 0.88 / (lines.length * 1.16)));
    ctx.font = font(size);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, row) => {
      ctx.fillText(line, w / 2, h / 2 + (row - (lines.length - 1) / 2) * size * 1.16, w * 0.86);
    });
    const { data } = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) {
      const alpha = data[4 * i + 3];
      if (alpha <= 75) continue;
      pixels.push(i);
      if (alpha < 210) edges.push(i);
    }
    return { pixels, edges };
  }

  function generateText(start, end) {
    if (!start || !textMask) textMask = rasterizeText();
    const { pixels, edges } = textMask;
    const champagne = [1.58, 1.24, 0.62], rose = [1.62, 0.73, 0.72], frost = [0.51, 1.35, 1.65];
    for (let i = start; i < end; i++) {
      const part = partOf(i);
      if (!pixels.length) {
        putParticle(i, noise() * 0.57, noise() * 0.45, noise() * 0.48, champagne, 0.67, frost, random());
      } else if (part < 88) {
        // Parts 70–87 also receive extra edge glints in the vertex shader.
        const edge = part >= 70 && edges.length;
        const pool = edge ? edges : pixels;
        const px = pool[Math.floor(random() * pool.length)];
        const x = ((px % 960) + random() - 480) * 2.24 / 960;
        const y = (220 - Math.floor(px / 960) - random()) * 1.16 / 440;
        const front = edge ? random() < 0.48 : random() < 0.85;
        const z = front ? 0.085 - 0.006 * random() : 0.17 * random() - 0.085;
        if (!front) putParticle(i, x, y, z, honey, 0.29, champagne, (z + 0.085) / 0.17);
        else if (edge || random() < 0.07) putParticle(i, x, y, z, [1.65, 1.55, 1.28], 0.58);
        else putParticle(i, x, y, z, x < 0 ? champagne : rose, 0.46, x < 0 ? rose : frost,
          clamp(x / 0.95 + (x < 0 ? 1 : 0), 0, 1));
      } else if (part < 96) {
        const a = tau * random(), r = 1 + noise() * 0.14;
        putParticle(i, 1.09 * r * cos(a), 0.62 * r * sin(a), noise() * 0.45, champagne, 0.36, frost, random());
      } else {
        const x = 2 * random() - 1;
        putParticle(i, x, -0.62 + 0.096 * x * x + noise() * 0.012, 0.1 * cos(PI * x),
          champagne, 0.49, rose, (x + 1) / 2);
      }
    }
  }

  // Each block contains the same proportions. Growing a model only needs its new suffix.
  function generate(name, start = 0, limit = activeCount) {
    if (name === 'text') return generateText(start, limit);
    let i, angle, u, v, nx, nz;
    function put(x, y, z, color, weight, end, mix) {
      putParticle(i, x, y, z, color, weight, end, mix);
    }
    function ring(radius, tilt, roll, color, weight, y = 0, thickness = 0.009, end, mix) {
      const x = radius * cos(angle), z = radius * sin(angle);
      const h = noise() * thickness - z * sin(tilt);
      put(x * cos(roll) - h * sin(roll), y + x * sin(roll) + h * cos(roll),
        z * cos(tilt), color, weight, end, mix);
    }
    function star(x, y, z, size, color) {
      const ray = Math.floor(random() * 8), a = ray * PI / 4;
      const r = size * u * (ray % 2 ? 0.59 : 1);
      const w = size * (1 - u) * 0.23;
      put(x + r * cos(a) - w * v * sin(a), y + r * sin(a) + w * v * cos(a),
        z + w * nz, color, 0.18 + 0.72 * u);
    }
    function makeFerris(part) {
      const neon = [wingRose, cyan, gilt, [1.08, 0.65, 1.65], [0.36, 1.52, 1.07]];
      const side = random() < 0.5 ? -1 : 1;
      const slot = Math.floor(random() * 16), spoke = slot * tau / 16;
      if (part < 18) {
        // Two main rims, inner rails and transverse trusses.
        const brace = part >= 15, a = brace ? spoke : angle;
        const r = (part < 12 || brace ? 0.78 : 0.715) + 0.005 * v;
        put(r * cos(a), 0.06 + r * sin(a), 0.08 * (brace ? v : side),
          part < 12 ? gilt : ice, 0.53, snow, 0.35 * u);
      } else if (part < 32) {
        const r = 0.095 + u * 0.685;
        put(r * cos(spoke) + 0.003 * nx, 0.06 + r * sin(spoke) + 0.003 * v,
          side * (0.04 + u * 0.04), ice, 0.49, neon[slot % 5], u);
      } else if (part < 38) {
        const r = part < 35 ? 0.098 : 0.079 * sqrt(u);
        put(r * cos(angle), 0.06 + r * sin(angle), side * (0.12 - 0.055 * u),
          honey, 0.54, snow, 1 - r * 7);
      } else if (part < 44) {
        const bulb = Math.floor(random() * 128), a = bulb * tau / 128;
        put(0.825 * cos(a) + 0.007 * nx, 0.06 + 0.825 * sin(a) + 0.007 * v,
          0.083 * side, neon[bulb % 5], 0.87);
      } else if (part < 76) {
        // Two region IDs per gondola. Rotate only its suspension point in the shader.
        const cabin = Math.floor((part - 44) / 2), a = cabin * tau / 16;
        const x = 0.78 * cos(a), y = 0.06 + 0.78 * sin(a);
        const tint = neon[cabin % 5], roof = part % 2 === 0;
        if (roof && u < 0.21) {
          put(x + 0.033 * v * u / 0.21, y - 0.045 * u / 0.21, 0.105, gilt, 0.38);
        } else if (roof && u < 0.51) {
          put(x + side * 0.062, y - 0.047 - 0.048 * (u - 0.21) / 0.30, 0.105 + 0.044 * v, tint, 0.52);
        } else {
          const r = roof ? 0.072 * sqrt(u) : 0.064 * (1 - 0.24 * u * u);
          put(x + r * cos(angle), y - (roof ? 0.022 + 0.026 * u : 0.095 + 0.049 * u),
            0.105 + 0.75 * r * sin(angle), tint, 0.57, snow, roof ? 0.2 : 0.04);
        }
      } else if (part < 90) {
        const beam = part >= 88, leg = beam ? 0.81 : u;
        put((beam ? v : side) * 0.49 * leg + 0.012 * nx, 0.06 - 0.98 * leg + 0.01 * v,
          (random() < 0.5 ? -1 : 1) * (0.145 + 0.10 * leg) + 0.01 * nz, ice, 0.46, gilt, leg);
      } else {
        const r = 0.70 + noise() * (part < 96 ? 0.014 : 0.17);
        put(r * cos(angle), -0.92 + 0.009 * v, 0.62 * r * sin(angle),
          neon[slot % 5], part < 96 ? 0.46 : 0.23, gilt, 0.32);
      }
    }
    function makeButterfly(part) {
      const side = i % 2 ? 1 : -1;
      if (part >= 88) {
        const r = 0.77 + 0.32 * u;
        put(r * cos(angle), 0.72 * r * sin(angle) + 0.12 * v, 0.39 * nz,
          i % 3 ? wingBlue : wingGold, 0.27 + 0.41 * u, wingRose, 0.5 + v * 0.5);
      } else if (part >= 85) {
        const t = part === 87 ? 1 : u, width = t === 1 ? 0.012 : 0.003;
        put(side * (0.015 + 0.14 * t ** 1.6) + width * nx, 0.18 + 0.20 * t - 0.035 * t ** 5 + width * v,
          0.04 + 0.04 * sin(PI * t) + width * nz, wingGold, 0.36);
      } else if (part >= 80) {
        const r = (0.016 + 0.023 * bell((u - 0.75) * 9) + 0.009 * cos(42 * u)) * sin(PI * u) ** 0.4;
        put(r * cos(angle), -0.35 + 0.56 * u, 0.036 + r * sin(angle), wingGold, 0.47, snow, u * u);
      } else {
        const upper = part < 48, path = upper ? forewing : hindwing;
        const vein = part % 8 === 0, edge = part % 8 === 1;
        const r = edge ? 0.985 + noise() * 0.012 : sqrt(u);
        const s = vein ? (Math.floor(random() * 9) + 0.5) / 9 + noise() * 0.004 : random();
        const t = (path.length - 1) * s;
        const tail = upper ? 0 : bell((s - 0.61) / 0.035);
        const scallop = 1 - 0.032 * sin(9 * PI * s) ** 2;
        const x = 0.016 * (1 - r) + r * (wingCurve(path, t, 0) * scallop + 0.055 * tail);
        const y = (upper ? 0.062 : -0.036) * (1 - r) + r * (wingCurve(path, t, 1) * scallop - 0.22 * tail);
        const z = 0.115 * sin(PI * r) + r * (0.055 * cos(PI * s) + 0.016 * sin(18 * PI * s)) + noise() * 0.012;
        const gleam = vein || (Math.abs(r - 0.87) < 0.023 && cos(18 * PI * s) > 0.32);
        const mid = upper ? wingBlue : wingPurple;
        if (gleam) put(side * x, y, z, wingGold, 0.64 + 0.36 * v);
        else if (r < 0.5) put(side * x, y, z, wingGold, 0.56, mid, r * 2);
        else if (r < 0.78) put(side * x, y, z, mid, 0.71, upper ? wingPurple : wingBlue, (r - 0.5) / 0.28);
        else put(side * x, y, z, upper ? wingPurple : wingBlue, edge ? 0.86 : 0.55, wingRose, (r - 0.78) / 0.22);
      }
    }
    function makeDragon(part) {
      const emerald = [0.10, 1.09, 0.63], vermilion = [1.58, 0.22, 0.08];
      if (part < 74) {
        // Wrap the seed so point sizes and glints vary along the entire spine.
        const t = part < 62 ? (seeds[i] * 41) % 1 : part < 68 ? 0.12 : 0.54;
        const a = 11.45 * t - 0.23, s = sin(a), c = cos(a);
        const x = -0.81 * s, y = 0.55 - 1.36 * t + 0.046 * sin(a + 0.23), z = 0.56 * c;
        // Horizontal normal to the elliptical coil, so the tube stays round at the turns.
        const length = Math.hypot(0.56 * s, 0.81 * c);
        const dx = -0.56 * s / length, dz = 0.81 * c / length;
        const radius = 0.115 * (1 - t ** 2.6) + 0.009;
        if (part < 50) {
          // Scalloped, staggered scale rows with raised gold rims and a ribbed belly.
          const h = sin(angle), row = angle * 12 / tau;
          const scale = (1 + t * 74 + 0.34 * cos(tau * row) + 0.5 * Math.floor(row)) % 1;
          const rim = scale > 0.83, belly = h < -0.66;
          const r = radius * (1 + 0.08 * scale + 0.022 * noise());
          const side = r * cos(angle);
          const red = h > 0.57 || cos(25 * a + 3 * angle) > 0.82;
          const base = belly ? honey : red ? vermilion : emerald;
          put(x + dx * side, y + r * h, z + dz * side, base,
            (rim ? 0.98 : 0.74) * (1 - 0.45 * t ** 5), gilt, rim ? 0.93 : belly ? 0.68 : 0.24 * scale);
        } else if (part < 62) {
          const tuft = 0.54 + 0.46 * cos(57 * tau * t);
          const sweep = radius * (0.24 + 0.83 * tuft) * u;
          put(x - dz * sweep + 0.017 * nx, y + radius * 0.87 + sweep * (1.35 - 0.58 * u),
            z + dx * sweep + 0.017 * nz, ruby, 0.47 + 0.28 * u, gilt, u ** 2);
        } else {
          const side = (part - 62) % 6 < 3 ? -1 : 1;
          const claw = (part - 62) % 3 === 2, bend = claw ? 1 : u;
          const toe = claw ? i % 3 - 1 : 0;
          const outward = side * (0.05 + 0.27 * bend + 0.045 * toe * u);
          const reach = 0.13 * bend - 0.11 * sin(PI * bend) + (claw ? 0.108 * u : 0);
          const r = claw ? 0.014 * (1 - u) : 0.044 - 0.019 * u;
          put(x + dx * outward + dz * reach + r * nx,
            y - 0.22 * bend + r * v + (claw ? 0.031 * sin(PI * u) - 0.036 * u : 0),
            z + dz * outward - dx * reach + r * nz, claw ? gilt : emerald, 0.68, honey, 0.64 * u);
        }
        return;
      }
      if (part >= 95) {
        if (part < 98) {
          const r = 0.072 * Math.cbrt(u);
          put(0.68 + r * nx, 0.40 + r * v, 0.73 + r * nz, [1.8, 1.74, 1.45], 0.74, honey, u);
        } else {
          const r = 0.112 + 0.009 * v + (i % 9 ? 0 : 0.036 * u);
          put(0.68 + r * cos(angle), 0.40 + r * sin(angle) * 0.46, 0.73 + r * sin(angle) * 0.89,
            gilt, 0.41 + 0.36 * cos(3 * angle), snow, 0.32 * u);
        }
        return;
      }
      // Local coordinates facing forward and right, with a split jaw and paired antlers.
      const side = i % 2 ? 1 : -1;
      function head(forward, up, across, color, weight, end, mix) {
        put(0.185 + 0.866 * forward - 0.5 * across, 0.55 + up,
          0.545 + 0.5 * forward + 0.866 * across, color, weight, end, mix);
      }
      if (part < 81) {
        head(0.156 * nx, 0.135 * v, 0.15 * nz, emerald, 0.53, gilt, 0.55 * Math.max(0, v));
      } else if (part < 85) {
        const jaw = part === 84;
        head(0.18 + 0.136 * nx, jaw ? -0.119 + 0.023 * v : -0.021 + 0.056 * v,
          (jaw ? 0.077 : 0.093) * nz, jaw ? vermilion : emerald, 0.56, gilt, 0.44 + 0.31 * nx);
      } else if (part < 87) {
        head(0.109 + 0.029 * nx, 0.047 + 0.018 * v, side * 0.113 + 0.022 * nz, honey, 1.23, gilt, u);
      } else if (part < 90) {
        const branch = part === 89, h = branch ? 0.48 + 0.37 * u : u;
        head(-0.20 * h ** 1.7 + (branch ? 0.117 * u : 0) + 0.019 * nx * (1 - h),
          0.095 + 0.26 * h, side * (0.074 + 0.074 * h + 0.028 * sin(tau * h)) + 0.012 * nz,
          honey, 0.51, gilt, h);
      } else if (part < 92) {
        head(-0.24 * u, 0.105 * v - 0.083 * u, side * (0.108 + 0.088 * sin(PI * u)), ruby, 0.52, gilt, u);
      } else {
        head(0.26 + 0.21 * sin(PI * u) - 0.22 * u, -0.015 + 0.103 * sin(tau * u) + 0.004 * v,
          side * (0.063 + 0.38 * u) + 0.004 * nz, gilt, 0.55, snow, 0.48 * u);
      }
    }
    function makeCastle(part) {
      if (part < 14) {
        const rim = part < 8, r = rim ? (i % 2 ? 0.84 : 0.77) : 0.82 * sqrt(u);
        put(r * cos(angle), -0.59 + (rim ? 0.032 * (i % 2 ? -1 : 1) : 0.03 * v) - 0.115 * sin(angle) * r,
          r * sin(angle) * 0.78, rim ? slate : stone, rim ? 0.53 : 0.38, gilt, rim ? 0.42 : 0);
      } else if (part < 39) {
        const side = i % 2 ? 1 : -1;
        if (part < 33) {
          const front = part < 28, x = front ? 0.47 * v : 0.47 * side;
          const y = -0.56 + 0.72 * u, z = front ? 0.25 * side : 0.25 * v;
          const opening = front && side > 0 && (x * x + y * y < 0.014 || (y < -0.22 && Math.abs(x) < 0.105));
          put(x, y, z, stone, opening ? 0.055 : 0.29 + 0.18 * u, slate, u * 0.36);
        } else {
          const ridge = 1 - Math.abs(v);
          put(0.47 * v, 0.16 + 0.205 * ridge, 0.28 * (2 * u - 1), slate, 0.55, ice, ridge);
        }
      } else if (part < 79) {
        const [x, z, eave, top, radius] = towers[i % towers.length];
        if (part < 59) {
          const band = part >= 56;
          const r = radius * (band ? 1.1 : 1);
          const y = band ? eave - (i % 2) * 0.055 : (i % 5 === 4 ? 0.19 : -0.57) * (1 - u) + eave * u;
          put(x + r * cos(angle), y, z + r * sin(angle), band ? slate : stone,
            band ? 0.55 : 0.31 + 0.14 * sin(angle), ice, 0.35 * u);
        } else if (part < 73) {
          const t = sqrt(u), r = radius * 1.26 * t;
          const rib = part >= 71, a = rib ? Math.round(angle * 4 / PI) * PI / 4 : angle;
          put(x + r * cos(a), top + (eave - top) * t, z + r * sin(a),
            rib ? gilt : slate, rib ? 0.44 : 0.51, violet, rib ? 0 : 0.35 * t);
        } else if (part < 75) {
          put(x + (i % 2 ? 0.034 * v : 0), top + 0.033 + (i % 2 ? 0 : 0.059 * v), z, gilt, 0.57);
        } else {
          const a = (Math.floor(random() * 7) + 0.25) * tau / 7 + v * 0.09;
          const y = eave - 0.13 - (i % 5 === 4 ? 0 : Math.floor(random() * 3) * 0.168);
          put(x + radius * cos(a), y + 0.068 * u, z + radius * sin(a), gilt, 0.84);
        }
      } else if (part < 87) {
        const r = part < 82 ? 0.127 : 0.023 + 0.084 * Math.abs(cos(6 * angle));
        put(r * cos(angle), 0.005 + r * sin(angle), 0.276 + 0.005 * v, gilt, 0.43, snow, 0.24 * u);
      } else if (part < 94) {
        const side = i % 2 ? 1 : -1, t = u * 1.55, frame = part < 92;
        const r = frame ? 0.108 + 0.009 * v : 0.09 * random();
        put(side * r * (1 - Math.max(0, t - 1) ** 2 / 0.55 ** 2), -0.565 + 0.228 * t, 0.283,
          gilt, frame ? 0.61 : 0.26, amber, frame ? 0 : 0.8);
      } else {
        const row = Math.floor(random() * 4);
        put((i % 2 ? 1 : -1) * (0.19 + 0.066 * (i % 3 === 0 ? 1 : 0) + 0.011 * v),
          -0.445 + row * 0.153 + 0.065 * u, 0.261, gilt, 0.68);
      }
    }
    const ivory = [1.55, 1.50, 1.42], plumeGold = [1.62, 1.24, 0.52];
    const skyBlue = [0.52, 1.08, 1.65], twilight = [1.05, 0.65, 1.58];
    function makeWings(part) {
      if (part >= 94) {
        put(1.25 * v, -0.72 + 1.5 * u, 0.38 * nz, ivory, 0.22 + 0.32 * random(), skyBlue, u);
        return;
      }
      if (part >= 90) {
        ring(0.195 + 0.006 * v, 0.25, 0, plumeGold, 0.48, 0.68, 0.006, ivory, 0.24 * u);
        return;
      }
      // All three fans grow from the same arched shoulder, with shorter coverts in front.
      const side = i % 2 ? 1 : -1, tier = part < 46 ? 0 : part < 72 ? 1 : 2;
      const count = 14 + tier * 4, quill = Math.floor(random() * count);
      const s = part < 6 ? u : quill / (count - 1), bow = sin(PI * s);
      const x = 0.065 + 1.045 * s, y = -0.10 + 0.842 * sin(PI * s / 2) - 0.032 * sin(tau * s);
      const z = 0.19 * bow - 0.095 * s;
      if (part < 6) {
        put(side * (x + 0.021 * nx), y + 0.021 * v, z + 0.035 * nz, ivory, 0.51, plumeGold, s);
        return;
      }
      const dx = 0.27 - 0.052 * tier + (0.999 - 0.005 * tier) * s + (0.11 - 0.026 * tier) * bow - x;
      const dy = -0.71 + 0.20 * tier + (1.307 - 0.143 * tier) * s ** (1.87 - 0.22 * tier) - y;
      // A bright shaft, fine oblique barbs and a convex vane tapering to a separate tip.
      const shaft = random() < 0.15, across = shaft ? 0.042 * v : v;
      const arc = sin(PI * u), width = (0.053 - 0.009 * tier) * arc ** 0.68;
      const offset = across * width / Math.hypot(dx, dy);
      const px = x + dx * u - dy * offset + 0.053 * arc * (1 - s);
      const py = y + dy * u + dx * offset;
      const pz = z + (tier - 1) * 0.057 + arc * (0.088 - 0.038 * across ** 2) - 0.11 * u * s;
      const sheen = shaft ? 0.84 : 0.43 + 0.10 * cos(104 * (u - 0.065 * Math.abs(across)));
      const tip = tier === 0 ? (quill % 3 ? skyBlue : twilight) : tier === 1 ? plumeGold : ivory;
      put(side * px, py, pz, tier ? ivory : plumeGold, sheen, tip, clamp((u - 0.16) * 1.45, 0, 1));
    }
    function makeLandscape(part) {
      if (part >= 72) {
        // Shallow viewing angle keeps the water readable even with the camera level.
        const ripple = part >= 94, k = i % 5;
        const r = 0.045 + 0.033 * k;
        const x = ripple ? 0.21 + r * cos(angle) + 0.003 * v : 1.05 * v;
        const z = ripple ? 0.385 + 0.69 * r * sin(angle) : 0.015 + 0.565 * u;
        const wave = sin(95 * z + 4 * sin(7 * x));
        put(x, -0.36 - 0.42 * z + 0.009 * wave, z, ripple ? sunrise : river,
          ripple ? 0.62 : 0.66 + 0.23 * wave, ice, ripple ? 0 : 0.19 * u);
        return;
      }
      const layer = i % 3, x = 1.05 * v;
      const offset = x + 0.16 * layer;
      // Staggered Gaussian ridges with smaller folds and gullies on each face.
      const ridge = 0.15 + 0.58 * bell((offset + 0.63) / 0.17) + 0.40 * bell((offset + 0.33) / 0.12)
        + 0.91 * bell((offset - 0.06) / 0.21) + 0.46 * bell((offset - 0.42) / 0.12)
        + 0.63 * bell((offset - 0.74) / 0.19) + 0.34 * bell((offset - 1.12) / 0.11);
      const t = part < 7 ? 0.5 + noise() * 0.023 : u;
      const z = -0.58 + 0.215 * layer + 0.21 * t;
      const fold = 0.07 * sin(31 * x + 4 * t) + 0.047 * sin(56 * x - 3 * t) + 0.026 * cos(119 * x + t);
      const h = bell((t - 0.5) / 0.29) * (1 - layer * 0.26);
      const y = -0.36 - 0.31 * z + (ridge + fold) * h + 0.009 * noise();
      const tint = clamp(h + fold + 0.12 * sin(22 * x), 0, 1);
      if (tint < 0.7) put(x, y, z, foothill, 0.77, jade, tint / 0.7);
      else put(x, y, z, jade, 0.85, sunrise, (tint - 0.7) / 0.3);
    }
    function makeWhale(part) {
      const sea = [0.24, 1.22, 1.58], pearl = [1.45, 1.48, 1.60], indigo = [0.42, 0.58, 1.45];
      const side = i % 2 ? 1 : -1;
      // Local cross-sections bank progressively from the broad snout to the flukes.
      function skin(t, h, d, tint, weight, end, mix) {
        const bank = 0.17 + 0.42 * Math.min(1, t) ** 3;
        const y = 0.31 - 0.79 * t + 0.26 * t * t - 0.08 * sin(PI * t);
        put(1.07 - 1.94 * t, y + h * cos(bank) - d * sin(bank),
          h * sin(bank) + d * cos(bank), tint, weight, end, mix);
      }
      if (part < 65) {
        const groove = part >= 51 && part < 60, jaw = part >= 60 && part < 63, eye = part >= 63;
        const t = eye ? 0.251 + 0.009 * cos(angle) : jaw ? 0.242 * u : groove ? 0.012 + 0.43 * u : u ** 1.38;
        const nose = sqrt(1 - Math.max(0, 1 - t / 0.21) ** 2);
        const taper = clamp((t - 0.21) / 0.79, 0, 1);
        const r = nose * (0.31 - 0.269 * taper * taper * (3 - 2 * taper));
        const lip = 0.07 - 0.32 * (t / 0.25) ** 1.5;
        const a = groove ? (Math.floor(random() * 17) - 8) * 0.151 : angle;
        const h = eye ? -0.115 + 0.054 * sin(angle) : jaw ? lip : -cos(a);
        const d = eye || jaw ? side * sqrt(1 - h * h) : sin(a);
        const belly = h < Math.max(-0.35, lip);
        const speck = !belly && part < 5;
        const tint = eye ? gilt : jaw || groove ? pearl : speck ? wingRose : belly ? pearl : sea;
        const shade = speck ? violet : belly ? sea : indigo;
        const mix = eye || jaw || groove ? 0 : speck ? u : belly ? 0.56 * (1 + h) : clamp(h + 0.18, 0, 1);
        const weight = eye ? 0.37 : jaw ? 0.46 : groove ? 0.59 : speck ? 1.12 : belly ? 0.29 : 0.54;
        skin(t, 0.91 * r * h, r * d, tint, weight, shade, mix);
      } else if (part < 78) {
        // Long swept pectorals, with pearly scallops on the leading edges.
        const edge = part >= 75, chord = edge ? -1 : v;
        const width = (0.044 + 0.046 * sin(PI * u) + 0.005 * cos(44 * u)) * sqrt(1 - u);
        skin(0.318 + 0.31 * u + chord * width, -0.09 - 0.37 * u - 0.088 * sin(PI * u) + 0.014 * nz,
          side * (0.258 + 0.51 * u), edge ? pearl : sea, edge ? 0.72 : 0.48, indigo, edge ? 0 : 0.5 + 0.42 * v);
      } else if (part < 89) {
        const rim = part >= 87, chord = rim ? (v < 0 ? -1 : 1) : v;
        const width = (0.064 + 0.092 * sin(PI * u)) * (1 - u ** 3);
        const sweep = 0.025 + 0.286 * u * u + 0.048 * sin(PI * u);
        skin(1 + (sweep + chord * width) / 1.94, 0.034 * sin(PI * u) + 0.018 * nz,
          side * 0.48 * u, rim ? pearl : indigo, rim ? 0.64 : 0.53, sea, rim ? 0.42 : u);
      } else if (part < 92) {
        const t = 0.64 + 0.082 * u + 0.065 * v * (1 - u);
        skin(t, 0.141 + 0.085 * u - 0.076 * v * (1 - u), 0.024 * nz * (1 - u), indigo, 0.46, sea, u);
      } else {
        // Cluster the bubbles into wavering columns with smaller motes in between.
        const k = i % 29, y = -0.42 + 1.24 * k / 28, dust = part >= 97;
        const r = dust ? 0.11 * v : 0.009 + 0.004 * (k % 6);
        put(-0.98 + 0.45 * (k % 5) + 0.09 * sin(k * 1.7) + r * cos(angle),
          y + r * sin(angle), 0.44 * cos(k) + (dust ? 0.23 * nz : 0.004 * nz),
          sea, dust ? 0.48 : 0.23, pearl, 0.5 + 0.5 * sin(angle));
      }
    }
    function makeMoon(part) {
      if (part < 64) {
        // Intersect a spherical shell with an offset circular cut. Taper both lips of the crescent.
        let x, y, cut;
        do {
          const a = random() * tau, r = 0.62 * sqrt(random());
          x = r * cos(a);
          y = r * sin(a);
          cut = (x - 0.28) ** 2 + (y - 0.13) ** 2 - 0.58 ** 2;
        } while (cut < 0);
        const z = sqrt(Math.max(0, 0.62 ** 2 - x * x - y * y)) * Math.min(1, sqrt(cut * 6));
        let relief = 0.055 * sin(27 * x + 3 * cos(13 * y)) + 0.046 * cos(38 * y + 11 * x);
        for (const [cx, cy, r] of craters) {
          const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
          if (d < 1.35) relief += d < 0.82 ? -0.18 : 0.27;
        }
        const shade = clamp(0.43 - 0.34 * x + 0.31 * y + relief, 0.12, 0.95);
        put(x - 0.12, y - 0.045, (i % 2 ? 0.61 : -0.61) * z,
          honey, shade * 0.80, moonGold, clamp(shade + 0.28, 0, 1));
      } else if (part < 86) {
        const k = i % lanterns.length, [x, y] = lanterns[k];
        const z = 0.16 * sin(1.9 * k), size = 0.051 + k % 3 * 0.017;
        if (part < 73) put(x + 0.0015 * v, y + size + u * (0.89 - 0.15 * Math.abs(x) - y - size),
          z, filament, 0.24);
        else star(x, y, z, size, gilt);
      } else {
        ring(0.97 + noise() * (part < 96 ? 0.012 : 0.083), 0.36, 0.63,
          moonGold, 0.52, -0.04, 0.009, ice, 0.5 + 0.5 * cos(angle));
      }
    }
    for (i = start; i < limit; i++) {
      const part = partOf(i);
      angle = random() * tau;
      u = random();
      v = 2 * random() - 1;
      const radial = sqrt(1 - v * v);
      nx = radial * cos(angle);
      nz = radial * sin(angle);
      const light = clamp(0.45 - 0.37 * nx + 0.51 * v + 0.28 * nz, 0, 1);
      if (name === 'tree') {
        if (part < 52) {
          const tier = Math.floor(9 * sqrt(random()));
          const t = sqrt(u), level = (tier + t) / 9;
          const a = (Math.floor(random() * 53) + tier * 0.38) * tau / 53 + noise() * 0.066;
          const r = (0.09 + 0.066 * tier) * (0.42 + 0.61 * t + noise() * 0.085);
          const y = 0.75 - tier * 0.158 - t * 0.215 + 0.025 * sin(a * 7) + noise() * 0.038;
          if (t > 0.925 && v > -0.2) put(r * cos(a), y + 0.012, r * sin(a), snow, 0.86);
          else put(r * cos(a), y, r * sin(a), pine, 1.52,
            needle, clamp(0.65 * t + light * 0.42 - level * 0.12, 0, 1));
        } else if (part < 70) {
          const a = u * tau * 2.18 + (i % 2) * PI;
          const r = 0.038 + u * 0.639 + noise() * 0.016;
          put(r * cos(a), 0.728 - u * 1.43 + noise() * 0.022, r * sin(a), gold, 0.84);
        } else if (part < 80) {
          const ball = Math.floor(random() * 28), t = 0.19 + 0.74 * sqrt(ball / 28);
          const a = ball * goldenAngle, r = 0.062 + t * 0.61, b = 0.029 + t * 0.018;
          put(r * cos(a) + b * nx, 0.74 - t * 1.46 + b * v, r * sin(a) + b * nz,
            ornaments[ball % 4], 0.47 + 0.55 * light);
        } else if (part < 88) {
          if (u < 0.9) {
            u /= 0.9;
            star(0, 0.85, 0, 0.16, [1.75, 1.45, 0.78]);
          } else put(nx * 0.12, 0.85 + v * 0.12, nz * 0.12, gold, 0.32);
        } else {
          const dust = part >= 96;
          ring(dust ? sqrt(u) * 0.84 : (i % 2 ? 0.72 : 0.83) + noise() * 0.015,
            0.105, 0, dust ? ornaments[i % 4] : (u < 0.5 ? snow : gold), 0.76, -0.82, dust ? 0.09 : 0.016);
        }
      } else if (name === 'prince') {
        if (part < 19) {
          put(0.39 * nx, -0.46 + 0.39 * v, 0.39 * nz, ochre, 0.65 + 0.53 * light, sand, light);
        } else if (part < 22) {
          const k = i % 3, r = 0.043 + k * 0.015 + noise() * 0.009;
          const x = [-0.19, 0.13, -0.04][k] + r * cos(angle);
          const y = [0.13, 0.045, -0.18][k] + r * sin(angle);
          put(x, -0.46 + y, sqrt(0.39 ** 2 - x * x - y * y), gold, 0.32);
        } else if (part < 24) ring(0.49 + noise() * 0.012, 0.29, 0.23, gold, 0.52, -0.46);
        else if (part < 27) {
          put(-0.05 + 0.015 * sin(u * PI) + nx * 0.007, -0.08 + u * 0.31, nz * 0.007, leaf, 0.6);
        } else if (part < 32) {
          const side = i % 2 ? 1 : -1, w = v * sin(PI * u);
          put(-0.04 + side * u * 0.134, 0.038 + side * 0.041 + 0.084 * u + 0.036 * w,
            0.04 * sin(PI * u) - 0.027 * w, leaf, 0.65 + 0.25 * (1 - Math.abs(v)));
        } else if (part < 52) {
          // Cupped inner petals, rolled lips and a flower inclined towards the viewer.
          const petal = Math.floor(random() * 18), layer = sqrt(petal / 18);
          const a = petal * goldenAngle + v * (1.05 - 0.47 * layer) + u * 0.58;
          const lip = u ** 6, r = 0.008 + layer * (0.04 + 0.121 * u) + 0.026 * lip;
          const h = 0.193 + u * (0.177 - 0.054 * layer) - 0.042 * v * v - 0.031 * lip * layer;
          const x = -0.05 + r * cos(a), y = h - r * sin(a) * 0.52;
          const z = r * sin(a) * 0.86 + (h - 0.19) * 0.5;
          if (u > 0.91) put(x, y, z, scarlet, 0.74, pink, (u - 0.91) / 0.09);
          else put(x, y, z, ruby, 0.21 + 0.18 * lip, scarlet, layer);
        } else if (part < 55) {
          put(-0.05 + 0.252 * cos(angle), -0.08 + noise() * 0.009, 0.252 * sin(angle), gold, 0.5);
        } else if (part < 70) {
          const stripe = part < 60;
          const a = stripe ? [0.17, 2.94, 2.63, 0.53][i % 4] + noise() * 0.023 : angle;
          const arc = Math.max(0, u - 0.5) * PI, r = 0.25 * cos(arc);
          put(-0.05 + r * cos(a), -0.08 + Math.min(u, 0.5) * 0.76 + 0.25 * sin(arc),
            r * sin(a), ice, stripe ? 0.41 : 0.105);
        } else if (part < 88) {
          // Original observatory keeper: a spherical visor and twin comet trails on a flight pack.
          if (part < 74) {
            put(0.288 + 0.065 * nx, 0.204 + 0.063 * v, 0.067 * nz,
              nx < -0.28 ? cyan : ice, nx < -0.28 ? 0.19 : 0.37);
          } else if (part < 79) {
            const r = 0.037 + 0.036 * u;
            put(0.29 + 0.04 * u + r * cos(angle), 0.148 - 0.17 * u, r * sin(angle),
              [0.38, 0.72, 1.35], 0.53);
          } else if (part < 82) {
            put(0.291 + (i % 2 ? 1 : -1) * (0.018 + 0.02 * u) + nx * 0.012,
              0.003 - 0.164 * u, nz * 0.015, ice, 0.41);
          } else {
            const side = i % 2 ? 1 : -1;
            put(0.34 + u * (0.5 + 0.055 * side), 0.107 + u * 0.24 + v * 0.013 +
              0.055 * sin(3.6 * PI * u + side * 0.52), -0.06 * sin(PI * u) + side * 0.023,
              [1.7, 1.3, 0.38], 0.55);
          }
        } else if (part < 95) {
          const k = i % 9;
          star(wishes[k][0], wishes[k][1], 0.21 * sin(k), 0.047 + k % 3 * 0.019, [1.5, 1.25, 0.72]);
        } else ring(0.92 + noise() * 0.016, 0.31, 0.67, gold, 0.65);
      } else if (name === 'butterfly') {
        makeButterfly(part);
      } else if (name === 'castle') {
        makeCastle(part);
      } else if (name === 'landscape') {
        makeLandscape(part);
      } else if (name === 'moon') {
        makeMoon(part);
      } else if (name === 'fireworks') {
        const k = i % 7, shell = shells[k];
        const ray = Math.floor(i / 7) % 233, a = ray * goldenAngle;
        const y = 1 - 2 * (ray + 0.5) / 233, r = shell[3] * (1 - u ** 2 * 0.74);
        const side = r * sqrt(1 - y * y);
        put(shell[0] + side * cos(a), shell[1] + r * y, shell[2] + side * sin(a),
          shellColors[k % 5], 1.35 - u * 0.97, snow, 0.24 * (1 - u));
      } else if (name === 'saturn') {
        if (part < 44) {
          const band = 0.5 + 0.32 * sin(v * 40) + 0.14 * cos(v * 87);
          const x = 0.46 * nx, y = 0.414 * v, z = 0.46 * nz;
          const h = y * cos(0.32) - z * sin(0.32);
          put(x * cos(0.4) - h * sin(0.4), x * sin(0.4) + h * cos(0.4),
            y * sin(0.32) + z * cos(0.32), [0.68, 0.38, 0.21], 0.45 + 0.55 * light,
            [1.54, 1.28, 0.86], 0.56 * band + 0.44 * light);
        } else {
          const r = part < 78 ? 0.555 + u * 0.245 : part < 97 ? 0.855 + u * 0.134 : 1.05 + noise() * 0.006;
          ring(r, 0.32, 0.4, gold, 0.74 + 0.25 * sin(r * 177), 0, 0.008, ice, clamp((r - 0.62) / 0.36, 0, 1));
        }
      } else if (name === 'galaxy') {
        if (part < 16) {
          const r = 0.215 * sqrt(u);
          put(r * nx, r * v, r * nz, gold, 0.44, snow, 1 - u);
        } else {
          const halo = part >= 87, r = 0.1 + 0.95 * u;
          if (!halo) angle = (i % 5) * tau / 5 + 1.98 * Math.log(r) + noise() * 0.315;
          ring(r, 0.72, -0.29, u < 0.44 ? gold : violet, halo ? 0.43 : 1.22, 0,
            halo ? 0.33 : 0.11 - 0.069 * r, u < 0.44 ? violet : [0.22, 0.78, 1.55],
            u < 0.44 ? u / 0.44 : (u - 0.44) / 0.56);
        }
      } else if (name === 'heart') {
        if (part < 84) {
          const shell = part < 57 ? 1 : 0.74;
          // Compensate for the cubic outline's vanishing speed at the two cusps.
          angle = Math.acos(2 * u - 1) * (angle < PI ? -1 : 1);
          const outline = 13 * cos(angle) - 5 * cos(2 * angle) - 2 * cos(3 * angle) - cos(4 * angle);
          const rim = Math.abs(v) < 0.11;
          put(0.86 * sin(angle) ** 3 * shell * radial, (outline + 2.1) * 0.053 * shell * radial,
            0.45 * v * shell, ruby, 0.94, rim ? gold : pink, rim ? 0.68 : light * shell);
        } else ring(0.99 + noise() * 0.014, 0.31, i % 2 ? 0.42 : -0.42, gold, 0.72);
      } else if (name === 'lotus') {
        if (part < 10) {
          put(0.15 * nx, -0.02 + v * 0.17, 0.15 * nz, gold, 0.74);
        } else if (part < 92) {
          const layer = i % 4, petals = 12 - layer * 2, t = sqrt(u);
          const a = (Math.floor(random() * petals) + 0.46 * layer) * tau / petals;
          const r = (0.985 - 0.195 * layer) * t, edge = v * sin(PI * t) ** 0.7;
          const side = edge * (0.234 - layer * 0.024);
          const z = r * sin(a) + side * cos(a);
          const h = -0.36 + (0.43 + layer * 0.215) * t * t + edge * edge * 0.155;
          put(r * cos(a) - side * sin(a), h * 0.9 - z * 0.435, z * 0.9 + h * 0.435,
            layer > 1 ? gold : pink, 0.74 + 0.47 * Math.abs(v), layer > 1 ? pink : [1.07, 0.72, 1.55], t);
        } else ring(1.01 + noise() * 0.012, 0.38, 0, gold, 0.72, -0.39);
      } else if (name === 'helix') {
        const bridge = part >= 68, t = bridge ? Math.round(u * 35) / 35 : u;
        const a = t * tau * 2.34, r = 0.37 * (bridge ? v : i % 2 ? 1 : -1);
        const fuzz = bridge ? 0.017 : 0.056;
        put(r * cos(a) + nx * fuzz, 1.88 * t - 0.94 + v * fuzz, r * sin(a) + nz * fuzz,
          bridge ? gold : i % 2 ? cyan : [1.36, 0.37, 1.12], bridge ? 0.68 : 0.84);
      } else if (name === 'wings') {
        makeWings(part);
      } else if (name === 'dragon') {
        makeDragon(part);
      } else if (name === 'whale') {
        makeWhale(part);
      } else if (name === 'ferris') {
        makeFerris(part);
      } else if (part < 64) {
        const peel = 0.007 * sin(78 * v) * cos(93 * angle) + 0.005 * noise();
        const r = radial * (0.698 + 0.009 * cos(10 * angle) + peel);
        put(r * cos(angle), 0.639 * v - 0.104 * v ** 15 - 0.09 + peel, r * sin(angle),
          amber, 0.66 + 0.53 * light, honey, light);
      } else if (part < 66) {
        put(0.05 * u + 0.022 * nx, 0.438 + 0.19 * u, 0.022 * nz, [0.69, 0.39, 0.19], 0.74);
      } else if (part < 78) {
        const side = i % 2 ? 1 : -1, w = v * sin(PI * u);
        const vein = Math.abs(v) < 0.08 || Math.abs((u - 0.14 * Math.abs(v)) * 6 % 1) < 0.073;
        put(0.04 + side * u * (0.45 + 0.068 * side), 0.59 + (0.196 + 0.083 * side) * u + 0.114 * w,
          side * (0.168 * sin(PI * u) - 0.107 * w), vein ? [0.69, 1.37, 0.39] : [0.24, 0.92, 0.38], vein ? 1 : 0.65);
      } else {
        const dust = part >= 94;
        ring(0.91 + noise() * (dust ? 0.22 : 0.018), 0.29, i % 2 ? -0.38 : 0.38, gold,
          dust ? 0.47 : 0.77, -0.04, dust ? 0.19 : 0.019, snow, 0.34 * u);
      }
    }
  }

  generate(shape);
  points.set(target);
  colors.set(targetColor);
  for (let index = 0; index < MAX_COUNT; index++) {
    const k = index % shells.length, shell = shells[k];
    const base = index * 4;
    fireOrigin[base] = shell[0];
    fireOrigin[base + 1] = shell[1];
    fireOrigin[base + 2] = shell[2];
    fireOrigin[base + 3] = k * 3 % 7 / 7;
    const phase = random() * tau, latitude = random() * 2 - 1;
    const radius = 3.1 * sqrt(random()), radial = radius * sqrt(1 - latitude * latitude);
    space[index * 3] = radial * cos(phase);
    space[index * 3 + 1] = radius * latitude;
    space[index * 3 + 2] = radial * sin(phase);
  }
  for (let index = MAX_COUNT; index < steady; index++) {
    points.set([random() * 2 - 1, random() * 2 - 1, random(), -2], index * 4);
  }

  const sparks = Array.from({ length: fireworks }, () => {
    const angle = random() * tau, speed = 0.65 + random() * 2.7;
    return { horizontal: cos(angle) * speed, vertical: sin(angle) * speed, life: 1 + random() * 1.25 };
  });
  function updateBurst() {
    let offset = steady * 4;
    function emit(left, up, size, alpha) {
      points[offset++] = left * 2 * unit / width;
      points[offset++] = 1 - 2 * (center - up * unit) / height;
      points[offset++] = size;
      points[offset++] = -3 - alpha;
    }
    for (const spark of sparks) {
      for (let step = 0; step < trail; step++) {
        const time = Math.max(0, burst - step * 0.009);
        const reach = 1 - Math.exp(-time * 2.85);
        const fade = (1 - step / trail) * Math.max(0, 1 - time / spark.life);
        emit(spark.horizontal * reach, spark.vertical * reach - 0.29 * time * time,
          step ? 4 : 8, fade * (step ? 0.62 : 1));
      }
    }
    for (const delay of [0, 0.105]) {
      const age = clamp((burst - delay) / 1.15, 0, 1);
      const radius = 3.25 * (1 - (1 - age) ** 2);
      for (let step = 0; step < ringSteps; step++) {
        const phase = tau * step / ringSteps;
        emit(radius * cos(phase), radius * sin(phase), delay ? 6 : 10, age ? (1 - age) ** 2 : 0);
      }
    }
  }

  const vertex = `
    attribute vec3 position, space, aColor;
    attribute vec4 aFireOrigin;
    attribute float aMix, seed;
    attribute vec2 aSparkle;
    uniform vec4 view, motion;
    uniform mat3 rotation;
    uniform float expansion, uSize, uBreath, uNative, uFire, uExposure, uSparkle, uBokeh, uBeat;
    uniform float uButterfly, uLandscape, uRainbow, uVortex, uGain;
    uniform vec4 uSculpt; // wings, dragon, whale, Ferris wheel morph weights
    uniform float uWheelAngle, uText;
    uniform mediump vec2 uFlash;
    uniform vec3 first, second, third;
    varying mediump vec3 color;
    varying mediump float light, flare;
    mat2 turn(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }
    vec3 spectrum(float phase) {
      return 0.55 + 0.45 * cos(phase + vec3(0.0, 2.094, 4.188));
    }
    // Share the light field between the sculpture, background stars and burst particles.
    void illuminate(vec3 pos) {
      light *= uGain;
      float phase = dot(pos, vec3(2.9, 3.7, -2.2)) - motion.x * 1.55;
      if (uRainbow > 0.01) color = mix(color, spectrum(phase), uRainbow);
      if (uFlash.x < 0.5) return;
      if (uFlash.x > 1.5 && uFlash.x < 2.5) {
        float crest = smoothstep(-0.35, 1.0, sin(phase));
        color = mix(color, spectrum(phase + motion.x + 1.2), 0.43 * crest);
        light *= 0.86 + 0.63 * crest * uFlash.y;
        flare += 0.28 * crest * aSparkle.x;
      } else {
        float blink = 0.5 + 0.5 * sin(motion.x * (10.0 + seed * 15.0) + seed * 173.0);
        float glint = pow(blink, 24.0) * uFlash.y;
        if (uFlash.x < 1.5) {
          flare = min(1.4, flare + glint * (0.32 + 0.78 * aSparkle.x));
          light *= 0.88 + 0.24 * blink + 0.77 * glint;
        } else {
          float beat = pow(0.5 + 0.5 * cos(motion.x * 12.56637), 4.0);
          float hit = clamp(beat + uBeat * 0.6, 0.0, 1.0);
          color = mix(color, spectrum(phase + seed * 6.283), 0.36 + 0.42 * glint);
          flare = clamp(flare + glint * (0.38 + 0.36 * hit), 0.0, 1.15);
          light = clamp(light * (0.82 + hit * 0.53 + glint * 0.72), 0.0, 1.05);
        }
      }
    }
    void main() {
      float time = motion.x;
      float phase = seed * 91.0;
      float pulse = sin(time * (0.8 + seed) + phase) * uBreath;
      float flash = 0.5 + 0.5 * sin(time * (6.0 + seed * 9.0) + phase);
      flare = aSparkle.x * uSparkle * (0.18 + 0.82 * flash * flash * flash * flash);
      if (aMix < 0.0) {
        gl_Position = vec4(position.xy, 0.0, 1.0);
        if (aMix <= -3.0) {
          light = -3.0 - aMix;
          flare = 0.0;
          color = vec3(1.0, 0.58 + light * 0.25, 0.19);
          illuminate(vec3(position.xy, 0.0));
          gl_PointSize = clamp((position.z + flare * 4.0) * view.w, 1.0, 36.0);
        } else {
          light = (0.29 + pulse * 0.12) * (0.45 + seed);
          color = mix(vec3(0.72, 0.81, 1.0), first, 0.23);
          illuminate(position);
          gl_PointSize = clamp((1.4 + 3.2 * position.z + flare * 5.0) * view.w, 1.0, 36.0);
        }
        return;
      }
      vec3 pos = position;
      float tint = clamp(0.5 - pos.y * 0.36 + (seed - 0.5) * 0.57, 0.0, 1.0);
      vec3 dye = mix(mix(first, second, smoothstep(0.0, 0.5, tint)), third, smoothstep(0.5, 1.0, tint));
      color = mix(dye, aColor, 0.955 * uNative);
      float part = aSparkle.y;
      if (uSculpt.x > 0.0) {
        if (part < 90.0) {
          float side = sign(pos.x);
          vec3 hinge = vec3(side * 0.065, -0.10, 0.0);
          float flap = time * 1.12 - abs(pos.x) * 0.36;
          pos -= hinge;
          pos.xz = turn(side * uSculpt.x * (0.12 + 0.40 * sin(flap))) * pos.xz;
          pos.xy = turn(side * uSculpt.x * 0.095 * cos(flap)) * pos.xy;
          pos += hinge;
        } else if (part < 94.0) {
          pos.y += 0.022 * sin(time * 1.12) * uSculpt.x;
        } else {
          float h = mod(pos.y + 0.72 + time * (0.08 + 0.09 * seed), 1.5);
          pos.y = mix(pos.y, h - 0.72, uSculpt.x);
          pos.x += 0.037 * sin(time + phase) * uSculpt.x;
          color *= mix(1.0, smoothstep(0.0, 0.14, min(h, 1.5 - h)), uSculpt.x);
        }
      }
      if (uSculpt.y > 0.0) {
        float spine = part < 62.0 ? fract(seed * 41.0) : (part < 68.0 ? 0.12 : (part < 74.0 ? 0.54 : 0.0));
        float swim = time * 2.2 - spine * 12.0;
        if (part >= 95.0) {
          vec3 pearl = pos - vec3(0.68, 0.40, 0.73);
          pearl.xy = turn(time * 1.8) * pearl.xy;
          float heat = 0.5 + 0.5 * sin(time * 3.6);
          pos = mix(pos, vec3(0.68, 0.40, 0.73) + pearl * (0.96 + 0.11 * heat), uSculpt.y);
          color *= 1.0 + uSculpt.y * 0.46 * heat;
        }
        pos += uSculpt.y * (0.038 + 0.10 * spine) * vec3(cos(swim), sin(swim), 0.75 * sin(swim + 0.6));
      }
      if (uSculpt.z > 0.0) {
        if (part < 92.0) {
          // Suppress the far eye that would otherwise shine through the translucent head.
          if (part >= 63.0 && part < 65.0) {
            color *= mix(1.0, smoothstep(-0.12, 0.12, rotation[2].z * pos.z), uSculpt.z);
          }
          float tail = clamp((1.07 - pos.x) * 0.515, 0.0, 1.0);
          float swim = time * 1.56 - 4.7 * tail;
          pos.y += uSculpt.z * (0.034 + 0.18 * tail * tail) * sin(swim);
          pos.z += uSculpt.z * 0.047 * cos(swim);
        } else {
          float h = mod(pos.y + 0.46 + time * 0.115, 1.32);
          pos.y = mix(pos.y, h - 0.46, uSculpt.z);
          pos.x += 0.044 * sin(time + 4.0 * h) * uSculpt.z;
          color *= mix(1.0, smoothstep(0.0, 0.12, min(h, 1.32 - h)), uSculpt.z);
        }
      }
      if (uSculpt.w > 0.0 && part < 76.0) {
        mat2 wheel = turn(uWheelAngle);
        if (part < 44.0) {
          vec2 hub = vec2(0.0, 0.06);
          pos.xy = hub + wheel * (pos.xy - hub);
        } else {
          float a = floor((part - 44.0) * 0.5) * 0.39269908;
          vec2 hanger = 0.78 * vec2(cos(a), sin(a));
          pos.xy += wheel * hanger - hanger;
        }
      }
      if (uText > 0.0) {
        if (part >= 70.0 && part < 88.0) flare += uText * uSparkle * 0.36 * pow(flash, 8.0);
        if (part >= 88.0) pos.y += 0.023 * uText * sin(time + phase);
      }
      if (uButterfly > 0.0) {
        if (part < 80.0) {
          float span = smoothstep(0.03, 0.85, abs(pos.x));
          float flap = sin(time * 3.1 - 0.34 * span * span) * 0.62 * span * uButterfly * sign(pos.x);
          pos.xz = mat2(cos(flap), sin(flap), -sin(flap), cos(flap)) * pos.xz;
        } else if (part >= 88.0) {
          float a = time * (0.16 + 0.13 * seed);
          pos.xy = mix(pos.xy, mat2(cos(a), sin(a), -sin(a), cos(a)) * pos.xy, uButterfly);
          pos.z += 0.085 * sin(phase + time) * uButterfly;
        }
      }
      if (uLandscape > 0.0 && part >= 72.0) {
        float ripple = sin(pos.z * 85.0 + pos.x * 5.0 - time * 2.2);
        pos.y += uLandscape * 0.009 * ripple;
        pos.x += uLandscape * 0.014 * cos(phase + time * 0.8);
        color *= 1.0 + 0.23 * ripple * uLandscape;
      }
      float fade = 1.0;
      if (uFire > 0.0) {
        float t = fract(time * 0.34 + aFireOrigin.w);
        float reach = 1.0 - exp(-5.4 * t);
        vec3 shell = mix(aFireOrigin.xyz, pos, reach);
        shell.y -= 0.32 * t * t;
        pos = mix(pos, shell, uFire);
        fade = mix(1.0, smoothstep(0.0, 0.055, t) * (1.0 - smoothstep(0.56, 1.0, t)), uFire);
      }
      float radius = length(pos);
      float age = clamp((motion.y - radius * 0.42) / 2.1, 0.0, 1.0);
      float wave = sin(age * 3.141593);
      wave *= wave;
      pos *= 1.0 + uBreath * 0.013 * sin(time * 1.2) + uBeat * 0.048 + wave * (0.2 + seed * 0.43);
      vec3 drift = vec3(sin(time + phase), cos(phase + time), sin(phase * 3.0 + time));
      pos += drift * (uBreath * 0.004 * (1.0 - 0.9 * uText) + 0.061 * wave);
      pos.y += uBreath * motion.w * radius * 0.034 * sin(time * 1.6 + pos.x * 4.0 + pos.z * 2.0);
      pos = mix(pos, space + 0.018 * uBreath * drift, expansion);
      if (uVortex > 0.0) {
        float r = length(pos.xz);
        float angle = (uVortex * 1.45) * (0.4 + r * 0.9) * sin(time * 0.9 + r);
        pos.xz = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * pos.xz;
      }
      pos = rotation * pos;
      float depth = 3.8 / max(0.15, 3.8 - pos.z);
      float blur = smoothstep(0.2, 1.1, abs(pos.z - 0.16)) * uBokeh;
      gl_Position = vec4(pos.xy * view.xy * depth * motion.z + vec2(0.0, view.z), 0.0, 1.0);
      light = (0.57 + 0.115 * pulse + uBeat * 0.28 + flare * 0.42 + expansion * 0.3) * min(depth, 1.6)
        * (1.0 - min(0.75, blur * 0.48)) * aMix * fade * uExposure;
      illuminate(pos);
      gl_PointSize = clamp((2.4 + seed * 2.4 + blur * 1.5 + flare * 10.0) * min(depth, 1.7) * view.w * uSize, 1.0, 36.0);
    }`;
  const fragment = `
    precision mediump float;
    uniform float uGlow;
    uniform float uCinema;
    uniform mediump vec2 uFlash;
    varying vec3 color;
    varying float light, flare;
    void main() {
      vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
      float dist = dot(offset, offset);
      float core = exp(-(16.0 + 56.0 * flare) * dist);
      float halo = 0.22 * exp(-5.8 * dist);
      float bloom = 0.077 * exp(-2.6 * dist) * mix(1.0, 1.24, uCinema);
      float ray = 1.0 - max(offset.x, offset.y);
      float rays = exp(-32.0 * min(offset.x, offset.y)) * flare * ray * mix(0.94, 1.12, uCinema);
      float glow = (core + uGlow * (halo + bloom + rays)) * (1.0 - smoothstep(0.58, 1.0, dist));
      float alpha = glow * light;
      if (uFlash.x > 2.5) alpha = clamp(alpha, 0.0, 0.84);
      vec3 chroma = max(vec3(0.0), mix(vec3(dot(color, vec3(0.299, 0.587, 0.114))), color, 1.12));
      gl_FragColor = vec4(mix(chroma, vec3(1.0, 0.97, 0.91), core * 0.14), alpha);
    }`;

  const rgb = hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255);
  function webgl(gl) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, 'position');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
    const enabledLocs = [];
    function attribute(name, size, stride, offset) {
      const location = gl.getAttribLocation(program, name);
      if (location >= 0) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
        if (location !== 0) enabledLocs.push(location);
      }
    }
    function buffer(data, usage) {
      const handle = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, handle);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return handle;
    }
    buffer(seeds, gl.STATIC_DRAW);
    attribute('seed', 1, 0, 0);
    // Pack the stable shape region with sparkle to stay at seven WebGL1 attributes.
    const traits = new Float32Array(total * 2);
    for (let i = 0; i < total; i++) {
      traits[i * 2] = sparkle[i];
      traits[i * 2 + 1] = partOf(i);
    }
    buffer(traits, gl.STATIC_DRAW);
    attribute('aSparkle', 2, 0, 0);
    buffer(space, gl.STATIC_DRAW);
    attribute('space', 3, 0, 0);
    buffer(fireOrigin, gl.STATIC_DRAW);
    attribute('aFireOrigin', 4, 0, 0);
    // WebGL validates every enabled attribute for the background/effects draw as well.
    const colorBuffer = buffer(total * 3 * Float32Array.BYTES_PER_ELEMENT, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, colors);
    attribute('aColor', 3, 0, 0);
    const pointBuffer = buffer(points, gl.DYNAMIC_DRAW);
    attribute('position', 3, 16, 0);
    attribute('aMix', 1, 16, 12);
    const uniforms = {};
    for (const name of ['view', 'motion', 'rotation', 'expansion', 'first', 'second', 'third',
      'uSize', 'uGlow', 'uBreath', 'uNative', 'uFire', 'uExposure', 'uSparkle', 'uBokeh', 'uBeat',
      'uButterfly', 'uLandscape', 'uRainbow', 'uVortex', 'uFlash', 'uGain',
      'uSculpt', 'uWheelAngle', 'uText', 'uCinema']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    // 电影级透明粒子拖尾残影衰减程序（保留底部星云与流星透明透出！）
    const fadeProg = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}'],
      [gl.FRAGMENT_SHADER, 'precision mediump float;uniform float uFade;void main(){gl_FragColor=vec4(0.0,0.0,0.0,uFade);}']
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(fadeProg, s);
      gl.deleteShader(s);
    }
    gl.bindAttribLocation(fadeProg, 0, 'p');
    gl.linkProgram(fadeProg);
    const fadePosLoc = gl.getAttribLocation(fadeProg, 'p');
    const fadeUni = gl.getUniformLocation(fadeProg, 'uFade');
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'position');
    let applied, visiblePoints, visibleColors, trailSafe = true, checked = false;
    const effects = points.subarray(steady * 4);
    return (magnify, changed, wind) => {
      gl.viewport(0, 0, width, height);
      if (trailSafe && params.trail > 0.02) {
        for (const loc of enabledLocs) gl.disableVertexAttribArray(loc);
        gl.useProgram(fadeProg);
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(fadePosLoc);
        gl.vertexAttribPointer(fadePosLoc, 2, gl.FLOAT, false, 0, 0);
        const keep = 0.25 + 0.68 * params.trail;
        gl.uniform1f(fadeUni, 1.0 - keep);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(program);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
        gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 16, 0);
        for (const loc of enabledLocs) gl.enableVertexAttribArray(loc);
      } else {
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      if (changed) {
        if (visibleColors?.length !== activeCount * 3) {
          visibleColors = colors.subarray(0, activeCount * 3);
          visiblePoints = points.subarray(0, activeCount * 4);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, visibleColors);
        gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, visiblePoints);
      }
      if (burst < 2.4) {
        gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, effects.byteOffset, effects);
      }
      if (applied !== palettes[palette]) {
        applied = palettes[palette];
        ['first', 'second', 'third'].forEach((key, index) => gl.uniform3fv(uniforms[key], rgb(applied[index])));
      }
      gl.uniform4f(uniforms.view, 2 * unit / width, 2 * unit / height, 1 - 2 * center / height, density * clamp(unit / density / 300, 0.6, 1.6));
      gl.uniform4f(uniforms.motion, clock, burst, magnify, wind);
      gl.uniformMatrix3fv(uniforms.rotation, false, rotation);
      gl.uniform1f(uniforms.expansion, effExpansion);
      gl.uniform1f(uniforms.uSize, params.size);
      gl.uniform1f(uniforms.uGlow, params.glow * (1 + beatSmooth * 0.32));
      gl.uniform1f(uniforms.uBreath, params.breath);
      gl.uniform1f(uniforms.uNative, nativeMix);
      gl.uniform1f(uniforms.uFire, fire);
      gl.uniform1f(uniforms.uExposure, Math.sqrt(28000 / activeCount));
      gl.uniform1f(uniforms.uSparkle, params.sparkle);
      gl.uniform1f(uniforms.uBokeh, params.bokeh);
      gl.uniform1f(uniforms.uBeat, beatSmooth);
      gl.uniform1f(uniforms.uButterfly, butterfly);
      gl.uniform1f(uniforms.uLandscape, landscape);
      gl.uniform4f(uniforms.uSculpt, animation[0], animation[1], animation[2], animation[3]);
      gl.uniform1f(uniforms.uWheelAngle, wheelAngle);
      gl.uniform1f(uniforms.uText, animation[4]);
      gl.uniform1f(uniforms.uCinema, qualityTier === 'cinema' ? 1 : 0);
      gl.uniform1f(uniforms.uRainbow, params.rainbow);
      gl.uniform1f(uniforms.uVortex, currentVortex());
      gl.uniform2f(uniforms.uFlash, flashModes.indexOf(params.flashMode), 1 + 0.2 * clamp(beatSmooth, 0, 1));
      gl.uniform1f(uniforms.uGain, pureMode ? 1.12 : 1);
      gl.drawArrays(gl.POINTS, 0, activeCount);
      gl.drawArrays(gl.POINTS, MAX_COUNT, burst < 2.4 ? total - MAX_COUNT : stars);
      if (!checked) {
        checked = true;
        if (gl.getError() !== gl.NO_ERROR) trailSafe = false;
      }
    };
  }

  function aim(tilt, turn) {
    const cx = cos(tilt), sx = sin(tilt), cy = cos(turn), sy = sin(turn);
    rotation.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
  }

  function project(left, up, depth, zoom) {
    const back = rotation[2] * left + rotation[5] * up + rotation[8] * depth;
    const perspective = 3.8 / (3.8 - back);
    const factor = unit * perspective * zoom;
    return {
      horizontal: width / 2 + factor * (rotation[0] * left + rotation[6] * depth),
      vertical: center - factor * (rotation[1] * left + rotation[4] * up + rotation[7] * depth),
      back, perspective
    };
  }

  function fallback() {
    const context = canvas.getContext('2d');
    const sprite = document.createElement('canvas');
    // Cache an RGB cube of soft point sprites instead of creating gradients each frame.
    sprite.width = 32 * 16;
    sprite.height = 16 * 16;
    const brush = sprite.getContext('2d');
    for (let n = 0; n < 512; n++) {
      const x = (n % 32) * 16, y = (n >> 5) * 16;
      const hex = toHex([(n >> 6) / 7, ((n >> 3) & 7) / 7, (n & 7) / 7]);
      const glow = brush.createRadialGradient(x + 8, y + 8, 0, x + 8, y + 8, 8);
      glow.addColorStop(0, hex);
      glow.addColorStop(0.32, hex + '70');
      glow.addColorStop(1, hex + '00');
      brush.fillStyle = glow;
      brush.fillRect(x, y, 16, 16);
    }
    let applied, gradient;
    const reach = new Float32Array(7), fall = new Float32Array(7), fade = new Float32Array(7);
    const smoothStep = t => t * t * (3 - 2 * t);
    return (magnify, changed, wind) => {
      if (applied !== palettes[palette]) {
        applied = palettes[palette];
        gradient = applied.map(rgb);
      }
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 7; k++) {
        const t = (clock * 0.34 + fireOrigin[k * 4 + 3]) % 1;
        reach[k] = fire * Math.exp(-5.4 * t);
        fall[k] = fire * 0.32 * t * t;
        fade[k] = 1 - fire + fire * smoothStep(Math.min(1, t / 0.055)) *
          (1 - smoothStep(clamp((t - 0.56) / 0.44, 0, 1)));
      }
      const limit = burst < 2.4 ? total : steady;
      const zoom = density * clamp(unit / density / 300, 0.6, 1.6);
      const expansion = effExpansion, breath = params.breath;
      for (let i = 0; i < limit;) {
        const index = i;
        // Keep earlier samples at higher densities. Jitter avoids skipping a whole arm or shell.
        if (index < MAX_COUNT) {
          const step = index < 16000 ? 3 : index < 28000 ? 6 : 9;
          i += step + (seeds[index] < 0.23 ? 1 : 0);
          if (i >= activeCount) i = MAX_COUNT;
        } else i++;
        const p = index * 4, c = index * 3, seed = seeds[index];
        let x = points[p], y = points[p + 1], z = points[p + 2];
        const weight = points[p + 3], pulse = sin(clock + seed * 80) * breath;
        if (index >= MAX_COUNT) {
          const effect = index >= steady;
          context.globalAlpha = effect ? clamp(-3 - weight, 0, 1) : 0.23 + pulse * 0.1;
          const size = density * (effect ? z : 2 + z * 3);
          const tile = effect ? 490 : 375;
          context.drawImage(sprite, tile % 32 * 16, (tile >> 5) * 16, 16, 16,
            (1 + x) * width / 2 - size / 2, (1 - y) * height / 2 - size / 2, size, size);
          continue;
        }
        const tint = clamp(1 - y * 0.72 + (seed - 0.5) * 1.14, 0, 2);
        const low = tint < 1 ? 0 : 1, frac = smoothStep(tint - low);
        let tile = 0;
        for (let k = 0; k < 3; k++) {
          const dye = gradient[low][k] * (1 - frac) + gradient[low + 1][k] * frac;
          tile = tile * 8 + Math.min(7, Math.round(7 * (dye + (colors[c + k] - dye) * nativeMix * 0.955)));
        }
        const group = index % 7;
        x += (fireOrigin[p] - x) * reach[group];
        y += (fireOrigin[p + 1] - y) * reach[group] - fall[group];
        z += (fireOrigin[p + 2] - z) * reach[group];
        const age = burst >= 3 ? 1 : clamp((burst - sqrt(x * x + y * y + z * z) * 0.42) / 2.1, 0, 1);
        const factor = (1 - expansion) * (1 + breath * sin(clock) * 0.013 + sin(PI * age) ** 2 * (0.2 + seed * 0.43));
        const { horizontal, vertical, perspective } = project(x * factor + space[c] * expansion + pulse * 0.005,
          y * factor + space[c + 1] * expansion + wind * breath * 0.03 * sin(clock + x * 4), z * factor + space[c + 2] * expansion, magnify);
        const size = zoom * params.size * (3.6 + seed * 4) * Math.min(1.7, perspective) * (0.7 + 0.3 * params.glow);
        context.globalAlpha = clamp((0.69 + pulse * 0.11) * weight * fade[group] * (pureMode ? 1.12 : 1), 0, 1);
        const sx = tile % 32 * 16, sy = (tile >> 5) * 16;
        if (sparkle[index] && params.glow) {
          const ray = params.glow * size * (1 + sin(clock * 9 + seed * 90));
          context.drawImage(sprite, sx, sy, 16, 16, horizontal - ray, vertical - zoom, 2 * ray, 2 * zoom);
          context.drawImage(sprite, sx, sy, 16, 16, horizontal - zoom, vertical - ray, 2 * zoom, 2 * ray);
        }
        context.drawImage(sprite, sx, sy, 16, 16, horizontal - size / 2, vertical - size / 2, size, size);
      }
    };
  }

  function resize() {
    density = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.width = Math.max(1, Math.round(innerWidth * density));
    height = canvas.height = Math.max(1, Math.round(innerHeight * density));
    const zen = document.body?.classList.contains('is-zen');
    const top = zen ? 0 : (byId('hudTop')?.offsetHeight || 0) * density;
    const bottom = zen ? 0 : (byId('hudBottom')?.offsetHeight || 0) * density;
    center = (height + top - bottom) / 2;
    stageHeight = Math.max(height * 0.52, height - top - bottom);
    unit = Math.min(width * 0.435, Math.max(height * 0.26, (height - top - bottom) * 0.47));
    galleryFit = Math.min(1, width / (unit * 6.4), Math.max(0.4, (height - top - bottom - 170 * density) / (unit * 2.8)));
  }

  function useFallback() {
    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
    pointers.clear();
    render = fallback();
    bindCanvas();
    resize();
  }

  function select(group, name, attribute) {
    for (const button of document.querySelectorAll(`[data-${group}]`)) {
      const selected = button.dataset[group] === name;
      button.classList.toggle('is-active', selected);
      button.setAttribute(attribute, selected);
    }
  }

  function setShape(name) {
    if (!names.includes(name) || shape === name) return;
    morphTo(name);
    select('shape', name, 'aria-selected');
  }

  function setParticleText(text, opts = {}) {
    const value = String(text ?? '').replace(/\r\n?/g, '\n').trim();
    particleText = Array.from(value).slice(0, 48).join('').trim() || '追上光，成为光';
    if (shape === 'text') morphTo('text');
    else if (opts.switchShape) setShape('text');
  }

  function morphTo(name) {
    origin.set(points.subarray(0, activeCount * 4));
    originColor.set(colors.subarray(0, activeCount * 3));
    fireStart = fire;
    butterflyStart = butterfly;
    landscapeStart = landscape;
    animationStart.set(animation);
    wheelStart = Math.atan2(sin(wheelAngle), cos(wheelAngle));
    if (name !== 'text') textMask = undefined;
    generated = activeCount;
    generate(name);
    shape = name;
    morph = 0;
    play('shape');
  }

  function assign(id, key, value) {
    const node = byId(id);
    if (node) node[key] = value;
  }
  const on = (id, event, handler) => byId(id)?.addEventListener(event, handler);
  const isHex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const toHex = channels => '#' + channels.map(n => Math.round(255 * clamp(n, 0, 1)).toString(16).padStart(2, '0')).join('');
  const sliders = {
    size: ['Size', 0.6, 2.4], glow: ['Glow', 0, 1.8], spread: ['Spread', 0, 1],
    speed: ['Speed', 0, 2.5], breath: ['Breath', 0, 2],
    rainbow: ['Rainbow', 0, 1], vortex: ['Vortex', 0, 1.5]
  };
  function updateModeButton(id, active, icon, label) {
    const button = byId(id);
    if (!button) return;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    const glyph = button.querySelector('[aria-hidden="true"]');
    if (glyph?.nextElementSibling) {
      glyph.textContent = icon;
      glyph.nextElementSibling.textContent = label;
    } else button.textContent = icon + ' ' + label;
  }
  function setFlashMode(mode) {
    const index = flashModes.indexOf(mode);
    if (index < 0) return;
    params.flashMode = mode;
    assign('tuneFlashMode', 'value', mode);
    const [icon, label] = flashLabels[index].split(' ');
    updateModeButton('flashQuickBtn', index !== 0, icon, label);
  }
  function cycleFlashMode() {
    setFlashMode(flashModes[(flashModes.indexOf(params.flashMode) + 1) % flashModes.length]);
  }
  function triggerVortex() {
    vortexStart = performance.now();
    play('burst');
  }
  function currentVortex() {
    // Use wall time so a slow GPU or a hidden tab cannot stretch the 3.5 second pulse.
    const t = (performance.now() - vortexStart) / 3500;
    return params.vortex + (t < 1 ? 1.45 * sin(PI * t) ** 2 : 0);
  }
  function prepareDensity(count) {
    if (count <= generated) return;
    generate(shape, generated, count);
    if (morph < 1) {
      // Mirror existing starting points so new particles join an in-flight transition.
      for (let i = generated; i < count; i += generated) {
        const length = Math.min(count - i, generated);
        origin.copyWithin(i * 4, 0, length * 4);
        originColor.copyWithin(i * 3, 0, length * 3);
      }
    }
    generated = count;
  }

  function setDensity(count) {
    if (![16000, 24000, 28000, 32000, MAX_COUNT].includes(count)) return;
    const select = byId('tuneDensity');
    if (select?.options && !Array.from(select.options).some(option => option.value === String(count))) {
      select.add(new Option('电影超绚烂 · ' + count.toLocaleString() + ' 粒子', String(count)));
    }
    assign('tuneDensity', 'value', String(count));
    if (count === activeCount) return;
    prepareDensity(count);
    activeCount = count;
    if (morph === 1) {
      points.set(target.subarray(0, count * 4));
      colors.set(targetColor.subarray(0, count * 3));
    }
    dirty = true;
  }

  function syncQualityTier() {
    const cinema = qualityTier === 'cinema';
    updateModeButton('qualityTierBtn', cinema, cinema ? '🎬' : '📱', cinema ? '电影超绚烂' : '流畅高颜');
    assign('tuneQualityTier', 'value', qualityTier);
  }

  function setQualityTier(tier) {
    if (tier !== 'balanced' && tier !== 'cinema') return;
    qualityTier = tier;
    if (tier === 'cinema') setDensity(defaultCount <= 16000 ? 24000 : 32000);
    else if (activeCount > 16000) setDensity(16000);
    syncQualityTier();
  }

  function setPalette(name, options = {}) {
    if (!Object.prototype.hasOwnProperty.call(palettes, name)) return;
    palette = name;
    if (!options.keepNative) params.nativeColor = false;
    assign('tuneNativeColor', 'checked', params.nativeColor);
    select('palette', name, 'aria-checked');
  }

  function setBackground(value) {
    if (!isHex(value)) return;
    const bg = value.toLowerCase();
    const glow = toHex(rgb(bg).map((c, i) => c + [15, 11, 16][i] / 255));
    const style = document.documentElement?.style;
    style?.setProperty('--bg', bg);
    style?.setProperty('--bg-deep', bg);
    style?.setProperty('--bg-glow', glow);
    if (document.body?.style) document.body.style.background =
      'radial-gradient(circle at 50% 42%, ' + glow + ' 0%, ' + bg + ' 74%)';
    assign('tuneBgColor', 'value', bg);
    select('bg', bg, 'aria-pressed');
  }

  function setParams(values = {}) {
    if (values.flashMode != null) setFlashMode(values.flashMode);
    for (const [key, [suffix, min, max]] of Object.entries(sliders)) {
      if (values[key] == null || !Number.isFinite(Number(values[key]))) continue;
      const value = params[key] = clamp(Number(values[key]), min, max);
      assign('tune' + suffix, 'value', String(value));
      assign('val' + suffix, 'textContent', key === 'size' || key === 'speed'
        ? value.toFixed(2) + 'x' : Math.round(value * 100) + '%');
    }
    if (values.trail != null && Number.isFinite(Number(values.trail))) params.trail = clamp(Number(values.trail), 0, 1);
    if (values.sparkle != null && Number.isFinite(Number(values.sparkle))) params.sparkle = clamp(Number(values.sparkle), 0, 2);
    if (values.bokeh != null && Number.isFinite(Number(values.bokeh))) params.bokeh = clamp(Number(values.bokeh), 0, 2);
    if (values.musicReact != null && Number.isFinite(Number(values.musicReact))) params.musicReact = clamp(Number(values.musicReact), 0, 1.5);
    if (values.density != null) setDensity(Number(values.density));
    if (values.background || values.bgColor) setBackground(values.background || values.bgColor);
    if (values.palette) setPalette(values.palette);
    if (isHex(values.customColor)) {
      const color = rgb(values.customColor);
      palettes.custom = [toHex(color.map(c => 0.42 + 0.58 * c)), values.customColor, toHex(color.map(c => 0.62 * c))];
      assign('tuneCustomColor', 'value', values.customColor);
      setPalette('custom');
    }
    if (values.nativeColor != null) {
      params.nativeColor = Boolean(values.nativeColor);
      assign('tuneNativeColor', 'checked', params.nativeColor);
    }
  }

  function resetTuning() {
    vortexStart = -Infinity;
    qualityTier = defaultCount <= 16000 ? 'balanced' : 'cinema';
    syncQualityTier();
    setParams({ ...defaults, density: defaultCount, background: '#06070d', palette: 'gold' });
    assign('tuneCustomColor', 'value', '#f2a256');
    showToast('已恢复星海默认参数 ✨');
  }

  function showTuning(open) {
    assign('tunePanel', 'hidden', !open);
    byId('tuneToggleBtn')?.setAttribute('aria-expanded', String(open));
  }
  on('tuneToggleBtn', 'click', () => showTuning(Boolean(byId('tunePanel')?.hidden)));
  on('tuneCloseBtn', 'click', () => showTuning(false));
  for (const [key, [suffix]] of Object.entries(sliders)) {
    on('tune' + suffix, 'input', event => setParams({ [key]: event.target.value }));
  }
  on('tuneNativeColor', 'change', event => setParams({ nativeColor: event.target.checked }));
  on('tuneCustomColor', 'input', event => setParams({ customColor: event.target.value }));
  on('tuneBgColor', 'input', event => setBackground(event.target.value));
  on('tuneDensity', 'change', event => setDensity(Number(event.target.value)));
  on('qualityTierBtn', 'click', () => setQualityTier(qualityTier === 'cinema' ? 'balanced' : 'cinema'));
  on('tuneQualityTier', 'change', event => setQualityTier(event.target.value));
  syncQualityTier();
  on('flashQuickBtn', 'click', cycleFlashMode);
  on('tuneFlashMode', 'change', event => setFlashMode(event.target.value));
  on('vortexBtn', 'click', triggerVortex);
  on('tuneResetBtn', 'click', resetTuning);
  document.querySelectorAll('[data-bg]').forEach(button => button.onclick = () => setBackground(button.dataset.bg));
  setParams({ ...defaults, density: defaultCount });

  function setAutoOrbit(enabled) {
    orbit = Boolean(enabled);
    byId('autoBtn')?.classList.toggle('is-active', orbit);
    byId('autoBtn')?.setAttribute('aria-pressed', orbit);
  }

  function setZen(enabled) {
    if (enabled) showTuning(false);
    document.body?.classList.toggle('is-zen', enabled);
    byId('hudToggleBtn')?.setAttribute('aria-pressed', enabled);
    assign('zenRestoreBtn', 'hidden', !enabled);
    assign('hudTop', 'inert', enabled);
    assign('hudBottom', 'inert', enabled);
    resize();
  }

  let toastTimer;
  function showToast(message) {
    const toast = byId('toastBanner');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-show'), 2800);
  }

  let audio, master, sound = true;
  const effects = {
    burst: 'playBloom', gather: 'playGather', photo: 'playGrab', release: 'playRelease', shape: 'playMorph'
  };
  const scores = {
    burst: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
    gather: [12, 7, 4, 0, -12], photo: [16, 23], release: [19, 12, 7], shape: [9, 14, 19]
  };
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!sound || !Audio) return;
    try {
      if (!audio) {
        audio = new Audio();
        master = audio.createGain();
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {
      sound = false;
      updateSound();
    }
  }
  if (!window.StarlightAudio) {
    for (const event of ['pointerdown', 'keydown', 'click']) document.addEventListener(event, unlock, true);
  }

  function play(kind) {
    if (window.StarlightAudio) return window.StarlightAudio[effects[kind]]();
    if (!sound || !master) return;
    const start = audio.currentTime;
    scores[kind].forEach((note, index) => {
      const time = start + index * (kind === 'burst' ? 0.064 : 0.11);
      const duration = kind === 'gather' ? 2 : 1.25;
      for (const harmonic of [1, 2.01]) {
        const tone = audio.createOscillator(), envelope = audio.createGain();
        tone.frequency.value = 329.63 * 2 ** (note / 12) * harmonic;
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(0.068 / harmonic ** 3, time + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration / harmonic);
        tone.connect(envelope).connect(master);
        tone.start(time);
        tone.stop(time + duration / harmonic);
      }
    });
  }
  function updateSound() {
    byId('soundBtn')?.classList.toggle('is-active', sound);
    assign('soundBtnIcon', 'textContent', sound ? '🔊' : '🔇');
    byId('soundBtn')?.setAttribute('aria-pressed', sound);
    if (master) master.gain.setTargetAtTime(Number(sound), audio.currentTime, 0.008);
  }
  function toggleSound() {
    if (window.StarlightAudio) return window.StarlightAudio.toggle();
    sound = !sound;
    unlock();
    updateSound();
    return sound;
  }

  const albums = { ...window.STARLIGHT_ALBUMS };
  if (!Array.isArray(albums.all)) {
    albums.all = ['scenery', 'art', 'food'].flatMap(name => Array.isArray(albums[name]) ? albums[name].slice(0, 4) : []);
  }
  const layer = byId('photoLayer'), focus = byId('photoFocus');
  let photos = [], cards = [], front = 0, focused = -1, previousFocus;
  const isPhotoFocused = () => focused >= 0;

  function setPureMode(on) {
    const changed = pureMode !== Boolean(on);
    pureMode = Boolean(on);
    if (pureMode) releasePhoto();
    document.body.classList.toggle('is-pure', pureMode);
    updateModeButton('pureModeBtn', pureMode, pureMode ? '🖼️' : '✨', pureMode ? '照片星海' : '纯粒子');
    assign('tunePureMode', 'checked', pureMode);
    if (layer) layer.hidden = pureMode;
    if (!changed) return;
    resize();
    if (!pureMode) placePhotos(cameraZoom());
    showToast(pureMode ? '✨ 已进入纯粒子殿堂模式（舞台放大 · 超级光效全开）' : '🖼️ 已切回 3D 照片星海模式');
  }
  on('pureModeBtn', 'click', () => setPureMode(!pureMode));
  on('tunePureMode', 'change', event => setPureMode(event.target.checked));
  setPureMode(false);

  function placePhotos(zoom) {
    if (pureMode || !cards.length) return;
    const totalCards = cards.length;
    const multiRing = totalCards > 12;
    const densityScale = multiRing ? clamp(1 - (totalCards - 12) * 0.012, 0.74, 1) : 1;
    const expansion = effExpansion;
    const baseRadius = 0.94 * (1 + (multiRing ? 1.48 : 1.3) * expansion);
    let best = -Infinity;
    cards.forEach((card, index) => {
      let radius = baseRadius, phase, level;
      if (multiRing) {
        // 超过 12 张（如 30 张）时自动启用三层错落立体星河环，互不遮挡、层次绝美
        const tier = index % 3;
        const perTier = Math.ceil(totalCards / 3);
        const slot = Math.floor(index / 3);
        phase = (slot + tier * 0.34) * tau / perTier + PI / 2;
        const tierY = tier === 0 ? 0.56 : tier === 1 ? 0.0 : -0.56;
        level = tierY + 0.14 * sin(phase * 2 + tier * 1.4);
        radius = baseRadius * (tier === 1 ? 1.08 : 0.94);
      } else {
        phase = index * tau / totalCards + PI / 2;
        level = 0.39 * sin(phase * 2 + 0.5) + (index % 2 ? 0.23 : -0.23);
      }
      const up = level * (1 + expansion * 0.14) + 0.025 * sin(clock + phase);
      const { horizontal, vertical, perspective, back } = project(radius * cos(phase), up, radius * sin(phase), zoom);
      const depth = clamp(0.5 + back / (2 * radius), 0, 1);
      const size = (0.62 + 0.5 * expansion) * densityScale * Math.sqrt(perspective * smooth.zoom);
      const tilt = 6.5 * sin(phase * 3 + clock * 0.32);
      card.style.transform = `translate3d(${horizontal / density}px, ${vertical / density}px, 0) translate(-50%, -50%) scale(${size}) rotateZ(${tilt}deg)`;
      card.style.opacity = 0.27 + 0.73 * depth ** 1.6;
      card.style.zIndex = Math.round(3000 + back * 1000);
      if (back > best) {
        best = back;
        front = index;
      }
    });
    cards.forEach((card, index) => card.classList.toggle('is-front', exploded && index === front));
  }

  function releasePhoto() {
    if (!isPhotoFocused()) return;
    focused = -1;
    if (focus) focus.hidden = true;
    if (layer) layer.inert = false;
    play('release');
    previousFocus?.focus?.({ preventScroll: true });
  }

  function openPhotoAt(index) {
    if (pureMode || !focus || !photos.length || !Number.isInteger(index)) return;
    if (!isPhotoFocused()) previousFocus = document.activeElement;
    focused = (index % photos.length + photos.length) % photos.length;
    const photo = photos[focused];
    assign('pfImg', 'src', photo.src);
    assign('pfImg', 'alt', photo.title || '');
    assign('pfTitle', 'textContent', photo.title || '');
    assign('pfDesc', 'textContent', photo.caption || '');
    assign('pfBadge', 'textContent', `✨ 星海胶片 · ${focused + 1} / ${photos.length}`);
    if (layer) layer.inert = true;
    focus.hidden = false;
    if (!focus.contains(document.activeElement)) focus.querySelector('button')?.focus({ preventScroll: true });
    play('photo');
  }

  function grabFrontPhoto() {
    if (pureMode) return;
    if (!photos.length) return showToast('请先点击「DIY 定制」添加你的照片吧 ✨');
    if (!isPhotoFocused()) openPhotoAt(front);
  }

  function setCustomPhotos(list) {
    if (!Array.isArray(list)) return;
    albums.custom = list.map(item => typeof item === 'string' ? { src: item } : item)
      .filter(photo => typeof photo?.src === 'string' && photo.src);
    setAlbum('custom');
  }

  function setAlbum(name) {
    if (!Array.isArray(albums[name])) return;
    releasePhoto();
    if (photos === albums.local && photos !== albums[name]) {
      photos.forEach(photo => URL.revokeObjectURL(photo.src));
      delete albums.local;
    }
    photos = albums[name];
    front = 0;
    cards = photos.map((photo, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'float-photo';
      const image = document.createElement('img');
      image.src = photo.src;
      image.alt = '';
      const title = document.createElement('span');
      title.textContent = photo.title || '';
      card.append(image, title);
      card.onclick = () => openPhotoAt(index);
      return card;
    });
    layer?.replaceChildren(...cards);
    select('album', name, 'aria-selected');
    byId('photoUploadInput')?.parentElement?.classList.toggle('is-active', name === 'local');
    placePhotos(cameraZoom());
  }

  on('photoUploadInput', 'change', event => {
    const files = Array.from(event.target.files).filter(file => file.type.startsWith('image/'));
    event.target.value = '';
    if (!files.length) return;
    albums.local?.forEach(photo => URL.revokeObjectURL(photo.src));
    albums.local = files.map(file => ({ src: URL.createObjectURL(file), title: file.name, caption: '来自你的本地相册 · 仅本次浏览可见' }));
    setAlbum('local');
  });
  assign('pfPrev', 'onclick', () => openPhotoAt(focused - 1));
  assign('pfNext', 'onclick', () => openPhotoAt(focused + 1));
  document.querySelectorAll('[data-pf-close]').forEach(control => control.onclick = releasePhoto);
  document.addEventListener('keydown', event => {
    if (!isPhotoFocused()) return;
    if (event.key === 'Escape') releasePhoto();
    else if (event.key === 'ArrowLeft') openPhotoAt(focused - 1);
    else if (event.key === 'ArrowRight') openPhotoAt(focused + 1);
    else if (event.key === 'Tab') {
      const controls = [...focus.querySelectorAll('button')];
      if (!controls.length) return;
      const next = controls.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1);
      controls[(next + controls.length) % controls.length].focus();
    } else return;
    event.preventDefault();
  });

  function triggerBurst() {
    burst = 0;
    play('burst');
  }
  function setExploded(enabled) {
    if (exploded === Boolean(enabled)) return;
    exploded = Boolean(enabled);
    const button = byId('explodeBtn');
    button?.classList.toggle('is-exploded', exploded);
    button?.setAttribute('aria-pressed', exploded);
    if (button) button.textContent = exploded ? '✨ 聚拢星海' : '💥 繁华炸开';
    if (exploded) triggerBurst();
    else {
      burst = 4;
      play('gather');
    }
  }
  function resetView() {
    yaw = 0; pitch = 0; speedX = 0; speedY = 0; scale = 1; cruise = 0;
  }
  const toggleExploded = () => setExploded(!exploded);
  window.StarlightEngine = {
    setExploded, toggleExploded, grabFrontPhoto, releasePhoto, openPhotoAt, isPhotoFocused, setAlbum, setCustomPhotos, toggleSound,
    setParams, setDensity, setBackground, resetTuning, resetView,
    setParticleText, getParticleText: () => particleText,
    setQualityTier, getQualityTier: () => qualityTier,
    setPureMode, isPureMode: () => pureMode, setFlashMode, cycleFlashMode, getFlashMode: () => params.flashMode, triggerVortex,
    getCameraSnapshot: () => ({
      rotation, expansion: effExpansion, zoom: cameraZoom(), unit, center, width, height, density,
      shape, palette, pureMode, flashMode: params.flashMode, rainbow: params.rainbow, vortex: currentVortex(),
      qualityTier, particleText, beat: beatSmooth, dualHand: { ...dualHand }
    }),
    setShape, nextShape: () => setShape(names[(names.indexOf(shape) + 1) % names.length]),
    getShape: () => shape, setPalette, triggerBurst, setAutoOrbit, showToast,
    setGestureState(state) {
      const pair = state?.dualHand;
      dualHand.active = Boolean(pair?.active);
      if (dualHand.active) {
        for (const key of ['x1', 'y1', 'x2', 'y2', 'spread']) {
          if (!Number.isFinite(pair[key])) continue;
          const value = clamp(pair[key], 0, key === 'spread' ? 1.45 : 1);
          dualHand[key] += (value - dualHand[key]) * 0.32;
        }
      }
      const active = state?.active || dualHand.active;
      if (!active && hand.active) {
        pitch += smooth.rotX;
        yaw += smooth.rotY;
        smooth.rotX = smooth.rotY = 0;
      }
      hand = active ? { ...neutral, ...state, active: true } : neutral;
    }
  };
  document.querySelectorAll('[data-shape]').forEach(button => button.onclick = () => setShape(button.dataset.shape));
  document.querySelectorAll('[data-palette]').forEach(button => button.onclick = () => setPalette(button.dataset.palette));
  assign('autoBtn', 'onclick', () => setAutoOrbit(!orbit));
  document.querySelectorAll('[data-album]').forEach(button => button.onclick = () => setAlbum(button.dataset.album));
  assign('explodeBtn', 'onclick', toggleExploded);
  assign('grabBtn', 'onclick', grabFrontPhoto);
  assign('soundBtn', 'onclick', toggleSound);
  assign('hudToggleBtn', 'onclick', () => setZen(true));
  assign('zenRestoreBtn', 'onclick', () => setZen(false));

  function bindCanvas() {
    let tap, lastTap;
    const distance = (first, second) => Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
    canvas.onpointerdown = event => {
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, event);
      speedX = speedY = 0;
      tap = pointers.size === 1 ? event : null;
    };
    canvas.onpointermove = event => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      if (tap && distance(tap, event) > 9) tap = null;
      if (pointers.size === 1) {
        const horizontal = (event.clientX - previous.clientX) * 0.006;
        const vertical = (event.clientY - previous.clientY) * 0.006;
        const seconds = Math.max(8, event.timeStamp - previous.timeStamp) / 1000;
        yaw += horizontal;
        pitch += vertical;
        speedX = clamp(vertical / seconds, -3, 3);
        speedY = clamp(horizontal / seconds, -3, 3);
      } else if (pointers.size === 2) {
        const other = [...pointers.values()].find(point => point !== previous);
        scale = clamp(scale * distance(other, event) / Math.max(1, distance(other, previous)), 0.4, 3);
      }
      pointers.set(event.pointerId, event);
    };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
      const previous = pointers.get(event.pointerId);
      if (!pointers.delete(event.pointerId)) return;
      if (event.timeStamp - previous.timeStamp > 90) speedX = speedY = 0;
      if (event.type === 'pointerup' && event.pointerType === 'touch' && tap && event.timeStamp - tap.timeStamp < 300) {
        if (lastTap && event.timeStamp - lastTap.timeStamp < 330 && distance(lastTap, event) < 30) {
          triggerBurst();
          lastTap = null;
        } else lastTap = event;
      }
      tap = null;
    };
    canvas.ondblclick = triggerBurst;
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      scale = clamp(scale * Math.exp(-event.deltaY * (event.deltaMode ? 0.045 : 0.0013)), 0.4, 3);
    }, { passive: false });
  }

  function cameraZoom() {
    // Leave room for the moving tips and the depth of the new models on portrait screens.
    const stage = pureMode ? 1.14 : 1;
    const inset = (x, y) => stage - Math.min(stage, 0.48 * width / (unit * x), 0.48 * stageHeight / (unit * y));
    const fit = stage - animation[0] * inset(1.46, 1.02) - animation[1] * inset(1.17, 1.12)
      - animation[2] * inset(1.46, 1.15) - animation[3] * inset(1.04, 1.04) - animation[4] * inset(1.14, 0.8);
    return smooth.zoom * smooth.spread * (1 + (galleryFit - 1) * effExpansion) * fit;
  }

  let frameId, lastTime, wind = 0;
  function frame(now) {
    const elapsed = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    clock += elapsed;
    burst = Math.min(4, burst + elapsed);
    const changed = dirty || morph < 1;
    dirty = false;
    if (morph < 1) {
      morph = Math.min(1, morph + elapsed / 1.35);
      const ease = morph * morph * (3 - 2 * morph);
      fire = fireStart + (Number(shape === 'fireworks') - fireStart) * ease;
      butterfly = butterflyStart + (Number(shape === 'butterfly') - butterflyStart) * ease;
      landscape = landscapeStart + (Number(shape === 'landscape') - landscapeStart) * ease;
      for (let i = 0; i < animation.length; i++) {
        animation[i] = animationStart[i] + (Number(shape === animatedShapes[i]) - animationStart[i]) * ease;
      }
      if (shape !== 'ferris') wheelAngle = wheelStart * (1 - ease);
      for (let index = 0; index < activeCount * 3; index++) {
        colors[index] = originColor[index] + (targetColor[index] - originColor[index]) * ease;
      }
      for (let index = 0; index < activeCount * 4; index++) {
        points[index] = origin[index] + (target[index] - origin[index]) * ease;
      }
    }
    if (shape === 'ferris') wheelAngle += elapsed * 0.19 * animation[3];
    if (!pointers.size) {
      if (orbit && !hand.active && !isPhotoFocused()) {
        if (shape === 'text') {
          // Ease the automatic orbit back to a readable view without cancelling manual rotation.
          const delta = 0.12 * sin(clock * 0.42) - cruise;
          cruise += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-elapsed * 3.2 * params.speed));
        } else cruise += elapsed * 0.105 * params.speed;
      }
      yaw += speedY * elapsed;
      pitch += speedX * elapsed;
      speedX *= Math.exp(-5 * elapsed);
      speedY *= Math.exp(-5 * elapsed);
    }
    const blend = 1 - Math.exp(-elapsed * (hand.active ? 11 : 6));
    wind += (Number(shape === 'lotus') - wind) * blend;
    // The gesture adapter also sends raw spread and zoom. Use one scale factor for both hands.
    const pull = dualHand.spread / 1.45;
    const gestureScale = dualHand.active ? 0.78 + 0.67 * pull : hand.zoom;
    for (const key of ['rotX', 'rotY', 'spread', 'zoom']) {
      const desired = key === 'zoom' ? scale * gestureScale : key === 'spread' && dualHand.active ? 1 : hand[key];
      smooth[key] += (desired - smooth[key]) * blend;
    }
    const expansionTarget = dualHand.active ? pull * pull * (3 - 2 * pull) : Number(exploded);
    velocity += ((expansionTarget - expansion) * 95 - velocity * 14) * elapsed;
    expansion += velocity * elapsed;
    const tuningBlend = 1 - Math.exp(-elapsed * 18);
    manualSpread += (params.spread - manualSpread) * tuningBlend;
    effExpansion = clamp(Math.max(expansion, manualSpread), 0, 1.15);
    nativeMix += (Number(params.nativeColor) - nativeMix) * tuningBlend;
    if (Math.abs(nativeMix - Number(params.nativeColor)) < 0.001) nativeMix = Number(params.nativeColor);
    const rawBeat = (window.StarlightAudio?.getPulse?.() || 0) * params.musicReact;
    beatSmooth += (rawBeat - beatSmooth) * (1 - Math.exp(-elapsed * 14));
    if (burst < 2.4) updateBurst();
    aim(pitch + smooth.rotX, yaw + smooth.rotY + cruise);
    const zoom = cameraZoom();
    render(zoom, changed, wind);
    placePhotos(zoom);
    // Prepare the next density in small batches without drawing or uploading hidden slots.
    if (generated < MAX_COUNT) prepareDensity(Math.min(generated + 1000, MAX_COUNT));
    frameId = requestAnimationFrame(frame);
  }
  function visibility() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    if (!document.hidden) frameId = requestAnimationFrame(frame);
  }
  if (!canvas) return;
  try {
    const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: true, preserveDrawingBuffer: true });
    render = gl ? webgl(gl) : fallback();
    if (gl) canvas.addEventListener('webglcontextlost', useFallback, { once: true });
    bindCanvas();
    resize();
  } catch (error) {
    console.warn('星海启用 2D 渲染', error);
    useFallback();
  }
  window.addEventListener('resize', resize);
  aim(0, 0);
  setAlbum('all');
  document.addEventListener('visibilitychange', visibility);
  visibility();
})();
