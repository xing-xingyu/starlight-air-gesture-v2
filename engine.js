(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  let canvas = byId('starCanvas');
  const count = matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 14000 : 22000;
  const stars = 1500, fireworks = 400, trail = 9, ringSteps = 1024;
  const steady = count + stars, total = steady + fireworks * trail + 2 * ringSteps;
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
  const names = ['tree', 'saturn', 'galaxy', 'heart', 'lotus', 'helix', 'orange'];
  const points = new Float32Array(total * 4);
  const seeds = new Float32Array(total).map(() => random());
  const sparkle = new Float32Array(total).map(() => Number(random() < 0.18));
  const space = new Float32Array(total * 3);
  const rotation = new Float32Array(9);
  let exploded = false, expansion = 0, velocity = 0;
  const origin = new Float32Array(count * 4);
  const target = new Float32Array(count * 4);
  let shape = 'tree', palette = 'gold', morph = 1;
  let clock = 0, burst = 4, orbit = true, cruise = 0;
  let yaw = 0, pitch = 0, speedX = 0, speedY = 0, scale = 1;
  let width, height, density, unit, center, galleryFit, render;
  const neutral = { active: false, rotX: 0, rotY: 0, spread: 1, zoom: 1 };
  let hand = neutral;
  const smooth = { ...neutral };
  const pointers = new Map();

  function generate(name) {
    for (let index = 0; index < count; index++) {
      const part = index / count;
      const angle = random() * tau;
      const latitude = 2 * random() - 1;
      const radial = sqrt(1 - latitude * latitude);
      const sample = random();
      const put = (left, up, depth, tint) => target.set([left, up, depth, tint], index * 4);
      const sphere = (radius, tint) => put(radius * radial * cos(angle),
        radius * latitude, radius * radial * sin(angle), tint);
      const disc = (radius, phase, thickness, tilt, roll, tint) => {
        const left = radius * cos(phase);
        const depth = radius * sin(phase);
        const up = thickness * cos(tilt) - depth * sin(tilt);
        put(left * cos(roll) - up * sin(roll), left * sin(roll) + up * cos(roll),
          depth * cos(tilt) + thickness * sin(tilt), tint);
      };
      if (name === 'tree') {
        if (part < 0.67) {
          const tier = Math.floor(9 * sqrt(sample));
          const needle = random();
          const level = (tier + needle) / 9;
          const phase = tau * (Math.floor(random() * 48) / 48 + level * 1.9) + noise() * 0.045;
          const radius = (0.065 + level * 0.62) * (0.52 + needle * 0.46 + noise() * 0.11);
          put(radius * cos(phase), 0.76 - level * 1.5 + noise() * 0.054 + 0.035 * sin(phase * 7),
            radius * sin(phase), random() < 0.09 ? 0.94 : 0.16 + 0.36 * random());
        } else if (part < 0.85) {
          const phase = sample * tau * 2.35 + index % 2 * PI;
          const radius = 0.07 + sample * 0.62 + noise() * 0.016;
          put(radius * cos(phase), 0.73 - sample * 1.44 + noise() * 0.023, radius * sin(phase), random() * 0.12);
        } else if (part < 0.90) {
          const ray = index % 8 * PI / 4;
          const length = sample * (index % 2 ? 0.105 : 0.16);
          const edge = (1 - sample) * 0.04;
          put(length * cos(ray) - edge * latitude * sin(ray), 0.87 + length * sin(ray) + edge * latitude * cos(ray),
            edge * radial * cos(angle), sample * 0.25);
        } else {
          disc(part < 0.92 ? 0.75 + noise() * 0.012 : sqrt(sample) * 0.84, angle,
            -0.83 + noise() * 0.052, 0.1, 0, random() ** 2);
        }
      } else if (name === 'saturn') {
        if (part < 0.4) sphere(0.43 + noise() * 0.012, 0.18 + 0.12 * sin(latitude * 40) + sample * 0.19);
        else {
          const radius = part < 0.48 ? 0.54 + sample * 0.09 : part < 0.83
            ? 0.635 + sample * 0.185 : part < 0.985 ? 0.865 + sample * 0.135 : 1.025 + sample * 0.009;
          disc(radius, angle, noise() * 0.012, 0.31, 24 * PI / 180,
            clamp(0.24 + 0.19 * sin(radius * 153) + (radius > 0.86 ? 0.49 : 0) + noise() * 0.13, 0, 1));
        }
      } else if (name === 'galaxy') {
        if (part < 0.17) sphere(0.205 * sample ** 0.7, random() * 0.2);
        else {
          const radius = 0.08 + 0.96 * sample;
          const phase = index % 3 * tau / 3 + 2.25 * Math.log(radius) + noise() * 0.45;
          disc(radius, part > 0.88 ? angle : phase, noise() * (0.11 - radius * 0.075),
            0.58, -0.28, clamp(radius * 0.94 + noise() * 0.22, 0, 1));
        }
      } else if (name === 'heart') {
        const shell = part < 0.74 ? 1 : Math.cbrt(random());
        const section = shell * radial;
        const outline = 13 * cos(angle) - 5 * cos(2 * angle) - 2 * cos(3 * angle) - cos(4 * angle);
        put(0.93 * sin(angle) ** 3 * section, (outline + 2) * 0.056 * section,
          0.47 * latitude * shell, sample * 0.48 + 0.22 * (1 - cos(angle)));
      } else if (name === 'lotus') {
        const layer = index % 4;
        const length = sqrt(sample);
        const side = latitude * sin(PI * length) ** 0.68;
        const petals = 11 - layer * 2;
        const phase = (Math.floor(random() * petals) + layer * 0.49) * tau / petals;
        const radius = (1 - 0.205 * layer) * length;
        const across = side * (0.245 - layer * 0.025);
        disc(Math.hypot(radius, across), phase + Math.atan2(across, radius),
          -0.42 + (0.48 + layer * 0.27) * length ** 2 + side * side * 0.16 + noise() * 0.014,
          0.39, 0, 0.12 + 0.23 * layer + 0.19 * length);
      } else if (name === 'helix') {
        const bridge = part > 0.66;
        const level = bridge ? Math.round(sample * 36) / 36 : sample;
        const phase = level * tau * 2.45;
        const strand = bridge ? latitude : index % 2 ? 1 : -1;
        const radius = 0.37 * strand;
        const fuzz = bridge ? 0.018 : 0.043;
        put(radius * cos(phase) + noise() * fuzz, 1.92 * level - 0.96 + noise() * fuzz,
          radius * sin(phase) + noise() * fuzz, 0.48 + strand * 0.41 + noise() * 0.07);
      } else if (part < 0.76) {
        const radius = 0.71 * radial * (1 + 0.018 * cos(10 * angle)) + noise() * 0.009;
        put(radius * cos(angle), 0.64 * latitude - 0.095 * latitude ** 13 - 0.09,
          radius * sin(angle), 0.32 + sample * 0.3 + latitude * 0.07);
      } else if (part < 0.79) {
        put(0.038 * cos(angle) + sample * 0.05, 0.45 + sample * 0.22, 0.038 * sin(angle), -0.65);
      } else if (part < 0.87) {
        const side = latitude * sin(PI * sample);
        put(0.03 + 0.51 * sample, 0.61 + 0.2 * sample + 0.13 * side,
          0.15 * sin(PI * sample) - side * 0.09, -0.75 - 0.25 * latitude);
      } else disc(0.93 + noise() * 0.073, angle, noise() * 0.028, 0.29, -0.38, random());
    }
  }

  generate(shape);
  points.set(target);
  for (let index = 0; index < count; index++) {
    const phase = random() * tau, latitude = random() * 2 - 1;
    const radius = 3.1 * sqrt(random()), radial = radius * sqrt(1 - latitude * latitude);
    space.set([radial * cos(phase), radius * latitude, radial * sin(phase)], index * 3);
  }
  for (let index = count; index < count + stars; index++) {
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
    attribute vec3 position;
    attribute float aMix, seed, aSparkle;
    attribute vec3 space;
    uniform vec4 view, motion;
    uniform mat3 rotation;
    uniform float expansion, tree;
    varying mediump float tint, light, flare;
    void main() {
      float time = motion.x;
      float phase = seed * 91.0;
      float pulse = sin(time * (0.8 + seed) + phase);
      tint = aMix;
      flare = aSparkle * (0.24 + 0.76 * pow(0.5 + 0.5 * sin(time * (6.0 + seed * 9.0) + phase), 4.0));
      if (aMix <= -3.0) {
        gl_Position = vec4(position.xy, 0.0, 1.0);
        gl_PointSize = position.z * view.w;
        light = -3.0 - aMix;
        flare = 0.0;
        return;
      }
      if (aMix < -1.5) {
        gl_Position = vec4(position.xy, 0.0, 1.0);
        gl_PointSize = (1.4 + 3.2 * position.z + flare * 5.0) * view.w;
        light = (0.29 + pulse * 0.12) * (0.45 + seed);
        return;
      }
      vec3 pos = position;
      float radius = length(pos);
      float age = clamp((motion.y - radius * 0.42) / 2.1, 0.0, 1.0);
      float wave = pow(max(0.0, sin(age * 3.141593)), 2.0);
      pos *= 1.0 + 0.013 * sin(time * 1.2) + wave * (0.2 + seed * 0.43);
      pos += vec3(pulse, cos(phase + time), sin(phase * 3.0 + time)) * (0.005 + 0.061 * wave);
      pos.y += motion.w * radius * 0.034 * sin(time * 1.6 + pos.x * 4.0 + pos.z * 2.0);
      pos = rotation * mix(pos, space + 0.018 * vec3(pulse, sin(time + phase), cos(time + phase)), expansion);
      float depth = 3.8 / (3.8 - pos.z);
      float blur = smoothstep(0.2, 1.1, abs(pos.z - 0.16));
      gl_Position = vec4(pos.xy * view.xy * depth * motion.z + vec2(0.0, view.z), 0.0, 1.0);
      gl_PointSize = (2.0 + seed * 2.3 + blur * 1.6 + flare * 13.0) * min(depth, 1.7) * view.w;
      light = (0.44 + 0.12 * pulse + flare * 0.52 + expansion * 0.28) * min(depth, 1.6) * (1.0 - blur * 0.48);
      float gold = tree * (1.0 - expansion) * (1.0 - smoothstep(0.12, 0.16, tint));
      light *= 1.0 + gold * 0.65;
      gl_PointSize += gold * view.w;
    }`;
  const fragment = `
    precision mediump float;
    uniform vec3 first, second, third;
    varying float tint, light, flare;
    void main() {
      vec2 offset = abs(gl_PointCoord * 2.0 - 1.0);
      float dist = dot(offset, offset);
      float core = exp(-(14.0 + 65.0 * flare) * dist);
      float rays = exp(-26.0 * min(offset.x, offset.y)) * flare * (1.0 - max(offset.x, offset.y));
      float glow = (core + 0.24 * exp(-4.5 * dist) + rays) * (1.0 - smoothstep(0.55, 1.0, dist));
      vec3 color = mix(mix(first, second, smoothstep(0.0, 0.5, tint)), third, smoothstep(0.5, 1.0, tint));
      if (tint <= -3.0) color = vec3(1.0, 0.58 + light * 0.25, 0.19);
      else if (tint < -1.5) color = vec3(0.72, 0.81, 1.0);
      else color = mix(color, vec3(0.43, 0.94, 0.38), clamp(-tint * 1.4, 0.0, 1.0));
      gl_FragColor = vec4(mix(color, vec3(1.0, 0.94, 0.82), core * 0.24), glow * light);
    }`;

  const rgb = hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255);
  let colors = palettes.gold, startColors, fadeStart;
  function blendPalette() {
    const t = (clock - fadeStart) / 0.55;
    if (t >= 1) {
      colors = palettes[palette];
      return;
    }
    colors = palettes[palette].map((hex, i) => '#' + rgb(hex).map((end, j) => {
      const start = startColors[i][j];
      return Math.round(255 * (start + (end - start) * t)).toString(16).padStart(2, '0');
    }).join(''));
  }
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
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
    function attribute(name, size, stride, offset) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    attribute('seed', 1, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, sparkle, gl.STATIC_DRAW);
    attribute('aSparkle', 1, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, space, gl.STATIC_DRAW);
    attribute('space', 3, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
    attribute('position', 3, 16, 0);
    attribute('aMix', 1, 16, 12);
    const uniforms = {};
    for (const name of ['view', 'motion', 'rotation', 'expansion', 'tree', 'first', 'second', 'third']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    let applied;
    const effects = points.subarray(steady * 4);
    return (magnify, changed, wind) => {
      if (changed) gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
      else if (burst < 2.4) gl.bufferSubData(gl.ARRAY_BUFFER, effects.byteOffset, effects);
      if (applied !== colors) {
        ['first', 'second', 'third'].forEach((key, index) => gl.uniform3fv(uniforms[key], rgb(colors[index])));
        applied = colors;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(uniforms.view, 2 * unit / width, 2 * unit / height, 1 - 2 * center / height, density * clamp(unit / density / 300, 0.68, 1.6));
      gl.uniform4f(uniforms.motion, clock, burst, magnify, wind);
      gl.uniformMatrix3fv(uniforms.rotation, false, rotation);
      gl.uniform1f(uniforms.expansion, expansion);
      gl.uniform1f(uniforms.tree, shape === 'tree' ? morph : 0);
      gl.drawArrays(gl.POINTS, 0, burst < 2.4 ? total : steady);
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
    sprite.width = 16 * 5;
    sprite.height = 16;
    const brush = sprite.getContext('2d');
    let applied;
    return (magnify, changed, wind) => {
      if (applied !== colors) {
        brush.clearRect(0, 0, sprite.width, 16);
        [...colors, '#91ea73', '#c9dcff'].forEach((color, index) => {
          const mid = index * 16 + 8;
          const glow = brush.createRadialGradient(mid, 8, 0, mid, 8, 8);
          glow.addColorStop(0, color);
          glow.addColorStop(0.32, color + '88');
          glow.addColorStop(1, color + '00');
          brush.fillStyle = glow;
          brush.fillRect(mid - 8, 0, 16, 16);
        });
        applied = colors;
      }
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'lighter';
      const limit = burst < 2.4 ? total : steady;
      for (let index = 0; index < limit; index += index < count ? Math.min(3, count - index) : 1) {
        const offset = index * 4;
        const left = points[offset], up = points[offset + 1], depth = points[offset + 2];
        const tint = points[offset + 3], seed = seeds[index];
        const pulse = sin(clock + seed * 80);
        if (index >= count) {
          const effect = index >= steady;
          context.globalAlpha = effect ? clamp(-3 - tint, 0, 1) : 0.23 + pulse * 0.1;
          const size = density * (effect ? depth : 2 + depth * 3);
          context.drawImage(sprite, effect ? 0 : 64, 0, 16, 16, (1 + left) * width / 2 - size / 2, (1 - up) * height / 2 - size / 2, size, size);
          continue;
        }
        const age = clamp((burst - Math.hypot(left, up, depth) * 0.42) / 2.1, 0, 1);
        const factor = (1 - expansion) * (1 + sin(clock) * 0.013 + sin(PI * age) ** 2 * (0.2 + seed * 0.43));
        const base = index * 3;
        const { horizontal, vertical, perspective } = project(left * factor + space[base] * expansion + pulse * 0.005,
          up * factor + space[base + 1] * expansion + wind * 0.03 * sin(clock + left * 4), depth * factor + space[base + 2] * expansion, magnify);
        const size = density * (3 + seed * 4) * Math.min(1.7, perspective);
        context.globalAlpha = 0.56 + pulse * 0.12;
        if (sparkle[index]) {
          const ray = size * (1 + sin(clock * 9 + seed * 90));
          context.drawImage(sprite, 0, 0, 16, 16, horizontal - ray, vertical - density, 2 * ray, 2 * density);
          context.drawImage(sprite, 0, 0, 16, 16, horizontal - density, vertical - ray, 2 * density, 2 * ray);
        }
        context.drawImage(sprite, (tint < 0 ? 3 : Math.round(tint * 2)) * 16, 0, 16, 16,
          horizontal - size / 2, vertical - size / 2, size, size);
      }
    };
  }

  function resize() {
    density = Math.min(devicePixelRatio || 1, 2);
    width = canvas.width = Math.max(1, Math.round(innerWidth * density));
    height = canvas.height = Math.max(1, Math.round(innerHeight * density));
    const zen = document.body.classList.contains('is-zen');
    const top = zen ? 0 : byId('hudTop').offsetHeight * density;
    const bottom = zen ? 0 : byId('hudBottom').offsetHeight * density;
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
    origin.set(points.subarray(0, origin.length));
    generate(name);
    shape = name;
    morph = 0;
    play('shape');
    select('shape', name, 'aria-selected');
  }

  function setPalette(name) {
    if (!Object.prototype.hasOwnProperty.call(palettes, name)) return;
    if (palette !== name) {
      startColors = colors.map(rgb);
      fadeStart = clock;
      palette = name;
    }
    select('palette', name, 'aria-checked');
  }

  function setAutoOrbit(enabled) {
    orbit = Boolean(enabled);
    byId('autoBtn').classList.toggle('is-active', orbit);
    byId('autoBtn').setAttribute('aria-pressed', orbit);
  }

  function setZen(enabled) {
    document.body.classList.toggle('is-zen', enabled);
    byId('hudToggleBtn').setAttribute('aria-pressed', enabled);
    byId('zenRestoreBtn').hidden = !enabled;
    byId('hudTop').inert = byId('hudBottom').inert = enabled;
    resize();
  }

  let toastTimer;
  function showToast(message) {
    const toast = byId('toastBanner');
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
    byId('soundBtn').classList.toggle('is-active', sound);
    byId('soundBtnIcon').textContent = sound ? '🔊' : '🔇';
    byId('soundBtn').setAttribute('aria-pressed', sound);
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
  albums.all = ['scenery', 'art', 'food'].flatMap(name => albums[name]?.slice(0, 4) || []);
  const layer = byId('photoLayer'), focus = byId('photoFocus');
  let photos = [], cards = [], front = 0, focused = -1, previousFocus;
  const isPhotoFocused = () => focused >= 0;

  function placePhotos(zoom) {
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
    focus.hidden = true;
    layer.inert = false;
    play('release');
    previousFocus?.focus({ preventScroll: true });
  }

  function openPhotoAt(index) {
    if (!photos.length || !Number.isInteger(index)) return;
    if (!isPhotoFocused()) previousFocus = document.activeElement;
    focused = (index % photos.length + photos.length) % photos.length;
    const photo = photos[focused];
    byId('pfImg').src = photo.src;
    byId('pfImg').alt = byId('pfTitle').textContent = photo.title;
    byId('pfDesc').textContent = photo.caption;
    byId('pfBadge').textContent = `✨ 星海胶片 · ${focused + 1} / ${photos.length}`;
    layer.inert = true;
    focus.hidden = false;
    if (!focus.contains(document.activeElement)) focus.querySelector('button').focus({ preventScroll: true });
    play('photo');
  }

  function grabFrontPhoto() {
    if (!photos.length) return showToast('请先点击「DIY 定制」添加你的照片吧 ✨');
    if (!isPhotoFocused()) openPhotoAt(front);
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
      title.textContent = photo.title;
      card.append(image, title);
      card.onclick = () => openPhotoAt(index);
      return card;
    });
    layer.replaceChildren(...cards);
    select('album', name, 'aria-selected');
    byId('photoUploadInput')?.parentElement.classList.toggle('is-active', name === 'local');
    placePhotos(cameraZoom());
  }

  function setCustomPhotos(list) {
    if (!Array.isArray(list)) return;
    albums.custom = list.slice();
    setAlbum('custom');
  }

  byId('photoUploadInput')?.addEventListener('change', event => {
    const files = Array.from(event.target.files).filter(file => file.type.startsWith('image/'));
    event.target.value = '';
    if (!files.length) return;
    albums.local?.forEach(photo => URL.revokeObjectURL(photo.src));
    albums.local = files.map(file => ({ src: URL.createObjectURL(file), title: file.name, caption: '来自你的本地相册 · 仅本次浏览可见' }));
    setAlbum('local');
  });
  byId('pfPrev').onclick = () => openPhotoAt(focused - 1);
  byId('pfNext').onclick = () => openPhotoAt(focused + 1);
  document.querySelectorAll('[data-pf-close]').forEach(control => control.onclick = releasePhoto);
  document.addEventListener('keydown', event => {
    if (!isPhotoFocused()) return;
    if (event.key === 'Escape') releasePhoto();
    else if (event.key === 'ArrowLeft') openPhotoAt(focused - 1);
    else if (event.key === 'ArrowRight') openPhotoAt(focused + 1);
    else if (event.key === 'Tab') {
      const controls = [...focus.querySelectorAll('button')];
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
    button.classList.toggle('is-exploded', exploded);
    button.setAttribute('aria-pressed', exploded);
    button.textContent = exploded ? '✨ 聚拢星海' : '💥 繁华炸开';
    if (exploded) triggerBurst();
    else {
      burst = 4;
      play('gather');
    }
  }
  const toggleExploded = () => setExploded(!exploded);
  window.StarlightEngine = {
    setExploded, toggleExploded, grabFrontPhoto, releasePhoto, openPhotoAt, isPhotoFocused, setAlbum, toggleSound,
    setCustomPhotos, setShape, nextShape: () => setShape(names[(names.indexOf(shape) + 1) % names.length]),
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
  byId('autoBtn').onclick = () => setAutoOrbit(!orbit);
  document.querySelectorAll('[data-album]').forEach(button => button.onclick = () => setAlbum(button.dataset.album));
  byId('explodeBtn').onclick = toggleExploded;
  byId('grabBtn').onclick = grabFrontPhoto;
  byId('soundBtn').onclick = toggleSound;
  byId('hudToggleBtn').onclick = () => setZen(true);
  byId('zenRestoreBtn').onclick = () => setZen(false);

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
    return smooth.zoom * smooth.spread * (1 + (galleryFit - 1) * expansion);
  }

  let frameId, lastTime, wind = 0;
  function frame(now) {
    const elapsed = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    clock += elapsed;
    if (colors !== palettes[palette]) blendPalette();
    burst = Math.min(4, burst + elapsed);
    const changed = morph < 1;
    if (changed) {
      morph = Math.min(1, morph + elapsed / 1.35);
      const ease = morph * morph * (3 - 2 * morph);
      for (let index = 0; index < target.length; index++) {
        points[index] = origin[index] + (target[index] - origin[index]) * ease;
      }
    }
    if (!pointers.size) {
      if (orbit && !hand.active && !isPhotoFocused()) cruise += elapsed * 0.105;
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
  try {
    const gl = canvas.getContext('webgl', { antialias: false, depth: false });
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
