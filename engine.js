(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  let canvas = byId('starCanvas');
  const MAX_COUNT = 45000;
  const defaultCount = typeof matchMedia === 'function' && matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 16000 : 28000;
  let activeCount = defaultCount;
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
  const names = ['tree', 'prince', 'fireworks', 'saturn', 'galaxy', 'heart', 'lotus', 'helix', 'orange'];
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
  let width, height, density, unit, center, galleryFit, render;
  const neutral = { active: false, rotX: 0, rotY: 0, spread: 1, zoom: 1 };
  let hand = neutral;
  const smooth = { ...neutral };
  const pointers = new Map();

  const originColor = new Float32Array(MAX_COUNT * 3);
  const targetColor = new Float32Array(MAX_COUNT * 3);
  const colors = new Float32Array(MAX_COUNT * 3);
  const fireOrigin = new Float32Array(total * 4);
  const defaults = { size: 1, glow: 1, spread: 0, speed: 1, breath: 1, trail: 0.35, sparkle: 1, bokeh: 1, musicReact: 0.85, nativeColor: true };
  const params = { ...defaults };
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

  // Each block contains the same proportions. Growing a model only needs its new suffix.
  function generate(name, start = 0, limit = activeCount) {
    let i, angle, u, v, nx, nz;
    function put(x, y, z, color, weight = 1, end = color, mix = 0) {
      const p = i * 4, c = i * 3;
      target[p] = x;
      target[p + 1] = y;
      target[p + 2] = z;
      target[p + 3] = weight;
      for (let k = 0; k < 3; k++) targetColor[c + k] = color[k] + (end[k] - color[k]) * mix;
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
    for (i = start; i < limit; i++) {
      const part = (i * 37 + Math.floor(i / 100) * 17) % 100;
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
    attribute float aMix, seed, aSparkle;
    uniform vec4 view, motion;
    uniform mat3 rotation;
    uniform float expansion, uSize, uBreath, uNative, uFire, uExposure, uSparkle, uBokeh, uBeat;
    uniform vec3 first, second, third;
    varying mediump vec3 color;
    varying mediump float light, flare;
    void main() {
      float time = motion.x;
      float phase = seed * 91.0;
      float pulse = sin(time * (0.8 + seed) + phase) * uBreath;
      float flash = 0.5 + 0.5 * sin(time * (6.0 + seed * 9.0) + phase);
      flare = aSparkle * uSparkle * (0.18 + 0.82 * flash * flash * flash * flash);
      if (aMix < 0.0) {
        gl_Position = vec4(position.xy, 0.0, 1.0);
        if (aMix <= -3.0) {
          gl_PointSize = position.z * view.w;
          light = -3.0 - aMix;
          flare = 0.0;
          color = vec3(1.0, 0.58 + light * 0.25, 0.19);
        } else {
          gl_PointSize = (1.4 + 3.2 * position.z + flare * 5.0) * view.w;
          light = (0.29 + pulse * 0.12) * (0.45 + seed);
          color = mix(vec3(0.72, 0.81, 1.0), first, 0.23);
        }
        return;
      }
      vec3 pos = position;
      float tint = clamp(0.5 - pos.y * 0.36 + (seed - 0.5) * 0.57, 0.0, 1.0);
      vec3 dye = mix(mix(first, second, smoothstep(0.0, 0.5, tint)), third, smoothstep(0.5, 1.0, tint));
      color = mix(dye, aColor, 0.955 * uNative);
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
      pos += drift * (uBreath * 0.004 + 0.061 * wave);
      pos.y += uBreath * motion.w * radius * 0.034 * sin(time * 1.6 + pos.x * 4.0 + pos.z * 2.0);
      pos = rotation * mix(pos, space + 0.018 * uBreath * drift, expansion);
      float depth = 3.8 / max(0.15, 3.8 - pos.z);
      float blur = smoothstep(0.2, 1.1, abs(pos.z - 0.16)) * uBokeh;
      gl_Position = vec4(pos.xy * view.xy * depth * motion.z + vec2(0.0, view.z), 0.0, 1.0);
      gl_PointSize = (2.4 + seed * 2.4 + blur * 1.5 + flare * 10.0) * min(depth, 1.7) * view.w * uSize;
      light = (0.57 + 0.115 * pulse + uBeat * 0.28 + flare * 0.42 + expansion * 0.3) * min(depth, 1.6)
        * (1.0 - min(0.75, blur * 0.48)) * aMix * fade * uExposure;
    }`;
  const fragment = `
    precision mediump float;
    uniform float uGlow;
    varying vec3 color;
    varying float light, flare;
    void main() {
      vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
      float dist = dot(offset, offset);
      float core = exp(-(13.0 + 55.0 * flare) * dist);
      float halo = 0.24 * exp(-4.2 * dist);
      float rays = exp(-28.0 * min(offset.x, offset.y)) * flare * (1.0 - max(offset.x, offset.y));
      float glow = (core + uGlow * (halo + rays)) * (1.0 - smoothstep(0.55, 1.0, dist));
      gl_FragColor = vec4(mix(color, vec3(1.0, 0.96, 0.88), core * 0.09), glow * light);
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
    buffer(sparkle, gl.STATIC_DRAW);
    attribute('aSparkle', 1, 0, 0);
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
      'uSize', 'uGlow', 'uBreath', 'uNative', 'uFire', 'uExposure', 'uSparkle', 'uBokeh', 'uBeat']) {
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
        context.globalAlpha = clamp((0.69 + pulse * 0.11) * weight * fade[group], 0, 1);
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
    origin.set(points.subarray(0, activeCount * 4));
    originColor.set(colors.subarray(0, activeCount * 3));
    fireStart = fire;
    generated = activeCount;
    generate(name);
    shape = name;
    morph = 0;
    play('shape');
    select('shape', name, 'aria-selected');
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
    speed: ['Speed', 0, 2.5], breath: ['Breath', 0, 2]
  };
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
    if (![16000, 28000, MAX_COUNT].includes(count)) return;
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

  function placePhotos(zoom) {
    if (!cards.length) return;
    const expansion = effExpansion;
    const radius = 0.94 * (1 + 1.3 * expansion);
    let best = -Infinity;
    cards.forEach((card, index) => {
      const phase = index * tau / cards.length + PI / 2;
      const level = 0.39 * sin(phase * 2 + 0.5) + (index % 2 ? 0.23 : -0.23);
      const up = level * (1 + expansion * 0.08) + 0.025 * sin(clock + phase);
      const { horizontal, vertical, perspective, back } = project(radius * cos(phase), up, radius * sin(phase), zoom);
      const depth = clamp(0.5 + back / (2 * radius), 0, 1);
      const size = (0.62 + 0.5 * expansion) * Math.sqrt(perspective * smooth.zoom);
      const tilt = 7 * sin(phase * 3 + clock * 0.32);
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
    if (!focus || !photos.length || !Number.isInteger(index)) return;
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
    setShape, nextShape: () => setShape(names[(names.indexOf(shape) + 1) % names.length]),
    getShape: () => shape, setPalette, triggerBurst, setAutoOrbit, showToast,
    setGestureState(state) {
      if (!state.active && hand.active) {
        pitch += smooth.rotX;
        yaw += smooth.rotY;
        smooth.rotX = smooth.rotY = 0;
      }
      hand = state.active ? { ...neutral, ...state } : neutral;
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
    return smooth.zoom * smooth.spread * (1 + (galleryFit - 1) * effExpansion);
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
      for (let index = 0; index < activeCount * 3; index++) {
        colors[index] = originColor[index] + (targetColor[index] - originColor[index]) * ease;
      }
      for (let index = 0; index < activeCount * 4; index++) {
        points[index] = origin[index] + (target[index] - origin[index]) * ease;
      }
    }
    if (!pointers.size) {
      if (orbit && !hand.active && !isPhotoFocused()) cruise += elapsed * 0.105 * params.speed;
      yaw += speedY * elapsed;
      pitch += speedX * elapsed;
      speedX *= Math.exp(-5 * elapsed);
      speedY *= Math.exp(-5 * elapsed);
    }
    const blend = 1 - Math.exp(-elapsed * (hand.active ? 11 : 6));
    wind += (Number(shape === 'lotus') - wind) * blend;
    for (const key of ['rotX', 'rotY', 'spread', 'zoom']) {
      const desired = key === 'zoom' ? scale * hand.zoom : hand[key];
      smooth[key] += (desired - smooth[key]) * blend;
    }
    velocity += ((Number(exploded) - expansion) * 95 - velocity * 14) * elapsed;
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
