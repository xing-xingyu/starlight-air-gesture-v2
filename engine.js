(() => {
  'use strict';
  // Starlight 6.0 · Velvet Obsidian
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
  const seeds = new Float32Array(total);
  const traits = new Float32Array(total * 2);
  const normals = new Float32Array(total * 3);
  const jewelShapes = new Set(['landscape', 'castle', 'prince', 'dragon', 'wings', 'whale', 'ferris']);
  const frontalShapes = new Set(['landscape', 'wings', 'ferris', 'text']);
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
    size: 0.96, glow: 0.88, spread: 0, speed: 1, breath: 1, trail: 0.0, sparkle: 1, bokeh: 0.38,
    musicReact: 0.85, nativeColor: true, flashMode: 'off', rainbow: 0, vortex: 0
  };
  const params = { ...defaults };
  let pureMode = false, vortexStart = -Infinity;
  let butterfly = 0, butterflyStart = 0, landscape = 0, landscapeStart = 0;
  const animatedShapes = ['wings', 'dragon', 'whale', 'ferris', 'text', 'prince', 'castle'];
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
  const stone = [0.15, 0.26, 0.63], slate = [0.46, 0.64, 1.29], gilt = [1.62, 1.24, 0.54];
  const roofBlue = [0.20, 0.15, 0.65], candle = [1.72, 0.73, 0.16];
  const glass = [ruby, cyan, violet, honey];
  // Stagger the rear keep, inner spires and outer guard towers in depth.
  // Each row gives x, z, eave height, finial height and shaft radius.
  const towers = [
    [-0.035, -0.13, 0.515, 0.91, 0.127],
    [-0.302, -0.19, 0.296, 0.64, 0.103], [0.295, -0.24, 0.383, 0.744, 0.107],
    [-0.538, -0.12, 0.167, 0.453, 0.094], [0.557, -0.06, 0.122, 0.392, 0.096],
    [-0.395, 0.235, 0.036, 0.297, 0.082], [0.391, 0.22, 0.085, 0.351, 0.078],
    [-0.607, 0.374, -0.118, 0.104, 0.084], [0.597, 0.367, -0.085, 0.162, 0.085]
  ];
  // Hand-cut skylines, ordered from the distant azurite peaks to the pavilion bluff.
  // Short reversals of x form overhangs. Crown indices select only the gilded summits.
  const ranges = [
    { z: -0.64, depth: 0.26, lean: 0.042, rock: [0.12, 0.23, 0.69], edge: [0.35, 0.60, 1.44],
      crowns: [3, 7, 10, 15], ridge: [
        [-1.08, -0.14], [-0.97, 0.29], [-0.84, 0.33], [-0.75, 0.60], [-0.67, 0.47],
        [-0.43, 0.18], [-0.32, 0.42], [-0.24, 0.68], [-0.17, 0.60], [-0.12, 0.83],
        [-0.04, 0.91], [0.02, 0.87], [0.054, 0.55], [0.18, 0.28], [0.27, 0.37],
        [0.34, 0.63], [0.43, 0.51], [0.55, 0.26], [0.78, 0.34], [0.98, 0.11], [1.08, -0.14]] },
    { z: -0.31, depth: 0.32, lean: -0.073, rock: [0.06, 0.38, 0.38], edge: [0.24, 1.24, 0.77],
      crowns: [2, 5, 6, 10], ridge: [
        [-1.01, -0.30], [-0.94, 0.07], [-0.84, 0.26], [-0.76, 0.19], [-0.66, 0.42],
        [-0.61, 0.69], [-0.51, 0.75], [-0.46, 0.69], [-0.48, 0.43], [-0.38, 0.27],
        [-0.31, 0.38], [-0.26, 0.32], [-0.24, 0.11], [-0.14, 0.05], [0.04, -0.29]] },
    { z: -0.14, depth: 0.37, lean: 0.088, rock: [0.06, 0.32, 0.47], edge: [0.39, 1.29, 0.73],
      crowns: [3, 6, 7, 11], ridge: [
        [0.05, -0.39], [0.21, -0.16], [0.19, 0.04], [0.28, 0.17], [0.39, 0.10],
        [0.45, 0.45], [0.51, 0.54], [0.59, 0.56], [0.58, 0.32], [0.68, 0.21],
        [0.75, 0.27], [0.82, 0.40], [0.89, 0.34], [0.96, 0.03], [1.00, -0.39]] },
    { z: 0.17, depth: 0.28, lean: -0.055, rock: [0.43, 0.26, 0.13], edge: [0.83, 1.02, 0.39],
      ridge: [[-0.92, -0.49], [-0.88, -0.16], [-0.82, -0.07], [-0.75, -0.10],
        [-0.67, -0.20], [-0.60, -0.15], [-0.51, -0.14], [-0.37, -0.15],
        [-0.34, -0.18], [-0.36, -0.32], [-0.22, -0.35], [-0.15, -0.49]] }
  ];
  const river = [0.11, 0.65, 0.86], jade = [0.28, 0.86, 0.62], sunrise = [1.52, 1.18, 0.52];
  const valleyClouds = [[-0.25, 0.21, -0.36, 0.34], [0.41, 0.32, -0.26, 0.27],
    [0.09, -0.035, -0.025, 0.40], [0.67, -0.11, 0.17, 0.24]];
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
    const jewel = jewelShapes.has(name);
    for (let j = start; j < limit; j++) {
      normals[3 * j] = normals[3 * j + 1] = 0;
      normals[3 * j + 2] = 1;
      traits[2 * j] = jewel ? 0 : Number((seeds[j] * 73) % 1 < 0.095);
      traits[2 * j + 1] = partOf(j);
    }
    if (name === 'text') return generateText(start, limit);
    let i, angle, u, v, nx, nz;
    function putNormal(x, y, z) {
      const length = sqrt(x * x + y * y + z * z);
      if (length < 1e-6) return;
      normals[3 * i] = x / length;
      normals[3 * i + 1] = y / length;
      normals[3 * i + 2] = z / length;
    }
    function hero() { traits[2 * i] = 1; }
    // Leave integer region IDs intact for the other animations during a morph.
    function setPhase(t) { traits[2 * i + 1] += clamp(t, 0, 0.999); }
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
      if (part < 19) {
        // 双主轮圈 + 内环钢梁 + X 型交叉桁架（机械精密感！）
        if (part < 13) {
          const inner = part >= 9;
          const r = (inner ? 0.695 : 0.785) + 0.005 * v;
          put(r * cos(angle), 0.06 + r * sin(angle), 0.085 * side,
            inner ? ice : gilt, inner ? 0.58 : 0.72, snow, 0.25 * u);
          putNormal(cos(angle) * 0.5, sin(angle) * 0.5, side * 0.7);
        } else {
          // 轮圈间 32 组 X 型斜拉桁架
          const seg = Math.floor(random() * 32), a0 = seg * tau / 32, a1 = (seg + 1) * tau / 32;
          const cross = i % 2 ? 1 : -1;
          const r = 0.695 + 0.090 * (cross > 0 ? u : 1 - u);
          const a = a0 + (a1 - a0) * u;
          const z = (part >= 16 ? (u * 2 - 1) : side) * 0.085;
          put(r * cos(a), 0.06 + r * sin(a), z, ice, 0.54, gilt, 0.35);
          putNormal(cos(a) * 0.4, sin(a) * 0.4, 0.85);
        }
      } else if (part < 32) {
        // 24 根交叉预应力钢索辐条（前倾 + 后倾交叉拉紧！）
        const sp24 = Math.floor(random() * 24), baseA = sp24 * tau / 24;
        const twist = (sp24 % 2 ? 1 : -1) * 0.11;
        const a = baseA + twist * (1 - u);
        const r = 0.115 + u * 0.67;
        put(r * cos(a) + 0.002 * nx, 0.06 + r * sin(a) + 0.002 * v,
          side * (0.042 + u * 0.043), ice, 0.48, neon[sp24 % 5], u * 0.75);
        putNormal(0, 0, side);
      } else if (part < 38) {
        // 精雕中央轮毂轴承环 + 放射星核
        const r = part < 35 ? 0.115 + 0.006 * v : 0.088 * sqrt(u);
        put(r * cos(angle), 0.06 + r * sin(angle), side * (0.125 - 0.055 * u),
          gilt, part < 35 ? 0.82 : 0.62, snow, 1 - r * 6);
        putNormal(0, 0, side);
        if (part === 34 && i % 8 === 0) hero();
      } else if (part < 44) {
        // 沿轮圈分段追逐闪烁的 128 颗霓虹彩灯（GPU 实时流光追逐！）
        const bulb = Math.floor(random() * 128), a = bulb * tau / 128;
        put(0.826 * cos(a) + 0.006 * nx, 0.06 + 0.826 * sin(a) + 0.006 * v,
          0.088 * side, neon[bulb % 5], 0.96);
        putNormal(cos(a), sin(a), side * 0.6);
        setPhase(bulb / 128);
        if (bulb % 4 === 0 && i % 3 === 0) hero();
      } else if (part < 76) {
        // 16 座透空窗格玻璃吊舱 + 顶部鎏金吊舱铰链（转动时永远垂直重力！）
        const cabin = Math.floor((part - 44) / 2), a = cabin * tau / 16;
        const x = 0.785 * cos(a), y = 0.06 + 0.785 * sin(a);
        const tint = neon[cabin % 5], upper = part % 2 === 0;
        if (upper && u < 0.22) {
          // 顶部悬吊铰链与横轴
          put(x + 0.022 * v, y - 0.048 * (u / 0.22), 0.115 + 0.025 * nx, gilt, 0.74);
          putNormal(0, 0.3, 0.95);
        } else if (upper && u < 0.58) {
          // 透空玻璃窗格立柱（4 根清晰窗棂 + 暖光内室）
          const post = i % 4, pa = post * PI * 0.5 + PI * 0.25;
          const tWin = (u - 0.22) / 0.36;
          put(x + 0.056 * cos(pa), y - 0.050 - 0.058 * tWin, 0.115 + 0.042 * sin(pa),
            post % 2 ? snow : tint, 0.78);
          putNormal(cos(pa), 0, sin(pa));
        } else {
          // 吊舱弧形顶盖与底部舱座
          const r = upper ? 0.068 * sqrt(u) : 0.062 * (1 - 0.22 * u * u);
          const cy = y - (upper ? 0.036 + 0.016 * u : 0.106 + 0.042 * u);
          put(x + r * cos(angle), cy, 0.115 + 0.75 * r * sin(angle), tint, 0.68, snow, upper ? 0.28 : 0.12);
          putNormal(cos(angle), upper ? 0.55 : -0.45, sin(angle));
        }
      } else if (part < 90) {
        // 双层 A 字钢结构塔架 + 横向加固梁
        const beam = part >= 87, leg = beam ? (part === 87 ? 0.48 : 0.82) : u;
        const lx = (beam ? v : side) * 0.50 * leg + 0.010 * nx;
        const ly = 0.06 - 0.98 * leg + 0.008 * v;
        const lz = (random() < 0.5 ? -1 : 1) * (0.145 + 0.105 * leg) + 0.008 * nz;
        put(lx, ly, lz, ice, beam ? 0.62 : 0.54, gilt, leg);
        putNormal(side * 0.3, 0.2, 0.9);
      } else {
        // 底部滨水灯带环 + 破碎星光水面微光倒影
        const reflect = part >= 95;
        if (reflect) {
          const rx = 0.78 * v, rz = 0.15 + 0.45 * u;
          const wv = sin(42 * rz + 6 * rx);
          put(rx, -0.94 - 0.04 * rz + 0.008 * wv, rz, neon[Math.floor(Math.abs(rx) * 6) % 5],
            0.34 + 0.22 * Math.max(0, wv), gilt, 0.28);
          putNormal(0, 1, 0.2);
        } else {
          const r = 0.72 + noise() * 0.014;
          put(r * cos(angle), -0.92 + 0.007 * v, 0.60 * r * sin(angle), gilt, 0.68, snow, 0.35);
          putNormal(0, 1, 0.2);
        }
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
      const jadeScale = [0.09, 1.22, 0.74], lacquer = [1.32, 0.095, 0.045];
      const pearl = [1.85, 1.56, 0.89], ivory = [1.38, 1.32, 1.11];
      const side = i % 2 ? 1 : -1;
      if (part < 62) {
        const limbs = part >= 50, plume = part >= 46 && !limbs;
        const mane = part >= 39 && !plume && !limbs, belly = part >= 30 && part < 36;
        // Each continuous scallop spans a staggered scale cell. Trace the lip separately
        // from its recessed face, with fewer, wider, transverse plates on the belly.
        const row = Math.floor(random() * 8), edge = part >= 18 && part < 30;
        const cell = Math.floor(u * 42);
        let t = u, arc = (row + 0.5 + 0.5 * v - 4) * 0.56;
        if (limbs) t = part < 56 ? 0.105 : 0.46;
        else if (plume) t = 1;
        else if (mane) t = (Math.floor(random() * 52) + 0.5) / 52;
        else if (belly) {
          arc = PI + 0.90 * v;
          t = (Math.floor(u * 34) + (part < 34 ? random() * 0.86 : 0.90) + 0.098 * v * v) / 34;
        } else if (part < 30) {
          const lip = 0.56 * (1 - v * v) + 0.5 * (row % 2);
          t = (cell + lip + (edge ? 0 : random())) / 43;
        } else arc = side * (0.23 + 0.075 * cos(t * tau * 42));
        setPhase(t);
        const a = 9.62 * t - 0.14, c = cos(a), s = sin(a);
        const x = -0.68 * s, y = 0.50 - 1.26 * t + 0.055 * sin(19.24 * t), z = 0.49 * c;
        // Orthonormal tangent, lateral and dorsal axes follow the pitched elliptical coil.
        const dx = -6.5416 * c, dy = -1.26 + 1.0582 * cos(19.24 * t), dz = -4.7138 * s;
        const flat = sqrt(dx * dx + dz * dz), len = sqrt(flat * flat + dy * dy);
        const tx = dx / len, ty = dy / len, tz = dz / len;
        const lx = dz / flat, lz = -dx / flat;
        const ux = ty * lz, uy = flat / len, uz = -ty * lx;
        const radius = 0.123 - 0.103 * t ** 2.25;
        if (limbs) {
          // Two pairs of flexed limbs, each with a knuckled wrist and three hooked talons.
          const k = (part - 50) % 6, sign = k < 3 ? -1 : 1, claw = k % 3 === 2;
          const bend = claw ? 1 : u, toe = claw ? Math.floor(random() * 3) - 1 : 0;
          const reach = 0.116 * bend - 0.127 * sin(PI * bend) + (claw ? 0.112 * u : 0);
          const span = sign * (0.067 + 0.215 * bend + 0.045 * toe * u);
          const drop = 0.207 * bend + (claw ? 0.057 * u * u - 0.036 * sin(PI * u) : 0);
          const r = claw ? 0.016 * (1 - u) : 0.047 - 0.025 * u + 0.014 * cos(2 * PI * u) ** 2;
          putNormal(nx, v, nz);
          put(x + lx * span - tx * reach + r * nx, y - drop + r * v,
            z + lz * span - tz * reach + r * nz, claw ? gilt : jadeScale, claw ? 0.92 : 0.76,
            claw ? ivory : honey, claw ? u : 0.52 * u ** 4);
        } else if (plume || mane) {
          // Individually swept flame tongues and a fanned, feathered tail.
          const strand = Math.floor(random() * 11) - 5;
          const sweep = plume ? (0.48 - 0.042 * Math.abs(strand)) * u : radius * 1.44 * u;
          const rise = plume ? (0.18 + 0.041 * strand) * u + 0.048 * sin(7 * u + strand * 0.33) * u
            : radius * (0.88 + (1.06 + 0.20 * sin(77 * t)) * u - 0.33 * sin(tau * u));
          const width = plume ? strand * 0.018 * u + 0.024 * v * sin(PI * u)
            : radius * (0.34 * v * (1 - u) + 0.17 * sin(121 * t) * u);
          const face = width < 0 ? -1 : 1;
          putNormal(lx * face + ux, uy, lz * face + uz);
          put(x + tx * sweep + ux * rise + lx * width, y + ty * sweep + uy * rise,
            z + tz * sweep + uz * rise + lz * width, lacquer, 0.75, gilt, u ** 1.7);
        } else {
          const h = cos(arc), w = sin(arc);
          const rx = h * ux + w * lx, ry = h * uy, rz = h * uz + w * lz;
          const ridge = part >= 36, r = radius * (ridge ? 1.10 : edge || part >= 34 ? 1.055 : 1);
          const tint = belly ? honey : ridge ? gilt : h > 0.77 || (cell + row * 2) % 9 === 0 ? lacquer : jadeScale;
          if (part === 38) hero();
          putNormal(rx, ry, rz);
          put(x + r * rx, y + r * ry, z + r * rz, tint, (edge || ridge ? 1.07 : 0.84) * (1 - 0.42 * t ** 4),
            gilt, belly ? (part < 34 ? 0.63 : 1) : edge ? (h > 0.46 ? 0.88 : 0.36) : 0);
        }
        return;
      }
      if (part >= 95) {
        if (part < 98) {
          const r = part === 97 ? 0.072 * Math.cbrt(u) : 0.075;
          if (part < 97) hero();
          putNormal(nx, v, nz);
          put(0.635 + r * nx, 0.35 + r * v, 0.69 + r * nz, pearl, 0.86, honey, r * 9);
        } else {
          const a = Math.floor(random() * 9) * tau / 9 + 1.18 * u;
          const r = 0.079 + 0.084 * u * u + 0.015 * v * (1 - u);
          putNormal(cos(a), sin(a), 0.72);
          put(0.635 + r * cos(a), 0.35 + r * sin(a), 0.69 + 0.036 * sin(3 * a),
            gilt, 0.74 - 0.49 * u, lacquer, u);
        }
        return;
      }
      // 33% of the samples sculpt the face in a three-quarter profile.
      function head(f, h, w, color, weight, nf, nh, nw, end, mix) {
        putNormal(0.9 * nf - 0.436 * nw, nh, 0.436 * nf + 0.9 * nw);
        put(0.095 + 0.9 * f - 0.436 * w, 0.50 + h, 0.485 + 0.436 * f + 0.9 * w,
          color, weight, end, mix);
      }
      if (part < 69) {
        head(0.177 * nx, 0.148 * v, 0.166 * nz, jadeScale, 0.76,
          nx / 0.177, v / 0.148, nz / 0.166, lacquer, 0.58 * Math.max(0, v));
      } else if (part < 76) {
        // Separate maxilla and dropped mandible. The gold lip lines frame a dark gape.
        const lower = part === 72 || part === 73 || part === 75, lip = part >= 74;
        const f = 0.069 + (lower ? 0.253 : 0.297) * u;
        const h = lower ? -0.088 - 0.106 * u : 0.012 - 0.042 * u + 0.017 * sin(PI * u * 2.5);
        const r = (lower ? 0.096 : 0.115) * (1 - 0.27 * u) * sqrt(1 - u ** 12);
        const b = lip ? (lower ? 0.49 : -0.61) : sin(angle), w = lip ? side * 0.83 : cos(angle);
        head(f, h + r * b * (lower ? 0.37 : 0.58), r * w, lip ? gilt : lower ? lacquer : jadeScale,
          lip ? 0.88 : 0.70, u ** 10 + 0.13, b * (lower ? 2.7 : 1.72), w, gilt, 0.32 * u);
      } else if (part < 78) {
        const tooth = Math.floor(random() * 4), lower = part === 77;
        const f = 0.158 + tooth * 0.053, r = 0.012 * (1 - u);
        const h = lower ? -0.105 - 0.023 * tooth : -0.049 - 0.004 * tooth;
        head(f - 0.018 * u * u + r * cos(angle), h + (lower ? 1 : -1) * u * (tooth === 3 ? 0.061 : 0.029),
          side * 0.068 + r * sin(angle), ivory, 0.97, cos(angle), lower ? 0.24 : -0.24, sin(angle));
      } else if (part === 78) {
        hero();
        head(0.117 + 0.033 * nx, 0.043 + 0.017 * v - 0.009 * nx, side * (0.121 + 0.012 * nz),
          honey, 1.24, 0.55, 0.12, side, pearl, 1 - Math.abs(nx));
      } else if (part < 81) {
        head(0.172 - 0.20 * u, 0.055 + 0.073 * u + 0.013 * v, side * (0.078 + 0.104 * sin(2 * u) + 0.013 * nz),
          gilt, 0.88, 0.56, 0.75, side, lacquer, u);
      } else if (part < 85) {
        // Main beams and three tapering tines per antler.
        const branch = part < 83 ? 0 : 1 + Math.floor(random() * 3);
        const t = branch ? 0.09 + 0.203 * branch : u;
        const r = branch ? 0.012 * (1 - u) : 0.021 * (1 - u);
        head(-0.026 - 0.268 * t ** 1.45 + (branch ? 0.078 * u : 0) + r * cos(angle),
          0.103 + 0.258 * t + (branch ? 0.109 * u : 0),
          side * (0.077 + 0.119 * t + 0.025 * sin(tau * t)) + r * sin(angle),
          honey, 0.86, cos(angle), 0.18, sin(angle), gilt, branch ? u : t);
      } else if (part < 90) {
        const lock = Math.floor(random() * 9) - 4;
        head(-0.273 * u, 0.029 * lock - 0.066 * u + 0.047 * sin(6 * u + 0.47 * lock) * u + 0.012 * v,
          side * (0.117 + 0.098 * sin(2.6 * u) + 0.022 * nz * (1 - u)),
          lacquer, 0.81, -0.26, lock * 0.27, side, gilt, u ** 1.45);
      } else if (part < 93) {
        head(0.312 + 0.191 * sin(PI * u) - 0.53 * u, -0.035 + 0.100 * sin(tau * u) - 0.077 * u + 0.003 * v,
          side * (0.063 + 0.36 * u) + 0.003 * nz, gilt, 0.97, 0.5, 0.45, side, ivory, 0.32 * u);
      } else if (part === 93) {
        head(0.108 + 0.226 * u, 0.088 - 0.061 * u + 0.016 * cos(tau * u), 0.018 * v,
          jadeScale, 0.87, 0.37, 1, v, gilt, u);
      } else {
        head(0.322 + 0.024 * cos(angle), 0.034 + 0.013 * sin(angle), side * (0.048 + 0.012 * sin(angle)),
          honey, 0.87, 0.62, 0.63, side);
      }
    }
    function makeCastle(part) {
      const side = random() < 0.5 ? -1 : 1;
      const tower = i % towers.length;
      const [x, z, eave, top, radius] = towers[tower];
      const rows = tower < 3 ? 3 : tower < 7 ? 2 : 1;
      const c = cos(angle), s = sin(angle);
      // Lancets have parallel jambs below a pair of arcs meeting at a cusp.
      const lancet = t => 1 - clamp((t - 0.6) / 0.4, 0, 1) ** 1.6;
      if (part < 20) {
        const floor = tower < 3 ? -0.20 : -0.544;
        const y = floor + (eave - floor) * u;
        const row = Math.floor((eave - y) / 0.152);
        const t = (y - eave + 0.152 * row + 0.143) / 0.098;
        const recess = row < rows && t > 0 && t < 1 && Math.abs(cos(3 * angle)) < sin(0.62 * lancet(t));
        putNormal(c, 0, s);
        put(x + radius * c, y, z + radius * s, stone, recess ? 0.06 : 0.84, slate, 0.36 * u);
      } else if (part < 28 || (part >= 45 && part < 54)) {
        // Curved spire flanks with eight radiating gold ribs and twin cornices.
        const trim = part >= 50, rib = part >= 45 && !trim;
        const a = rib ? Math.round(angle * 8 / tau) * tau / 8 : angle;
        const t = rib ? u : sqrt(u);
        const r = radius * (trim ? 1.12 : 1.29 * t * (0.77 + 0.23 * t));
        const y = trim ? eave - (side > 0 ? 0.036 : 0) : top - (top - eave) * t;
        putNormal(cos(a), trim ? 0 : radius * 1.29 * (0.77 + 0.46 * t) / (top - eave), sin(a));
        put(x + r * cos(a), y, z + r * sin(a), rib ? gilt : trim ? slate : roofBlue,
          rib ? 0.75 : 0.92, ice, trim ? 0.38 : rib ? 0 : 0.23 * t);
      } else if (part < 37 || (part >= 54 && part < 59)) {
        // Sample the perimeter by wall length. Leave the gate clear through the front wall.
        const front = random() < 0.61, along = front ? 0.66 : 0.42;
        const step = along / (front ? 10 : 6);
        const k = front && side > 0 ? Math.sign(v || 1) * (0.16 + 0.5 * Math.abs(v)) : v * along;
        const merlon = part >= 55;
        const h = merlon ? (Math.round(k / step) + 0.28 * sin(angle)) * step : k;
        const y = part < 37 ? -0.552 + 0.246 * u : merlon ? -0.306 + 0.052 * u : -0.314;
        putNormal(front ? 0 : side, 0, front ? side : 0);
        put(front ? h : side * 0.66, y, front ? side * 0.42 : h,
          part < 37 ? stone : slate, 0.9, ice, merlon ? u * 0.35 : 0);
      } else if (part === 41) {
        putNormal(side, 0, 0);
        put(side * 0.29, -0.31 + u * 0.482, 0.283 * v, stone, 0.93, slate, 0.29);
      } else if (part < 45) {
        const gable = part < 42, h = 0.29 * v;
        const roof = 0.172 + 0.236 * (1 - Math.abs(v));
        const y = gable ? -0.31 + u * (roof + 0.31) : roof;
        const cutout = gable && side > 0 && h * h + (y - 0.084) ** 2 < 0.018;
        putNormal(gable ? 0 : Math.sign(v) * 0.236, gable ? 0 : 0.29, gable ? side : 0);
        put(h, y, gable ? 0.283 * side : 0.29 * (2 * u - 1), gable ? stone : roofBlue,
          cutout ? 0 : 0.93, slate, gable ? 0.29 : 0.54);
      } else if (part < 63) {
        const jamb = part < 61, opening = 0.105 * lancet(u);
        const h = jamb ? opening + (v > 0 ? 0.013 : 0) : opening + random() * (0.164 - opening);
        const flank = !jamb && v < -0.4;
        putNormal(flank ? side : 0, 0, flank ? 0 : 1);
        put(side * (flank ? 0.164 : h), -0.552 + 0.363 * u, flank ? 0.42 + random() * 0.086 : jamb ? 0.522 : 0.506,
          jamb ? gilt : slate, jamb ? 0.79 : 0.92);
      } else if (part < 66) {
        const step = Math.floor(12 * u);
        const rail = part === 65;
        putNormal(0, 1, 0.4);
        put((rail ? side : v) * (0.119 + step * 0.005), -0.548 - 0.012 * step + (rail ? 0.018 : 0),
          0.515 + 0.021 * step, rail ? gilt : ice, rail ? 0.61 : 0.74);
      } else if (part < 70) {
        // Paired flying buttresses spring from the nave into four outer piers.
        const pier = part === 69;
        const t = pier ? 1 : u;
        const h = 0.254 + 0.224 * t;
        const y = pier ? -0.302 + 0.19 * u : 0.164 - 0.277 * t * t;
        putNormal(pier ? side : side * 0.554 * t, pier ? 0 : 0.224, 0.3);
        put(side * h, y - (pier ? 0 : 0.035 * random()), (i % 2 ? 0.282 : -0.266) + v * 0.017,
          slate, 0.96, ice, 0.5);
      } else if (part < 78 || part === 92 || part === 93) {
        const row = Math.floor(random() * rows);
        const frame = part < 73, mullion = part === 73;
        const a = PI / 2 + Math.floor(random() * 6) * tau / 6 +
          (frame ? side : mullion ? 0 : v) * 0.204 * lancet(u);
        const r = radius * (frame || mullion ? 1.024 : 0.975);
        putNormal(cos(a), 0, sin(a));
        if (part >= 92) hero();
        put(x + r * cos(a), eave - 0.143 - 0.152 * row + 0.098 * u, z + r * sin(a),
          frame ? gilt : mullion ? slate : candle, mullion ? 0.55 : 1.02, gilt, 0.55 * (1 - u));
      } else if (part < 83) {
        const ridge = part < 80;
        const h = ridge ? 0.29 * u : 0.186 + 0.056 * (i % 2) + v * 0.016 * lancet(u);
        putNormal(0, 0, 1);
        put(side * h, ridge ? 0.408 - 0.236 * u : -0.177 + 0.312 * u, 0.292,
          ridge ? ice : candle, 0.94, gilt, 0.38);
      } else if (part < 87 || part === 91) {
        // Twelve stained-glass petals between tracery rings and a central boss.
        const petal = Math.floor(random() * 12);
        const a = petal * tau / 12 + (part === 91 ? side : v) * 0.245 * sin(PI * u);
        const ring = part === 83, r = ring ? (side > 0 ? 0.134 : 0.024) : 0.024 + 0.103 * u;
        putNormal(0, 0, 1);
        if (part === 91) hero();
        put(r * cos(ring ? angle : a), 0.084 + r * sin(ring ? angle : a), 0.302,
          ring || part === 91 ? gilt : glass[petal % 4], 1.07);
      } else if (part < 90) {
        const r = 0.823 + 0.018 * v;
        putNormal(c, 0.4, s / 0.79);
        put(r * c, -0.551 - 0.081 * u, 0.79 * r * s, stone, 0.83, ice, u < 0.14 ? 0.61 : 0);
      } else if (part < 95) {
        const tip = part === 90;
        if (tip) hero();
        putNormal(nx, v, nz);
        put(x + (tip ? 0.012 * nx : 0), top + (tip ? v * 0.018 : 0.077 * u),
          z + (tip ? 0.012 * nz : 0), gilt, tip ? 1.24 : 0.73);
      } else if (part < 97) {
        setPhase(u);
        putNormal(-0.55 * cos(7 * u), 0, 1);
        put(x + 0.114 * u, top + 0.056 + 0.019 * v * (1 - u) + 0.009 * sin(7 * u),
          z + 0.012 * sin(7 * u), honey, 0.91, gilt, u);
      } else {
        const r = part === 97 ? 0.939 : 0.84 + 0.093 * u;
        putNormal(0, 1, 0);
        put(r * c, -0.636 + 0.004 * v, 0.79 * r * s, part === 97 ? ice : stone,
          part === 97 ? 0.63 : 0.49, candle, Math.max(0, cos(16 * angle)) ** 8 * 0.52);
      }
    }
    const ivory = [1.55, 1.50, 1.42], plumeGold = [1.62, 1.24, 0.52];
    const skyBlue = [0.52, 1.08, 1.65], twilight = [1.05, 0.65, 1.58];
    function makeWings(part) {
      if (part >= 94) {
        // 缓降的圣洁飘落独立小羽毛（不再是无序噪点！）
        const k = i % 10, fx = (k % 2 ? 1 : -1) * (0.24 + (k % 5) * 0.20);
        const fy = -0.62 + ((k * 0.19 + u * 0.08) % 1.35);
        const fz = 0.22 * sin(k * 1.7);
        const featherW = 0.016 * sin(PI * u);
        put(fx + 0.075 * (u - 0.5) + featherW * v, fy + 0.028 * sin(PI * u), fz + 0.012 * nz,
          ivory, 0.56, skyBlue, u);
        putNormal(0, 0.3, 0.95);
        return;
      }
      if (part >= 90) {
        // 悬浮圣光鎏金光环（高光星芒）
        ring(0.205 + 0.005 * v, 0.26, 0, plumeGold, 0.76, 0.72, 0.005, ivory, 0.35 * u);
        putNormal(0, 0.3, 0.95);
        if (part === 93 && i % 6 === 0) hero();
        return;
      }
      // 独立雕刻三层立体羽翼（飞羽 / 次级飞羽 / 覆羽），严格拉开前后景深并保留羽毛间的黑色缝隙！
      const side = i % 2 ? 1 : -1;
      const tier = part < 48 ? 0 : part < 74 ? 1 : 2;
      // 控制每层羽毛根数，确保每根羽毛高密度刻画羽轴、羽缘与分叉羽尖
      const count = tier === 0 ? 11 : tier === 1 ? 13 : 12;
      const quill = Math.floor(random() * count);
      const s = part < 7 ? u : quill / (count - 1), bow = sin(PI * s);
      const x = 0.085 + 1.02 * s, y = -0.06 + 0.85 * sin(PI * s / 2) - 0.04 * sin(tau * s);
      const z = 0.21 * bow - 0.10 * s;
      if (part < 7) {
        // 圣洁肩骨主脊
        put(side * (x + 0.018 * nx), y + 0.018 * v, z + 0.026 * nz, ivory, 0.74, plumeGold, s);
        putNormal(side * 0.2, 0.5, 0.85);
        return;
      }
      const dx = 0.28 - 0.055 * tier + (1.02 - 0.01 * tier) * s + (0.12 - 0.028 * tier) * bow - x;
      const dy = -0.74 + 0.23 * tier + (1.32 - 0.15 * tier) * s ** (1.84 - 0.20 * tier) - y;
      // 明确区分：26% 明亮羽轴 + 26% 锐利羽缘轮廓 + 48% 斜向羽枝弧面（刻意收窄羽宽留出真实黑缝！）
      const kind = random();
      const isShaft = kind < 0.26;
      const isEdge = !isShaft && kind < 0.52;
      const across = isShaft ? 0.05 * v : isEdge ? (v < 0 ? -0.95 : 0.95) : v * 0.88;
      const arc = sin(PI * u);
      // 羽尖轻微自然分叉
      const notch = u > 0.84 ? 1 - 0.35 * Math.exp(-((across) ** 2) * 18) : 1;
      const width = (0.041 - 0.007 * tier) * arc ** 0.72 * notch;
      const len = Math.hypot(dx, dy) || 1;
      const offset = across * width / len;
      const px = x + dx * u - dy * offset + 0.055 * arc * (1 - s);
      const py = y + dy * u + dx * offset;
      // 拉开三层覆羽/飞羽前后景深间距，层次如雕塑般分明！
      const pz = z + (tier - 1) * 0.095 + arc * (0.092 - 0.042 * across ** 2) - 0.12 * u * s;
      const barb = 0.52 + 0.18 * cos(96 * (u - 0.08 * Math.abs(across)));
      const weight = isShaft ? 0.96 : isEdge ? 0.78 : barb;
      const tip = tier === 0 ? (quill % 3 ? skyBlue : twilight) : tier === 1 ? plumeGold : ivory;
      put(side * px, py, pz, isShaft ? ivory : (tier ? ivory : plumeGold), weight, tip, clamp((u - 0.22) * 1.4, 0, 1));
      putNormal(side * (across * 0.35), 0.25 + 0.25 * (1 - u), 0.88 - 0.2 * Math.abs(across));
      if (isShaft && u > 0.93 && tier === 0 && i % 4 === 0) hero();
    }
    function makeLandscape(part) {
      if (part < 70) {
        // 45% folded faces, 13% skyline (4% gilded), 12% diagonal axe-cut strokes.
        const crown = part >= 45 && part < 49, edge = part >= 45 && part < 58;
        const stroke = part >= 58;
        const range = ranges[Math.floor(random() * (crown ? 3 : 4))];
        const { ridge, z, depth, lean, rock } = range;
        const count = ridge.length - 1;
        const s = crown ? range.crowns[Math.floor(4 * random())] + 0.85 * v
          : stroke ? (Math.floor(count * 3 * random()) + 0.5) / 3 : random() * count;
        const k = Math.floor(s), f = s - k, a = ridge[k], b = ridge[k + 1];
        const t = edge ? 0 : u, dx = b[0] - a[0], dy = b[1] - a[1];
        const h = a[1] + f * dy + 0.011 * sin(13 * s) + 0.005 * sin(26 * s);
        const base = -0.34 - 0.37 * (z + depth);
        // Triangular flutes cut along oblique seams in a convex rock face.
        const q = (3 * s) % 1, cut = 1 - 4 * Math.abs(q - 0.5);
        const relief = 0.007 + 0.024 * sin(PI * t);
        const x = a[0] + f * dx + lean * t + 0.029 * sin(1.6 * s) * t;
        const y = h + (base - h) * t;
        const faceZ = z + depth * t * (1.62 - 0.62 * t) + 0.042 * sin(1.4 * s) + relief * cut;
        // Cross the downhill tangent with the along-ridge tangent at the sample.
        const xs = dx + 0.0464 * cos(1.6 * s) * t;
        const ys = (dy + 0.143 * cos(13 * s) + 0.13 * cos(26 * s)) * (1 - t);
        const zs = 0.0588 * cos(1.4 * s) + (q < 0.5 ? 12 : -12) * relief;
        const xt = lean + 0.029 * sin(1.6 * s), yt = base - h;
        const zt = depth * (1.62 - 1.24 * t) + 0.024 * PI * cos(PI * t) * cut;
        putNormal(yt * zs - zt * ys, zt * xs - xt * zs, xt * ys - yt * xs);
        if (crown) {
          hero();
          put(x, y, faceZ, sunrise, 1.06);
        } else {
          const tint = edge ? 1 : clamp(0.76 - 0.56 * t + 0.19 * cut + 0.13 * sin(6 * s), 0, 1);
          put(x, y, faceZ, rock, edge ? 1.05 : stroke ? 0.91 : 0.80, range.edge, tint);
        }
      } else if (part < 77) {
        // Four-sided waterside pavilion with a curved tiled roof and raised corners.
        const cx = -0.49, cz = 0.235, side = random() < 0.5 ? -1 : 1;
        if (part < 73) {
          const a = Math.floor(random() * 4) * PI / 2;
          const t = part === 70 ? 1 : u, lip = v * v * t ** 3;
          const x = t * (cos(a) - v * sin(a)), z = t * (sin(a) + v * cos(a));
          putNormal(0.83 * cos(a) + 0.65 * v * t * sin(a), 1, 0.83 * sin(a) - 0.65 * v * t * cos(a));
          put(cx + 0.145 * x, 0.104 - 0.138 * t + 0.051 * lip, cz + 0.102 * z,
            part === 70 ? jade : [0.10, 0.49, 0.52], 0.91, ice, part === 70 ? 0.32 : 0.05);
        } else if (part === 73) {
          put(cx + 0.128 * v, -0.147 + (u < 0.34 ? 0.026 : 0), cz + side * 0.083, sand, 0.77);
        } else if (part < 76) {
          const back = random() < 0.5 ? -1 : 1;
          putNormal(side, 0, back);
          put(cx + side * 0.088, -0.145 + 0.136 * u, cz + back * 0.060, amber, 0.84, sand, u);
        } else {
          putNormal(nx, v, nz);
          put(cx + side * 0.055 + nx * 0.012, -0.058 + v * 0.021, cz + 0.071 + nz * 0.012,
            honey, 0.92, sunrise, 1 - v * v);
        }
      } else if (part < 83) {
        // Masonry arch, two handrails and evenly spaced balusters across the inlet.
        const side = random() < 0.5 ? -1 : 1;
        const t = part === 82 ? Math.round(8 * v) / 8 : v;
        const arch = sqrt(1 - t * t), y = -0.411 + 0.136 * arch;
        const rise = part === 82 ? 0.042 * u : part === 81 ? 0.042 : part < 79 ? -0.024 : -0.024 * u;
        putNormal(t * 0.48, arch, side);
        put(t * 0.29, y + rise, 0.19 + 0.036 * side, part === 81 ? sand : ice,
          part === 81 ? 0.84 : 0.63, jade, 0.46 * u);
      } else if (part < 86) {
        // A single curved wooden skiff with a standing poler.
        if (part === 85) {
          if (v < 0) put(0.145 + 0.09 * u, -0.53 + 0.109 * u, 0.54, sand, 0.74);
          else put(0.211 + 0.012 * nx, -0.483 + 0.035 * v, 0.52 + 0.012 * nz, amber, 0.75);
        } else {
          const beam = sqrt(1 - v * v);
          putNormal(v, -0.5, sin(angle));
          put(0.23 + 0.118 * v, -0.511 + 0.031 * v * v - 0.016 * beam * Math.abs(cos(angle)),
            0.52 + 0.029 * beam * sin(angle), ochre, 0.96, sand, Math.abs(sin(angle)));
        }
      } else if (part < 94) {
        const z = -0.21 + 0.90 * u;
        const bend = 0.13 * sin(7.3 * z - 0.83), x = bend + (0.065 + 0.69 * u ** 1.8) * v;
        const wave = sin(117 * z + 3.5 * sin(5 * x));
        putNormal(0.06 * sin(5 * x), 1, 0.37 - 0.19 * wave);
        put(x, -0.34 - 0.37 * z + 0.004 * wave, z, river, 0.78 + 0.28 * wave, ice, 0.29 * u);
      } else if (part < 97) {
        const r = 0.057 + 0.035 * Math.floor(5 * u);
        const z = 0.52 + 0.46 * r * sin(angle);
        putNormal(0, 1, 0.37);
        put(0.23 + 1.09 * r * cos(angle), -0.34 - 0.37 * z, z, sunrise, 0.48, river, 0.28 + r);
      } else {
        const [x, y, z, width] = valleyClouds[Math.floor(random() * valleyClouds.length)];
        const billow = (1 - v * v) * (0.013 * sin(7 * v) + 0.009 * cos(12 * v));
        put(x + width * v, y + billow + 0.016 * v + (u < 0.28 ? 0.009 : 0), z,
          sunrise, 0.35 + 0.27 * (1 - v * v));
      }
    }
    function makeWhale(part) {
      const sea = [0.24, 1.22, 1.58], pearl = [1.45, 1.48, 1.60], indigo = [0.42, 0.58, 1.45];
      const side = i % 2 ? 1 : -1;
      // Local cross-sections bank progressively from the broad snout to the flukes.
      function skin(t, h, d, tint, weight, end, mix) {
        const bank = 0.17 + 0.42 * Math.min(1, t) ** 3;
        const y = 0.31 - 0.79 * t + 0.26 * t * t - 0.08 * sin(PI * t);
        const sy = h / 0.91 ** 2;
        const ny = sy * cos(bank) - d * sin(bank), nz = sy * sin(bank) + d * cos(bank);
        const slope = -0.79 + 0.52 * t - 0.08 * PI * cos(PI * t);
        const dr = t < 0.21 ? 0.31 ** 2 * (1 - t / 0.21) / 0.21 :
          -Math.hypot(h / 0.91, d) * 6 * 0.269 * (t - 0.21) * (1 - t) / 0.79 ** 3;
        putNormal((dr + slope * ny) / 1.94, ny, nz);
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
        // 厚重流线型巨型胸鳍（真实截面厚度 + 前缘珍珠星光结节！）
        const edge = part >= 74, chord = edge ? -1 : v;
        const width = (0.048 + 0.052 * sin(PI * u) + 0.006 * cos(42 * u)) * sqrt(1 - u);
        const thick = (1 - chord * chord) * 0.024 * (1 - u * 0.7) * (i % 2 ? 1 : -1);
        skin(0.315 + 0.315 * u + chord * width, -0.085 - 0.375 * u - 0.088 * sin(PI * u) + thick,
          side * (0.258 + 0.525 * u), edge ? pearl : sea, edge ? 0.86 : 0.56, indigo, edge ? 0 : 0.5 + 0.42 * v);
        if (edge && u > 0.25 && u < 0.85 && i % 9 === 0) hero();
      } else if (part < 89) {
        // 宽阔尾鳍（刻意雕刻深邃「尾叶中央缺口」与星光镶边！）
        const rim = part >= 86, chord = rim ? (v < 0 ? -1 : 1) : v;
        const notch = 1 - 0.42 * Math.exp(-((u * 7.5) ** 2));
        const width = (0.066 + 0.096 * sin(PI * u)) * (1 - u ** 3) * notch;
        const sweep = 0.032 + 0.30 * u * u + 0.052 * sin(PI * u);
        skin(1 + (sweep + chord * width) / 1.94, 0.038 * sin(PI * u) + 0.016 * nz,
          side * (0.04 + 0.47 * u), rim ? pearl : indigo, rim ? 0.82 : 0.58, sea, rim ? 0.36 : u);
        if (rim && u > 0.88 && i % 6 === 0) hero();
      } else if (part < 92) {
        const t = 0.64 + 0.082 * u + 0.065 * v * (1 - u);
        skin(t, 0.141 + 0.085 * u - 0.076 * v * (1 - u), 0.024 * nz * (1 - u), indigo, 0.52, sea, u);
      } else {
        // 环绕星鲸上升的璀璨星光气泡柱
        const k = i % 24, y = -0.42 + 1.24 * k / 23, dust = part >= 97;
        const r = dust ? 0.08 * v : 0.010 + 0.005 * (k % 5);
        put(-0.92 + 0.44 * (k % 5) + 0.09 * sin(k * 1.7) + r * cos(angle),
          y + r * sin(angle), 0.42 * cos(k) + (dust ? 0.18 * nz : 0.004 * nz),
          sea, dust ? 0.52 : 0.38, pearl, 0.5 + 0.5 * sin(angle));
        if (!dust && k % 4 === 0 && i % 10 === 0) hero();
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
        if (part < 18) {
          // B-612 微型小行星（外法线 + 3 座火山口地貌）
          const x = 0.39 * nx, y = 0.39 * v, z = 0.39 * nz;
          put(x, -0.46 + y, z, ochre, 0.56 + 0.44 * light, sand, light);
          putNormal(nx, v, nz);
        } else if (part < 22) {
          const k = i % 3, r = 0.046 + k * 0.016 + noise() * 0.008;
          const x = [-0.19, 0.14, -0.04][k] + r * cos(angle);
          const y = [0.13, 0.045, -0.18][k] + r * sin(angle);
          const cz = sqrt(Math.max(0.001, 0.39 ** 2 - x * x - y * y));
          put(x, -0.46 + y, cz, gold, 0.46, sand, 0.45);
          putNormal(x, y, cz);
        } else if (part < 25) {
          // 玫瑰带刺茎干
          const sx = -0.12 + 0.016 * sin(u * PI) + nx * 0.006;
          const sy = -0.09 + u * 0.30, sz = nz * 0.006;
          put(sx, sy, sz, leaf, 0.62);
          putNormal(nx, 0.1, nz);
        } else if (part < 30) {
          // 脉络清晰的翡翠玫瑰叶
          const side = i % 2 ? 1 : -1, w = v * sin(PI * u);
          put(-0.115 + side * u * 0.138, 0.02 + side * 0.036 + 0.082 * u + 0.034 * w,
            0.038 * sin(PI * u) - 0.026 * w, leaf, 0.68 + 0.24 * (1 - Math.abs(v)));
          putNormal(side * 0.2, 0.72, 0.65);
        } else if (part < 52) {
          // 24 瓣层叠卷边红玫瑰（深丝绒酒红内瓣 -> 绯红粉卷边 + 边缘星芒）
          const petal = Math.floor(random() * 24), layer = sqrt(petal / 24);
          const a = petal * goldenAngle + v * (1.02 - 0.44 * layer) + u * 0.54;
          const lip = u ** 5, r = 0.007 + layer * (0.044 + 0.128 * u) + 0.028 * lip;
          const h = 0.185 + u * (0.185 - 0.056 * layer) - 0.042 * v * v - 0.030 * lip * layer;
          const rx = r * cos(a), ry = h - r * sin(a) * 0.48, rz = r * sin(a) * 0.88 + (h - 0.18) * 0.45;
          if (u > 0.90) {
            put(-0.12 + rx, ry, rz, scarlet, 0.86, pink, (u - 0.90) / 0.10);
            if (u > 0.965 && i % 5 === 0) hero();
          } else {
            put(-0.12 + rx, ry, rz, ruby, 0.26 + 0.24 * lip, scarlet, layer);
          }
          putNormal(cos(a) * 0.75, 0.55, sin(a) * 0.75 + 0.35);
        } else if (part < 55) {
          // 玻璃罩底座鎏金环
          put(-0.12 + 0.255 * cos(angle), -0.09 + noise() * 0.007, 0.255 * sin(angle), gold, 0.64);
          putNormal(cos(angle), 0.2, sin(angle));
        } else if (part < 63) {
          // 晶莹玻璃罩：仅刻画高光棱线与顶部弧面反光，不遮挡内部红玫瑰！
          const stripe = part < 59;
          const a = stripe ? [0.22, 2.92, 2.55, 0.58][i % 4] + noise() * 0.018 : angle;
          const arc = Math.max(0, u - 0.5) * PI, r = 0.252 * cos(arc);
          const gx = -0.12 + r * cos(a), gy = -0.09 + Math.min(u, 0.5) * 0.74 + 0.252 * sin(arc), gz = r * sin(a);
          put(gx, gy, gz, ice, stripe ? 0.54 : 0.13, snow, stripe ? 0.45 : 0.2);
          putNormal(cos(a), sin(arc), sin(a));
        } else if (part < 88) {
          // 原创立体小王子：侧脸轮廓 + 飘逸金发 + 皇室深蓝长风衣 + 伸手凝望玫瑰 + 迎风飘动长围巾！
          if (part < 68) {
            // 侧脸与头部轮廓（朝向左侧红玫瑰微微低头凝望）
            const hx = 0.26 + 0.056 * nx, hy = 0.225 + 0.060 * v, hz = 0.058 * nz;
            put(hx, hy, hz, [1.38, 1.12, 0.94], 0.52, gold, 0.16);
            putNormal(nx, v, nz);
          } else if (part < 73) {
            // 飘逸凌乱的璀璨金发发簇
            const tuft = i % 9, ta = -0.6 + tuft * 0.36;
            const len = (0.045 + (tuft % 3) * 0.022) * u;
            const hx = 0.265 + 0.055 * cos(ta) + len * cos(ta - 0.35) + 0.01 * nx;
            const hy = 0.255 + 0.042 * sin(ta) + len * (0.4 + 0.45 * sin(ta));
            const hz = 0.045 * nz + 0.02 * sin(tuft);
            put(hx, hy, hz, [1.68, 1.34, 0.48], 0.78, snow, u * 0.24);
            putNormal(cos(ta), 0.6, nz);
            if (u > 0.92 && i % 6 === 0) hero();
          } else if (part < 79) {
            // 皇室靛蓝长风衣（带立体衣褶与微敞下摆 + 翡翠领边）
            const fold = 0.008 * sin(angle * 7);
            const r = 0.036 + 0.056 * u + fold;
            const px = 0.265 + 0.018 * u + r * cos(angle), py = 0.165 - 0.255 * u, pz = r * sin(angle);
            const trim = u < 0.14 || u > 0.92;
            put(px, py, pz, trim ? leaf : [0.24, 0.48, 1.28], trim ? 0.72 : 0.62, gold, trim ? 0.35 : 0.12);
            putNormal(cos(angle), 0.12, sin(angle));
          } else if (part < 81) {
            // 伸向红玫瑰的温柔手臂与双腿站姿
            if (i % 2 === 0) {
              // 伸向左前方红玫瑰的细长手臂
              const ax = 0.245 - 0.145 * u + 0.008 * nx, ay = 0.135 - 0.025 * sin(PI * u) + 0.008 * v, az = 0.03 * u + 0.008 * nz;
              put(ax, ay, az, [0.34, 0.62, 1.38], 0.68, gold, u > 0.85 ? 0.5 : 0);
              putNormal(0, 0.5, 0.85);
            } else {
              const leg = i % 4 === 1 ? -1 : 1;
              put(0.268 + leg * (0.024 + 0.012 * u) + nx * 0.011, -0.088 - 0.125 * u, nz * 0.011,
                [0.28, 0.42, 0.96], 0.52);
              putNormal(nx, 0, nz);
            }
          } else {
            // 迎风飘扬的长金围巾（GPU 实时微风波浪动画！）
            const ribbon = i % 2 ? 1 : -1;
            const sx = 0.295 + u * (0.56 + 0.06 * ribbon);
            const sy = 0.148 + u * 0.16 + v * 0.016 + 0.052 * sin(3.2 * PI * u + ribbon * 0.45);
            const sz = -0.05 * sin(PI * u) + ribbon * 0.018 + 0.008 * nz;
            put(sx, sy, sz, [1.72, 1.34, 0.40], 0.72, snow, u > 0.85 ? 0.25 : 0);
            putNormal(0, 0.45, 0.88);
            setPhase(u);
          }
        } else if (part < 95) {
          // 蜷卧在 B-612 左侧山坡上的小小金狐狸（尖耳 + 卷尾 + 白尾尖）
          const fx0 = -0.25, fy0 = -0.18, fz0 = 0.22;
          if (part < 91) {
            const bx = fx0 + 0.078 * nx, by = fy0 + 0.048 * v, bz = fz0 + 0.055 * nz;
            put(bx, by, bz, [1.52, 0.72, 0.22], 0.66, honey, 0.45);
            putNormal(nx, v, nz);
          } else if (part < 93) {
            const ear = i % 2 ? 1 : -1;
            put(fx0 + 0.045 + ear * 0.018 * (1 - u), fy0 + 0.045 + 0.042 * u, fz0 + 0.012 * nz,
              [1.62, 0.86, 0.30], 0.74);
            putNormal(0, 0.4, 0.9);
          } else {
            const ta = u * 2.4;
            const tip = u > 0.75;
            put(fx0 - 0.045 - 0.075 * sin(ta), fy0 - 0.015 + 0.032 * cos(ta), fz0 + 0.045 * u,
              tip ? snow : [1.58, 0.76, 0.24], tip ? 0.84 : 0.68);
            putNormal(-sin(ta), 0.3, 0.85);
          }
        } else {
          // 环绕 B-612 的 9 颗许愿星（仅此处点亮钻石星芒）
          const k = i % 9;
          star(wishes[k][0], wishes[k][1], 0.21 * sin(k), 0.042 + k % 3 * 0.016, [1.55, 1.28, 0.74]);
          if (u > 0.86) hero();
        }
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

  let initialized = 0;
  function initializeParticles(count) {
    for (let index = initialized; index < count; index++) {
      seeds[index] = random();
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
    initialized = count;
  }
  initializeParticles(activeCount);
  generate(shape);
  points.set(target.subarray(0, activeCount * 4));
  colors.set(targetColor.subarray(0, activeCount * 3));
  for (let index = MAX_COUNT; index < total; index++) {
    seeds[index] = random();
    traits[index * 2] = Number(random() < 0.095);
    normals[index * 3 + 2] = 1;
    if (index < steady) points.set([random() * 2 - 1, random() * 2 - 1, random(), -2], index * 4);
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
      const scatter = 0.14 * (0.3 + age);
      const alpha = age ? (1 - age) ** 2.3 * 0.44 : 0;
      for (let step = 0; step < ringSteps; step++) {
        // 复用每颗星尘的固定种子，波纹扩散时不逐帧重新抖动。
        const seed = seeds[offset / 4];
        const phase = tau * step / ringSteps + (seed * 37 % 1 - 0.5) * 0.016;
        const r = radius + (2 * seed - 1) * scatter;
        emit(r * cos(phase), r * sin(phase), delay ? 3.2 : 4.6, alpha);
      }
    }
  }

  const vertex = `
    attribute vec3 position, space, aColor, aNormal;
    attribute vec4 aFireOrigin;
    attribute float aMix, seed;
    attribute vec2 aSparkle;
    uniform vec4 view, motion;
    uniform mat3 rotation;
    uniform float expansion, uSize, uBreath, uNative, uFire, uExposure, uSparkle, uBokeh, uBeat;
    uniform float uButterfly, uLandscape, uRainbow, uVortex, uGain;
    uniform vec4 uSculpt; // wings, dragon, whale, Ferris wheel morph weights
    uniform float uWheelAngle, uText, uPrince, uCastle, uShaded;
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
          // 压低背景星亮度约 52%，让黑丝绒底上的前景雕塑如宝石般璀璨
          light = (0.14 + pulse * 0.055) * (0.45 + seed);
          color = mix(vec3(0.68, 0.78, 1.0), first, 0.20);
          illuminate(position);
          gl_PointSize = clamp((1.1 + 2.4 * position.z + flare * 3.8) * view.w, 1.0, 28.0);
        }
        return;
      }
      vec3 pos = position;
      float tint = clamp(0.5 - pos.y * 0.36 + (seed - 0.5) * 0.57, 0.0, 1.0);
      vec3 dye = mix(mix(first, second, smoothstep(0.0, 0.5, tint)), third, smoothstep(0.5, 1.0, tint));
      color = mix(dye, aColor, 0.955 * uNative);
      float part = floor(aSparkle.y);
      float phaseT = fract(aSparkle.y);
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
        float spine = phaseT > 0.001 ? phaseT : (part < 62.0 ? fract(seed * 41.0) : (part < 68.0 ? 0.12 : (part < 74.0 ? 0.54 : 0.0)));
        float swim = time * 2.2 - spine * 12.0;
        if (part >= 95.0) {
          vec3 pearl = pos - vec3(0.68, 0.40, 0.73);
          pearl.xy = turn(time * 1.8) * pearl.xy;
          float heat = 0.5 + 0.5 * sin(time * 3.6);
          pos = mix(pos, vec3(0.68, 0.40, 0.73) + pearl * (0.96 + 0.11 * heat), uSculpt.y);
          color *= 1.0 + uSculpt.y * 0.46 * heat;
        }
        pos += uSculpt.y * (0.032 + 0.088 * spine) * vec3(cos(swim), sin(swim), 0.75 * sin(swim + 0.6));
      }
      if (uPrince > 0.0 && part >= 81.0 && part < 88.0) {
        // 小王子金色长围巾迎风柔和波浪飘动
        float sw = phaseT * phaseT;
        pos.y += uPrince * 0.042 * sw * sin(time * 3.2 - phaseT * 6.5);
        pos.z += uPrince * 0.034 * sw * cos(time * 2.6 - phaseT * 5.2);
      }
      if (uCastle > 0.0 && part >= 88.0) {
        // 城堡塔尖旗帜轻柔飘舞
        pos.z += uCastle * 0.018 * sin(time * 4.2 + pos.x * 16.0);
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
          // 轮圈外沿 128 颗彩灯分段追逐流光脉冲！
          if (part >= 38.0) {
            float chase = pow(0.5 + 0.5 * sin(phaseT * 18.8495 - time * 5.2), 3.0);
            color *= 0.72 + 0.68 * chase * uSculpt.w;
            flare += uSculpt.w * uSparkle * 0.28 * chase;
          }
        } else {
          float a = floor((part - 44.0) * 0.5) * 0.39269908;
          vec2 hanger = 0.785 * vec2(cos(a), sin(a));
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
      float blur = smoothstep(0.24, 1.15, abs(pos.z - 0.16)) * uBokeh;
      // 3D 法线明暗 + 背面衰减（迎光面璀璨如宝石、背光面自然沉暗，立体饱满绝不发暗！）
      float shade = 1.0;
      if (uShaded > 0.01) {
        vec3 vn = normalize(rotation * aNormal);
        float key = clamp(dot(vn, normalize(vec3(-0.32, 0.54, 0.78))), 0.0, 1.0);
        float front = smoothstep(-0.46, 0.22, vn.z);
        float rim = pow(1.0 - abs(vn.z), 2.1);
        float sculpted = mix(0.38, 1.32, front) * (0.76 + 0.58 * key) + rim * 0.48;
        shade = mix(1.0, sculpted, uShaded * (1.0 - clamp(expansion, 0.0, 1.0)));
      }
      gl_Position = vec4(pos.xy * view.xy * depth * motion.z + vec2(0.0, view.z), 0.0, 1.0);
      light = (0.96 + 0.14 * pulse + uBeat * 0.28 + flare * 0.56 + expansion * 0.28) * min(depth, 1.65)
        * (1.0 - min(0.66, blur * 0.42)) * aMix * fade * uExposure * shade;
      illuminate(pos);
      gl_PointSize = clamp((2.4 + seed * 2.1 + blur * 1.1 + flare * 10.5) * min(depth, 1.68) * view.w * uSize, 1.0, 34.0);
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
      // 黑丝绒上的宝石光：高对比锐利星核 + 饱满宝石光环 + 拒绝发灰泛白
      float core = exp(-(18.0 + 54.0 * flare) * dist);
      float halo = 0.24 * exp(-6.2 * dist);
      float bloom = 0.068 * exp(-2.9 * dist) * mix(1.0, 1.24, uCinema);
      float ray = 1.0 - max(offset.x, offset.y);
      float rays = exp(-34.0 * min(offset.x, offset.y)) * flare * ray * mix(0.96, 1.16, uCinema);
      float glow = (core + uGlow * (halo + bloom + rays)) * (1.0 - smoothstep(0.58, 1.0, dist));
      float alpha = glow * light;
      if (uFlash.x > 2.5) alpha = clamp(alpha, 0.0, 0.88);
      vec3 chroma = max(vec3(0.0), mix(vec3(dot(color, vec3(0.299, 0.587, 0.114))), color, 1.24));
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
    const seedBuffer = buffer(seeds, gl.DYNAMIC_DRAW);
    attribute('seed', 1, 0, 0);
    const traitBuffer = buffer(traits, gl.DYNAMIC_DRAW);
    attribute('aSparkle', 2, 0, 0);
    const spaceBuffer = buffer(space, gl.DYNAMIC_DRAW);
    attribute('space', 3, 0, 0);
    const fireBuffer = buffer(fireOrigin, gl.DYNAMIC_DRAW);
    attribute('aFireOrigin', 4, 0, 0);
    const normalBuffer = buffer(normals, gl.DYNAMIC_DRAW);
    attribute('aNormal', 3, 0, 0);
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
      'uSculpt', 'uWheelAngle', 'uText', 'uPrince', 'uCastle', 'uShaded', 'uCinema']) {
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
    let applied, visiblePoints, visibleColors, visibleTraits, visibleNormals, uploadedInit = initialized, trailSafe = true, checked = false;
    const effects = points.subarray(steady * 4);
    return (magnify, changed, wind) => {
      gl.viewport(0, 0, width, height);
      if (initialized > uploadedInit) {
        gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, uploadedInit * 4, seeds.subarray(uploadedInit, initialized));
        gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, uploadedInit * 12, space.subarray(uploadedInit * 3, initialized * 3));
        gl.bindBuffer(gl.ARRAY_BUFFER, fireBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, uploadedInit * 16, fireOrigin.subarray(uploadedInit * 4, initialized * 4));
        uploadedInit = initialized;
      }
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
          visibleTraits = traits.subarray(0, activeCount * 2);
          visibleNormals = normals.subarray(0, activeCount * 3);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, visibleColors);
        gl.bindBuffer(gl.ARRAY_BUFFER, traitBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, visibleTraits);
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, visibleNormals);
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
      gl.uniform1f(uniforms.uPrince, animation[5]);
      gl.uniform1f(uniforms.uCastle, animation[6]);
      gl.uniform1f(uniforms.uShaded, clamp(landscape + animation[0] + animation[1] + animation[2] + animation[3] + animation[5] + animation[6], 0, 1));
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
        if (traits[index * 2] && params.glow) {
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
    if (count > initialized) initializeParticles(count);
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
    const glow = toHex(rgb(bg).map((c, i) => c + [5, 6, 11][i] / 255));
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
    const layerBack = byId('photoLayerBack');
    const layerMid = byId('photoLayerMid');
    if (layerBack) layerBack.hidden = pureMode;
    if (layerMid) layerMid.hidden = pureMode;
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
    const layerBack = byId('photoLayerBack');
    const layerMid = byId('photoLayerMid');
    const totalCards = cards.length;
    const multiRing = totalCards > 12;
    const narrow = width / Math.max(1, density) < 540;
    const densityScale = multiRing ? clamp(1 - (totalCards - 12) * 0.012, 0.74, 1) : 1;
    const expansion = effExpansion;
    // 手机炸开时稍微缩精巧 14% 并拉大排布半径与纵向层次，让卡片之间透出更多深空黑底和夹层闪烁星光！
    const mobileSpread = narrow ? 1 + 0.16 * expansion : 1;
    const mobileCompact = narrow ? 1 - 0.14 * expansion : 1;
    const baseRadius = 0.94 * (1 + (multiRing ? 1.54 : 1.38) * expansion) * mobileSpread;
    let best = -Infinity;
    cards.forEach((card, index) => {
      let radius = baseRadius, phase, level;
      if (multiRing) {
        // 超过 12 张（如 30 张）时自动启用三层错落立体星河环，互不遮挡、层次绝美
        const tier = index % 3;
        const perTier = Math.ceil(totalCards / 3);
        const slot = Math.floor(index / 3);
        phase = (slot + tier * 0.34) * tau / perTier + PI / 2;
        const tierY = tier === 0 ? 0.62 : tier === 1 ? 0.0 : -0.62;
        level = tierY + 0.15 * sin(phase * 2 + tier * 1.4);
        radius = baseRadius * (tier === 1 ? 1.10 : 0.94);
      } else {
        phase = index * tau / totalCards + PI / 2;
        level = (narrow ? 0.48 : 0.40) * sin(phase * 2 + 0.5) + (index % 2 ? 0.28 : -0.28);
      }
      const up = level * (1 + expansion * (narrow ? 0.24 : 0.15)) + 0.022 * sin(clock + phase);
      const { horizontal, vertical, perspective, back } = project(radius * cos(phase), up, radius * sin(phase), zoom);
      const depth = clamp(0.5 + back / (2 * radius), 0, 1);
      const size = (0.64 + 0.50 * expansion) * densityScale * mobileCompact * Math.sqrt(perspective * smooth.zoom);
      const nxOff = clamp((horizontal - width * 0.5) / Math.max(1, width * 0.45), -1, 1);
      const nyOff = clamp((vertical - center) / Math.max(1, height * 0.45), -1, 1);
      const rotY = (-nxOff * 26).toFixed(1);
      const rotX = (nyOff * 9).toFixed(1);
      const tilt = (3.2 * sin(phase * 3 + clock * 0.28)).toFixed(1);
      card.style.transform = `translate3d(${horizontal / density}px, ${vertical / density}px, 0) translate(-50%, -50%) perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg) rotateZ(${tilt}deg) scale(${size})`;
      card.style.opacity = (0.18 + 0.82 * depth ** 2.0).toFixed(3);
      card.style.zIndex = Math.round(3000 + back * 1000);
      card.classList.toggle('is-far', depth < 0.46);
      // 展示「3D 发光粒子字」且未炸开时，让照片温柔退到外围星环暗处，绝不遮挡中央立体文字！
      if (shape === 'text' && expansion < 0.22) {
        const keepClear = 1 - clamp(expansion / 0.22, 0, 1);
        const dx = horizontal / density - width / (2 * density);
        const dy = vertical / density - center / density;
        const centerBand = Math.abs(dy) < 115 && Math.abs(dx) < width / (2 * density) * 0.92;
        if (centerBand) {
          card.style.opacity = (parseFloat(card.style.opacity) * (1 - 0.90 * keepClear)).toFixed(3);
          card.style.pointerEvents = keepClear > 0.5 ? 'none' : 'auto';
        } else {
          card.style.pointerEvents = 'auto';
        }
      } else {
        card.style.pointerEvents = 'auto';
      }
      // 6 层真·夹心分配（按归一化 depth 0..1 均匀分三层）：后排照片(z=1) <- 主星海(z=2) <- 中排照片(z=5) <- 夹层星光(z=6) <- 前排主照片(z=8) <- 近景星点(z=9)
      if (layerBack && layerMid && layer) {
        const targetParent = depth < 0.42 ? layerBack : depth < 0.72 ? layerMid : layer;
        if (card.parentElement !== targetParent) targetParent.appendChild(card);
      } else if (layerBack && layer) {
        const targetParent = depth < 0.50 ? layerBack : layer;
        if (card.parentElement !== targetParent) targetParent.appendChild(card);
      }
      if (back > best) {
        best = back;
        front = index;
      }
    });
    const highlightFront = effExpansion > 0.12 || exploded;
    cards.forEach((card, index) => card.classList.toggle('is-front', highlightFront && index === front));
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
    const image = byId('pfImg');
    if (image) {
      image.alt = photo.title || '';
      if (image.getAttribute('src') !== photo.src || (image.complete && !image.naturalWidth)) {
        image.style.opacity = '0';
        const reveal = () => {
          if (image.getAttribute('src') !== photo.src || !image.complete || !image.naturalWidth) return;
          image.style.opacity = '1';
          image.onload = null;
        };
        image.onload = reveal;
        image.src = photo.src;
        reveal();
      }
    }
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

  const uploadedUrls = [];
  function setAlbum(name) {
    if (!Array.isArray(albums[name])) return;
    releasePhoto();
    photos = albums[name];
    front = 0;
    cards = photos.map((photo, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'float-photo';
      const image = document.createElement('img');
      if (/^https?:\/\//i.test(photo.src)) image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (!image.naturalWidth || !image.naturalHeight) return;
        const ratio = image.naturalWidth / image.naturalHeight;
        card.dataset.orient = ratio > 1.15 ? 'landscape' : ratio < 0.88 ? 'portrait' : 'square';
      };
      image.src = photo.src;
      image.alt = '';
      const title = document.createElement('span');
      title.textContent = photo.title || '';
      card.append(image, title);
      card.onclick = () => openPhotoAt(index);
      return card;
    });
    byId('photoLayerBack')?.replaceChildren();
    byId('photoLayerMid')?.replaceChildren();
    layer?.replaceChildren(...cards);
    select('album', name, 'aria-selected');
    byId('photoUploadInput')?.parentElement?.classList.toggle('is-active', uploadedUrls.length > 0 && name === 'all');
    placePhotos(cameraZoom());
  }

  on('photoUploadInput', 'change', event => {
    const raw = Array.from(event.target.files || []);
    event.target.value = '';
    // 兼容微信/安卓/iOS 相册空 MIME 文件，不误杀用户刚选的照片！
    const files = raw.filter(file => !file.type || file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i.test(file.name || ''));
    if (!files.length) return showToast('未识别到图片文件，请换 JPG/PNG 照片试试 ✨');
    if (!Array.isArray(albums.all)) albums.all = [];
    const remaining = Math.max(0, 30 - albums.all.length);
    if (remaining <= 0) return showToast('当前星海已达 30 张上限啦 ✨');
    const batch = files.slice(0, remaining);
    batch.forEach(file => {
      const src = URL.createObjectURL(file);
      uploadedUrls.push(src);
      const cleanName = (file.name || '我的照片').replace(/\.[^.]+$/, '').slice(0, 24);
      albums.all.push({ src, title: cleanName, caption: '来自你的本地相册 · 仅本次浏览可见' });
    });
    const allChip = document.querySelector('[data-album="all"]');
    if (allChip) allChip.textContent = `✨ 全集(${albums.all.length})`;
    if (pureMode) setPureMode(false);
    setAlbum('all');
    const extra = files.length > batch.length ? '（已达 30 张上限）' : '';
    showToast(`✨ 已新增 ${batch.length} 张照片，当前星海共 ${albums.all.length} 张${extra}！`);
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
    setExploded, toggleExploded, isExploded: () => exploded,
    grabFrontPhoto, releasePhoto, openPhotoAt, isPhotoFocused, setAlbum, setCustomPhotos, toggleSound,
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
        if (frontalShapes.has(shape)) {
          // 专属正面优雅微摆运镜：山水/天使之翼/摩天轮/粒子字不再转成侧面一条线，手动仍可 360° 自由转！
          const amp = shape === 'text' ? 0.14 : 0.34;
          const delta = amp * sin(clock * 0.42) - cruise;
          cruise += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-elapsed * 2.8 * params.speed));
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
