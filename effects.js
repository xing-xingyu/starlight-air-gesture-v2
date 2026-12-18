(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const bgCanvas = byId('nebulaCanvas');
  const ctx = bgCanvas ? bgCanvas.getContext('2d') : null;
  const midCanvas = byId('midSparkCanvas');
  const midCtx = midCanvas ? midCanvas.getContext('2d') : null;
  const frontCanvas = byId('frontSparkCanvas');
  const frontCtx = frontCanvas ? frontCanvas.getContext('2d') : null;

  const fx = {
    nebula: 0.16,      // 深空边缘星云薄雾浓度（克制留黑，凸显宝石对比度）0 ~ 1.5
    aurora: 0.18,      // 🌌 深空边缘极光丝带强度（默认轻柔不发白）0 ~ 1.5
    starrain: 0.22,    // 🌠 动态星尘细雨浓度 0 ~ 1.5
    core: 0.12,        // 💎 电影级深空微光星核（极低浓度防中心发灰）0 ~ 1.6
    meteors: 0.55,     // 浪漫流星雨频率 0 ~ 1.5
    wonders: 1.0,      // 展开宇宙奇观（圆润星空许愿瓶/迷你立体小星球/琉璃光球）0 ~ 1.8
    orbits: 0.0,       // 💫 3D 线框星轨（默认关闭，保持中央粒子雕塑极致纯净）0 ~ 1.8
    trail: 0.0,        // 静态关闭拖尾（防静止叠加发白，手动可调）0 ~ 1.0
    sparkle: 1.0,      // 钻石星芒强度 0 ~ 2.0
    bokeh: 0.38,       // 镜头景深散景 0 ~ 2.0
    musicReact: 0.85,  // 音乐律动联动 0 ~ 1.5
    showMode: false,   // 自动漫游展演开关
    showInterval: 10   // 自动换造型间隔（秒）
  };

  let W = 1, H = 1, dpr = 1, t = 0;
  const blobs = [
    { rx: 0.08, ry: 0.14, r: 0.34, spx: 0.09, spy: 0.07, ph: 0.4, c: [82, 58, 178] },
    { rx: 0.92, ry: 0.82, r: 0.36, spx: 0.08, spy: 0.10, ph: 2.1, c: [188, 96, 52] },
    { rx: 0.88, ry: 0.16, r: 0.30, spx: 0.11, spy: 0.06, ph: 4.0, c: [42, 134, 184] },
    { rx: 0.12, ry: 0.86, r: 0.32, spx: 0.06, spy: 0.09, ph: 5.2, c: [168, 66, 118] }
  ];
  const meteors = [];
  let meteorCooldown = 1.2;

  // 🌌 展开星海时浮现的 20 个 3D 宇宙奇观：圆润星空许愿瓶 / 多类型立体小星球 / 虹彩琉璃泡泡与小弯月
  const wonderSpecs = [
    // 8 颗不同风格的立体小星球（含双环土星、冰蓝星、樱桃星、紫云星、水豚小橘星等）
    { kind: 'planet', r: 30, c1: '#fff1c9', c2: '#e89b48', c3: '#5a2d14', ring: '#ffdca0', ring2: '#88d8ff', tilt: -0.34, band: true },
    { kind: 'planet', r: 23, c1: '#d8f6ff', c2: '#4ea8f5', c3: '#162c6e', ring: '#a2e4ff', tilt: 0.42 },
    { kind: 'planet', r: 25, c1: '#ffe2ee', c2: '#f27aa8', c3: '#68214a', ring: '#ffcb9a', tilt: -0.22 },
    { kind: 'planet', r: 22, c1: '#ece0ff', c2: '#9a72f2', c3: '#2c1b66', ring: '#d8b4ff', ring2: '#ffd498', tilt: 0.28 },
    { kind: 'planet', r: 21, c1: '#ffe69e', c2: '#ff822e', c3: '#8f3008', leaf: true, tilt: -0.15 },
    { kind: 'planet', r: 18, c1: '#d8fff1', c2: '#3cc8a4', c3: '#104e4b', ring: '#9effe2', tilt: 0.5 },
    { kind: 'planet', r: 19, c1: '#fff7e8', c2: '#d9c6b0', c3: '#4a4358', tilt: 0.1 },
    { kind: 'planet', r: 20, c1: '#ffd4d8', c2: '#e8486c', c3: '#5c1428', ring: '#ffe3a8', tilt: -0.45 },
    // 6 只圆润通透的星空许愿瓶（玻璃高光弧线 + 软木小瓶塞 + 瓶内闪烁星尘与小星星）
    { kind: 'bottle', r: 24, liquid: ['#24347a', '#6d5ce8', '#ffd98a'], star: '#fff2c2', lean: -0.22 },
    { kind: 'bottle', r: 22, liquid: ['#3b1d5e', '#c95ca8', '#ffb8d8'], star: '#ffe6f2', lean: 0.18 },
    { kind: 'bottle', r: 23, liquid: ['#123c5c', '#2fa4d8', '#9ceeff'], star: '#e8fcff', lean: -0.14 },
    { kind: 'bottle', r: 21, liquid: ['#4c2818', '#d97a38', '#ffe3a3'], star: '#fff6d6', lean: 0.25 },
    { kind: 'bottle', r: 20, liquid: ['#212a64', '#7a68e6', '#a8e2ff'], star: '#ffffff', lean: -0.28 },
    { kind: 'bottle', r: 22, liquid: ['#4a1b3d', '#e06388', '#ffd29e'], star: '#fff0cc', lean: 0.12 },
    // 6 个梦幻虹彩琉璃光球与发光小弯月
    { kind: 'orb', r: 17, hue: [120, 224, 255], rim: '#ffb8ec' },
    { kind: 'orb', r: 15, hue: [255, 200, 130], rim: '#98e6ff' },
    { kind: 'orb', r: 16, hue: [195, 146, 255], rim: '#ffe29e' },
    { kind: 'orb', r: 14, hue: [255, 160, 200], rim: '#b5f0ff' },
    { kind: 'moon', r: 20, c1: '#fff5cf', c2: '#f2b85c', lean: -0.3 },
    { kind: 'moon', r: 17, c1: '#e6f5ff', c2: '#9cc8ff', lean: 0.35 }
  ];

  const goldenA = Math.PI * (3 - Math.sqrt(5));
  const wonders = wonderSpecs.map((spec, i) => {
    const u = (i + 0.5) / wonderSpecs.length;
    const lat = 1 - 2 * u;
    const rad = Math.sqrt(Math.max(0.04, 1 - lat * lat));
    const phi = i * goldenA * 1.35 + 0.5;
    const dist = 1.18 + (i % 4) * 0.24;
    return {
      ...spec,
      bx: dist * rad * Math.cos(phi),
      by: dist * lat * 0.86,
      bz: dist * rad * Math.sin(phi),
      phase: i * 1.17,
      bobSpeed: 0.55 + (i % 5) * 0.14
    };
  });

  function drawFourStar(c, x, y, rad, color, alpha) {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.quadraticCurveTo(x, y, x, y + rad);
    c.quadraticCurveTo(x, y, x - rad, y);
    c.quadraticCurveTo(x, y, x, y - rad);
    c.fill();
    c.restore();
  }

  function drawPlanet(c, w, s) {
    const r = w.r * s;
    c.save();
    c.rotate(w.tilt);
    // 柔和大光晕
    const halo = c.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
    halo.addColorStop(0, w.c2 + '55');
    halo.addColorStop(0.55, w.c2 + '18');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    c.fill();

    // 后半行星光环
    if (w.ring) {
      c.save();
      c.strokeStyle = w.ring;
      c.lineWidth = Math.max(1.2, r * 0.16);
      c.globalAlpha *= 0.72;
      c.beginPath();
      c.ellipse(0, 0, r * 1.88, r * 0.52, 0, Math.PI, Math.PI * 2);
      c.stroke();
      if (w.ring2) {
        c.strokeStyle = w.ring2;
        c.lineWidth = Math.max(0.9, r * 0.08);
        c.beginPath();
        c.ellipse(0, 0, r * 2.22, r * 0.62, 0, Math.PI, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }

    // 圆润立体星球本体（受光渐层）
    const grad = c.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.08, 0, 0, r);
    grad.addColorStop(0, w.c1);
    grad.addColorStop(0.56, w.c2);
    grad.addColorStop(1, w.c3);
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();

    // 细腻行星大气条纹
    if (w.band) {
      c.save();
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.clip();
      c.strokeStyle = 'rgba(255,248,225,0.28)';
      c.lineWidth = Math.max(1, r * 0.13);
      c.beginPath();
      c.moveTo(-r, -r * 0.22);
      c.quadraticCurveTo(0, -r * 0.06, r, -r * 0.24);
      c.moveTo(-r, r * 0.28);
      c.quadraticCurveTo(0, r * 0.42, r, r * 0.24);
      c.stroke();
      c.restore();
    }

    // 球面高光小月牙
    c.fillStyle = 'rgba(255,255,255,0.34)';
    c.beginPath();
    c.ellipse(-r * 0.36, -r * 0.36, r * 0.26, r * 0.14, -0.7, 0, Math.PI * 2);
    c.fill();

    // 水豚小橘星专属翠绿小叶！
    if (w.leaf) {
      c.fillStyle = '#5ee87d';
      c.beginPath();
      c.ellipse(r * 0.24, -r * 1.04, r * 0.34, r * 0.15, -0.45, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#9c6230';
      c.lineWidth = Math.max(1.2, r * 0.09);
      c.beginPath();
      c.moveTo(0, -r * 0.92);
      c.lineTo(r * 0.05, -r * 1.24);
      c.stroke();
    }

    // 前半行星光环（立体遮挡在球体前方）
    if (w.ring) {
      c.save();
      c.strokeStyle = w.ring;
      c.lineWidth = Math.max(1.4, r * 0.17);
      c.globalAlpha *= 0.92;
      c.beginPath();
      c.ellipse(0, 0, r * 1.88, r * 0.52, 0, 0, Math.PI);
      c.stroke();
      if (w.ring2) {
        c.strokeStyle = w.ring2;
        c.lineWidth = Math.max(0.9, r * 0.09);
        c.beginPath();
        c.ellipse(0, 0, r * 2.22, r * 0.62, 0, 0, Math.PI);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  }

  function drawStarBottle(c, w, s, time) {
    const r = w.r * s;
    c.save();
    c.rotate(w.lean + Math.sin(time * 0.9 + w.phase) * 0.12);

    // 瓶身柔和星光外晕
    const aura = c.createRadialGradient(0, r * 0.15, r * 0.15, 0, r * 0.15, r * 2.15);
    aura.addColorStop(0, w.liquid[1] + '52');
    aura.addColorStop(0.55, w.liquid[2] + '1f');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, r * 0.15, r * 2.15, 0, Math.PI * 2);
    c.fill();

    // 圆滚滚的星空玻璃瓶路径（细颈 + 圆润球腹）
    c.beginPath();
    c.moveTo(-r * 0.24, -r * 1.04);
    c.lineTo(r * 0.24, -r * 1.04);
    c.lineTo(r * 0.24, -r * 0.68);
    c.bezierCurveTo(r * 0.96, -r * 0.56, r * 1.04, r * 0.45, r * 0.72, r * 0.88);
    c.quadraticCurveTo(0, r * 1.16, -r * 0.72, r * 0.88);
    c.bezierCurveTo(-r * 1.04, r * 0.45, -r * 0.96, -r * 0.56, -r * 0.24, -r * 0.68);
    c.closePath();

    // 瓶内梦幻星云渐层液
    const bg = c.createLinearGradient(0, -r * 0.9, 0, r * 1.05);
    bg.addColorStop(0, 'rgba(215, 236, 255, 0.22)');
    bg.addColorStop(0.32, w.liquid[0] + 'bb');
    bg.addColorStop(0.72, w.liquid[1] + 'cc');
    bg.addColorStop(1, w.liquid[2] + 'ee');
    c.fillStyle = bg;
    c.fill();

    // 瓶内闪烁星尘与许愿小星（裁切在瓶身内）
    c.save();
    c.clip();
    const tw = 0.65 + 0.35 * Math.sin(time * 3.8 + w.phase);
    drawFourStar(c, 0, r * 0.22, r * 0.34 * tw, w.star, 0.95);
    drawFourStar(c, -r * 0.36, r * 0.52, r * 0.18, '#ffffff', 0.82);
    drawFourStar(c, r * 0.34, -r * 0.05, r * 0.16, w.star, 0.78);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.4 + time * 0.6 + w.phase;
      c.fillStyle = 'rgba(255,252,235,0.85)';
      c.beginPath();
      c.arc(Math.cos(a) * r * 0.44, r * 0.35 + Math.sin(a * 1.3) * r * 0.34, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 晶莹玻璃瓶轮廓与瓶口环
    c.strokeStyle = 'rgba(232, 245, 255, 0.78)';
    c.lineWidth = Math.max(1.1, r * 0.065);
    c.stroke();

    c.fillStyle = 'rgba(235, 246, 255, 0.68)';
    c.beginPath();
    c.roundRect ? c.roundRect(-r * 0.31, -r * 1.09, r * 0.62, r * 0.13, r * 0.06) : c.rect(-r * 0.31, -r * 1.09, r * 0.62, r * 0.13);
    c.fill();

    // 暖棕色圆润软木小瓶塞
    const cork = c.createLinearGradient(-r * 0.2, -r * 1.32, r * 0.2, -r * 1.06);
    cork.addColorStop(0, '#e6b882');
    cork.addColorStop(1, '#9b6233');
    c.fillStyle = cork;
    c.beginPath();
    c.moveTo(-r * 0.22, -r * 1.32);
    c.lineTo(r * 0.22, -r * 1.32);
    c.lineTo(r * 0.18, -r * 1.06);
    c.lineTo(-r * 0.18, -r * 1.06);
    c.closePath();
    c.fill();

    // 左侧圆润玻璃高光弧线
    c.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    c.lineWidth = Math.max(1.3, r * 0.09);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, r * 0.18, r * 0.66, Math.PI * 0.78, Math.PI * 1.18);
    c.stroke();
    c.restore();
  }

  function drawGlassOrb(c, w, s, time) {
    const r = w.r * s;
    const [hr, hg, hb] = w.hue;
    const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.05, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.45, `rgba(${hr},${hg},${hb},0.22)`);
    g.addColorStop(0.84, `rgba(${hr},${hg},${hb},0.48)`);
    g.addColorStop(1, w.rim);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.58)';
    c.lineWidth = Math.max(1, r * 0.06);
    c.stroke();
    drawFourStar(c, r * 0.15, r * 0.12, r * (0.28 + 0.12 * Math.sin(time * 4 + w.phase)), '#fff8e8', 0.9);
  }

  function drawMoon(c, w, s) {
    const r = w.r * s;
    c.save();
    c.rotate(w.lean);
    const aura = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.0);
    aura.addColorStop(0, w.c2 + '55');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, r * 2.0, 0, Math.PI * 2);
    c.fill();

    // 发光弯月
    const g = c.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, w.c1);
    g.addColorStop(1, w.c2);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0.45, Math.PI * 2 - 0.45, false);
    c.arc(r * 0.42, -r * 0.08, r * 0.78, Math.PI * 2 - 0.85, 0.85, true);
    c.closePath();
    c.fill();
    drawFourStar(c, r * 0.52, -r * 0.38, r * 0.28, '#fff7dc', 0.92);
    c.restore();
  }

  function drawWonders(c, time, pulse) {
    if (fx.wonders <= 0.01) return;
    const snap = window.StarlightEngine?.getCameraSnapshot?.();
    if (!snap || !snap.rotation) return;
    // 仅在张掌展开/繁华炸开时涌现全部 20 个圆润星球与星空许愿瓶，聚拢态保持中央 3D 粒子雕塑 100% 纯净无遮挡！
    const expandReveal = Math.min(1, Math.max(0, (snap.expansion - 0.06) / 0.50));
    const reveal = expandReveal;
    if (reveal < 0.02) return;
    const ease = reveal * reveal * (3 - 2 * reveal);
    const rot = snap.rotation;
    const scaleRatio = W / Math.max(1, snap.width);
    const unitPx = snap.unit * scaleRatio;
    const cx = W * 0.5;
    const cy = snap.center * scaleRatio;
    const spreadMult = 0.62 + 0.92 * snap.expansion;
    const projected = [];

    for (let i = 0; i < wonders.length; i++) {
      const w = wonders[i];
      const bob = Math.sin(time * w.bobSpeed + w.phase) * 0.09;
      const sway = Math.cos(time * w.bobSpeed * 0.7 + w.phase) * 0.06;
      const lx = (w.bx + sway) * spreadMult;
      const ly = (w.by + bob) * spreadMult;
      const lz = w.bz * spreadMult;
      const back = rot[2] * lx + rot[5] * ly + rot[8] * lz;
      const persp = 3.8 / Math.max(0.45, 3.8 - back);
      const f = unitPx * persp * snap.zoom;
      const sx = cx + f * (rot[0] * lx + rot[6] * lz);
      const sy = cy - f * (rot[1] * lx + rot[4] * ly + rot[7] * lz);
      projected.push({ w, sx, sy, back, persp });
    }
    // 严格按 3D 景深由远到近排序绘制
    projected.sort((a, b) => a.back - b.back);

    // 照片模式保留全部 20 个星球与星空许愿瓶，但温柔压低亮度至 0.58x 不抢照片主角风头；纯粒子模式满光绽放！
    const modeTone = snap.pureMode ? 0.95 : 0.58;
    const sizeBase = Math.min(W, H) / 860 * (0.65 + 0.35 * ease) * (0.72 + 0.28 * fx.wonders) * (1 + pulse * 0.06);
    for (const item of projected) {
      const depthAlpha = Math.max(0.18, Math.min(1, 0.52 + item.back * 0.28));
      const alpha = Math.min(0.92, ease * depthAlpha * Math.min(1.2, fx.wonders) * modeTone);
      if (alpha < 0.03) continue;
      c.save();
      c.translate(item.sx, item.sy);
      c.globalAlpha = alpha;
      const s = sizeBase * Math.min(1.55, item.persp);
      if (item.w.kind === 'planet') drawPlanet(c, item.w, s);
      else if (item.w.kind === 'bottle') drawStarBottle(c, item.w, s, time);
      else if (item.w.kind === 'orb') drawGlassOrb(c, item.w, s, time);
      else drawMoon(c, item.w, s);
      c.restore();
    }
  }

  // 💫 围绕中央 3D 雕塑的双层交叉发光星轨（纯粒子殿堂模式拉满，带奔跑星光亮点！）
  const orbitDefs = [
    { rx: 1.18, rz: 1.18, tiltX: 0.42, tiltZ: 0.28, color: '255, 214, 146', speed: 0.58 },
    { rx: 1.32, rz: 1.06, tiltX: -0.52, tiltZ: -0.34, color: '132, 212, 255', speed: -0.44 },
    { rx: 1.44, rz: 1.36, tiltX: 0.16, tiltZ: -0.62, color: '218, 152, 255', speed: 0.32 }
  ];
  function drawOrbits(c, time, pulse) {
    if (fx.orbits <= 0.01) return;
    const snap = window.StarlightEngine?.getCameraSnapshot?.();
    if (!snap || !snap.rotation) return;
    const modeBoost = snap.pureMode ? 1.0 : 0.42;
    const fadeOut = Math.max(0.15, 1 - snap.expansion * 0.65);
    const alphaBase = Math.min(0.82, (0.28 + pulse * 0.18) * fx.orbits * modeBoost * fadeOut);
    if (alphaBase < 0.03) return;
    const rot = snap.rotation;
    const scaleRatio = W / Math.max(1, snap.width);
    const unitPx = snap.unit * scaleRatio;
    const cx = W * 0.5, cy = snap.center * scaleRatio;
    const countOrbits = snap.pureMode ? 3 : 2;

    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let oi = 0; oi < countOrbits; oi++) {
      const o = orbitDefs[oi];
      const ctX = Math.cos(o.tiltX), stX = Math.sin(o.tiltX);
      const ctZ = Math.cos(o.tiltZ), stZ = Math.sin(o.tiltZ);
      const steps = 96;
      const pts = [];
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const x0 = o.rx * Math.cos(a), z0 = o.rz * Math.sin(a), y0 = 0;
        const y1 = y0 * ctX - z0 * stX, z1 = y0 * stX + z0 * ctX;
        const x2 = x0 * ctZ - y1 * stZ, y2 = x0 * stZ + y1 * ctZ;
        const back = rot[2] * x2 + rot[5] * y2 + rot[8] * z1;
        const persp = 3.8 / Math.max(0.45, 3.8 - back);
        const f = unitPx * persp * snap.zoom;
        pts.push([cx + f * (rot[0] * x2 + rot[6] * z1), cy - f * (rot[1] * x2 + rot[4] * y2 + rot[7] * z1), persp]);
      }
      c.strokeStyle = `rgba(${o.color}, ${alphaBase.toFixed(3)})`;
      c.lineWidth = (snap.pureMode ? 1.55 : 1.1) * dpr;
      c.beginPath();
      pts.forEach((p, idx) => idx ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      c.stroke();

      // 沿星轨高速划过的发光流星珠
      for (let b = 0; b < 2; b++) {
        const idx = Math.floor((((time * o.speed + b * 0.5) % 1 + 1) % 1) * steps);
        const pt = pts[idx];
        if (!pt) continue;
        drawFourStar(c, pt[0], pt[1], (5.5 + pulse * 3) * dpr * Math.min(1.4, pt[2]), '#fff8e2', Math.min(0.95, alphaBase * 2.1));
      }
    }
    c.restore();
  }

  // 🌟 全屏星光闪烁光幕（护眼上限保护：钻石闪 / 极光闪 / 星爆狂欢闪）
  const glints = Array.from({ length: 28 }, (_, i) => ({
    x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
    y: (Math.sin(i * 78.233) * 24634.6345) % 1,
    speed: 2.2 + (i % 7) * 0.65,
    ph: i * 1.73,
    size: 5 + (i % 5) * 2.6,
    color: ['#fff3cf', '#9ce8ff', '#ffc2e2', '#d2b8ff', '#ffe29e'][i % 5]
  })).map(g => ({ ...g, x: Math.abs(g.x), y: Math.abs(g.y) }));

  function drawFlashLayer(c, time, pulse) {
    const snap = window.StarlightEngine?.getCameraSnapshot?.();
    const mode = snap?.flashMode || 'off';
    if (mode === 'off') return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (mode === 'aurora' || mode === 'party') {
      const wave = 0.5 + 0.5 * Math.sin(time * (mode === 'party' ? 4.6 : 1.9));
      const hue = (time * (mode === 'party' ? 75 : 28)) % 360;
      const g = c.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.72);
      const peak = mode === 'party' ? (0.09 + 0.09 * wave + pulse * 0.06) : (0.07 + 0.06 * wave);
      g.addColorStop(0, `hsla(${hue}, 88%, 68%, ${Math.min(0.22, peak).toFixed(3)})`);
      g.addColorStop(0.55, `hsla(${(hue + 55) % 360}, 85%, 56%, ${(peak * 0.45).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    const count = mode === 'party' ? glints.length : mode === 'diamond' ? 22 : 14;
    const speedMult = mode === 'party' ? 1.85 : mode === 'diamond' ? 1.35 : 0.9;
    for (let i = 0; i < count; i++) {
      const gl = glints[i];
      const tw = Math.pow(0.5 + 0.5 * Math.sin(time * gl.speed * speedMult + gl.ph), 4);
      if (tw < 0.08) continue;
      drawFourStar(c, gl.x * W, gl.y * H, gl.size * dpr * (0.55 + tw * 0.95), gl.color, Math.min(0.88, tw * 0.88));
    }
    c.restore();
  }

  // 🌌 5.0 流动全屏极光幕布（随当前配色与音律柔波涌动，彻底告别纯黑背景）
  const auroraThemes = {
    gold: [[72, 224, 198], [248, 178, 96], [166, 118, 255]],
    aurora: [[52, 240, 206], [102, 168, 255], [192, 112, 255]],
    sakura: [[255, 138, 194], [255, 186, 128], [164, 132, 255]],
    tangerine: [[255, 152, 74], [255, 96, 148], [116, 214, 255]]
  };

  function drawAuroraCurtain(c, time, pulse, snap) {
    if (fx.aurora <= 0.01) return;
    const isCinema = snap?.qualityTier !== 'balanced';
    const colors = auroraThemes[snap?.palette] || auroraThemes.gold;
    const count = isCinema ? 4 : 2;
    const strength = fx.aurora * (isCinema ? 0.72 : 0.56) * (1 + pulse * 0.18);

    c.save();
    c.globalCompositeOperation = 'screen';
    for (let b = 0; b < count; b++) {
      const col = colors[b % colors.length];
      // 极光退居深空顶部边沿，把屏幕中央 100% 留给深黑丝绒与发光粒子雕塑
      const cx = W * (0.14 + (b / Math.max(1, count - 1)) * 0.72 + Math.sin(time * (0.16 + b * 0.04) + b * 1.9) * 0.09);
      const cy = H * (0.08 + (b % 2) * 0.09 + Math.cos(time * (0.13 + b * 0.03) + b) * 0.03);
      const rx = W * (0.30 + (b % 2) * 0.10);
      const ry = H * (0.13 + (b % 2) * 0.04);
      const tilt = Math.sin(time * 0.12 + b * 1.4) * 0.16 - 0.08 + (b % 2) * 0.16;
      const alpha = Math.min(0.14, (0.085 - (b % 2) * 0.012) * strength);
      if (alpha <= 0.003) continue;

      c.save();
      c.translate(cx, cy);
      c.rotate(tilt);
      c.scale(1, ry / Math.max(1, rx));
      const grad = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.42, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(alpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  // 🌠 5.0 动态星尘瀑布 / 银河星雨（丝滑落星尘，电影档满配，手机档轻量 60fps）
  const rainDrops = Array.from({ length: 68 }, (_, i) => ({
    x: (Math.sin(i * 43.17 + 1.2) * 0.5 + 0.5),
    y: (Math.sin(i * 91.73 + 3.4) * 0.5 + 0.5),
    speed: 0.045 + (i % 9) * 0.014,
    drift: -0.012 + (i % 5) * 0.005,
    len: 18 + (i % 7) * 9,
    size: 1.0 + (i % 4) * 0.55,
    ph: i * 1.31,
    color: ['255,238,196', '156,232,255', '255,198,230', '208,186,255', '255,212,148'][i % 5]
  }));

  function drawStarRain(c, dt, time, pulse, snap) {
    if (fx.starrain <= 0.01) return;
    const isCinema = snap?.qualityTier !== 'balanced';
    const count = isCinema ? rainDrops.length : 28;
    const alphaBase = Math.min(0.72, (0.28 + pulse * 0.14) * fx.starrain * (isCinema ? 1.0 : 0.82));

    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const r = rainDrops[i];
      r.y += r.speed * dt * (0.75 + fx.starrain * 0.45);
      r.x += r.drift * dt;
      if (r.y > 1.08) {
        r.y = -0.08;
        r.x = (r.x + 0.37) % 1;
      }
      if (r.x < -0.05) r.x += 1.1;
      if (r.x > 1.05) r.x -= 1.1;

      const tw = 0.45 + 0.55 * Math.sin(time * 3.1 + r.ph);
      const a = alphaBase * tw;
      if (a < 0.04) continue;
      const sx = r.x * W;
      const sy = r.y * H;
      const lenPx = r.len * dpr * (0.7 + fx.starrain * 0.45);
      const tx = sx - r.drift * 90 * dpr;
      const ty = sy - lenPx;

      const g = c.createLinearGradient(sx, sy, tx, ty);
      g.addColorStop(0, `rgba(${r.color}, ${a.toFixed(3)})`);
      g.addColorStop(1, `rgba(${r.color}, 0)`);
      c.strokeStyle = g;
      c.lineWidth = r.size * dpr * 0.9;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(tx, ty);
      c.stroke();

      if (i % 3 === 0) {
        drawFourStar(c, sx, sy, r.size * dpr * 2.1, `rgba(${r.color}, 1)`, a * 0.95);
      }
    }
    c.restore();
  }

  // 💎 5.0 电影级实体星核 + 3D 双螺旋流光丝带（致敬并超越 NEBULA 实体细节层）
  function drawCoreAndRibbons(c, time, pulse, snap) {
    if (fx.core <= 0.01 || !snap || !snap.rotation) return;
    const isCinema = snap.qualityTier !== 'balanced';
    const rot = snap.rotation;
    const scaleRatio = W / Math.max(1, snap.width);
    const unitPx = snap.unit * scaleRatio;
    const cx = W * 0.5;
    const cy = snap.center * scaleRatio;
    const fadeOut = Math.max(0.12, 1 - snap.expansion * 0.78);
    const boost = fx.core * fadeOut * (snap.pureMode ? 1.15 : 0.92);
    if (boost < 0.05) return;

    const proj = (x, y, z) => {
      const back = rot[2] * x + rot[5] * y + rot[8] * z;
      const persp = 3.8 / Math.max(0.45, 3.8 - back);
      const f = unitPx * persp * snap.zoom;
      return [cx + f * (rot[0] * x + rot[6] * z), cy - f * (rot[1] * x + rot[4] * y + rot[7] * z), back, persp];
    };

    c.save();
    // A. 中央体积感多层次发光星核 / 实体通透星球细节
    const centerP = proj(0, 0, 0);
    const coreR = Math.max(24, unitPx * 0.42 * snap.zoom);
    c.globalCompositeOperation = 'screen';

    if (snap.shape === 'saturn') {
      const r = unitPx * 0.34 * snap.zoom;
      const g = c.createRadialGradient(centerP[0] - r * 0.3, centerP[1] - r * 0.3, r * 0.06, centerP[0], centerP[1], r);
      g.addColorStop(0, `rgba(255, 242, 206, ${(0.42 * boost).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(232, 152, 72, ${(0.28 * boost).toFixed(3)})`);
      g.addColorStop(1, 'rgba(62, 24, 12, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(centerP[0], centerP[1], r, 0, Math.PI * 2);
      c.fill();
    } else if (snap.shape === 'moon') {
      const r = unitPx * 0.56 * snap.zoom;
      const g = c.createRadialGradient(centerP[0] - r * 0.16, centerP[1] - r * 0.12, r * 0.08, centerP[0], centerP[1], r);
      g.addColorStop(0, `rgba(255, 244, 206, ${(0.34 * boost).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(176, 210, 255, ${(0.18 * boost).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(centerP[0], centerP[1], r, 0, Math.PI * 2);
      c.fill();
    } else {
      const haloR = coreR * (1.85 + pulse * 0.28);
      const colMap = {
        wings: ['255, 246, 224', '128, 206, 255'],
        dragon: ['255, 198, 92', '255, 86, 98'],
        whale: ['112, 232, 255', '156, 126, 255'],
        ferris: ['255, 186, 228', '118, 224, 255'],
        text: ['255, 226, 162', '126, 218, 255'],
        prince: ['255, 148, 178', '255, 214, 134']
      };
      const [cA, cB] = colMap[snap.shape] || ['255, 218, 152', '138, 186, 255'];
      const g = c.createRadialGradient(centerP[0], centerP[1], 0, centerP[0], centerP[1], haloR);
      g.addColorStop(0, `rgba(${cA}, ${(0.22 * boost).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${cB}, ${(0.11 * boost).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(centerP[0], centerP[1], haloR, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // ⚡ 5.0 双手星穹等离子能量光桥（致敬并超越 NEBULA-HAND）
  function drawDualHandBridge(c, time, pulse, snap) {
    const dh = snap?.dualHand;
    if (!dh || !dh.active) return;
    const x1 = dh.x1 * W, y1 = dh.y1 * H;
    const x2 = dh.x2 * W, y2 = dh.y2 * H;
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.max(20, Math.hypot(dx, dy));
    const nx = -dy / len, ny = dx / len;

    c.save();
    c.globalCompositeOperation = 'lighter';

    // 1. 左右掌心能量光团
    [[x1, y1, '255, 206, 122', '#fff4d6'], [x2, y2, '112, 232, 255', '#e4fbff']].forEach(([px, py, rgb, core]) => {
      const r = (34 + dh.spread * 24 + pulse * 14) * dpr;
      const g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, core);
      g.addColorStop(0.28, `rgba(${rgb}, 0.78)`);
      g.addColorStop(0.65, `rgba(${rgb}, 0.24)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
      drawFourStar(c, px, py, r * 0.52, core, 0.92);
    });

    // 2. 三股霓虹等离子电流光桥
    const strands = [
      { color: '255, 214, 138', amp: 14, freq: 3.5, width: 2.6 },
      { color: '188, 138, 255', amp: 20, freq: 5.2, width: 2.0 },
      { color: '112, 234, 255', amp: 12, freq: 4.4, width: 1.8 }
    ];
    for (let s = 0; s < strands.length; s++) {
      const st = strands[s];
      c.strokeStyle = `rgba(${st.color}, ${(0.68 + dh.spread * 0.18).toFixed(3)})`;
      c.lineWidth = st.width * dpr;
      c.beginPath();
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const env = Math.sin(u * Math.PI);
        const off = Math.sin(u * Math.PI * st.freq + time * 9.5 + s * 2.1) * st.amp * dpr * env * (0.65 + dh.spread * 0.5);
        const px = x1 + dx * u + nx * off;
        const py = y1 + dy * u + ny * off;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }

    // 3. 光桥中心星核脉冲闪光
    drawFourStar(c, mx, my, (16 + dh.spread * 18 + pulse * 10) * dpr, '#fff8e8', 0.95);
    c.restore();
  }

  function resize() {
    if (!bgCanvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = bgCanvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
    H = bgCanvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
    if (midCanvas) { midCanvas.width = W; midCanvas.height = H; }
    if (frontCanvas) { frontCanvas.width = W; frontCanvas.height = H; }
  }

  // ✨ 6.5 照片夹层 & 近景飘过 3D 星光点点（严格同步 3D 相机矩阵，随旋转真实穿梭在每层照片之间！）
  const midMotes = Array.from({ length: 120 }, (_, i) => {
    const phi = i * goldenA * 1.618 + 0.3;
    const u = (i + 0.5) / 120;
    const lat = 1 - 2 * u;
    const rad = Math.sqrt(Math.max(0.05, 1 - lat * lat));
    const dist = 0.92 + (i % 7) * 0.22;
    return {
      bx: dist * rad * Math.cos(phi),
      by: dist * lat * 0.88,
      bz: dist * rad * Math.sin(phi),
      size: 1.15 + (i % 5) * 0.42,
      diamond: i % 6 === 0,
      speed: 2.1 + (i % 7) * 0.55,
      ph: i * 1.43,
      color: i % 3 === 0 ? '#ffe9be' : i % 3 === 1 ? '#cceeff' : '#fff8ec'
    };
  });

  const frontMotes = Array.from({ length: 30 }, (_, i) => ({
    x: Math.abs(Math.sin(i * 31.7 + 0.9)),
    y: Math.abs(Math.sin(i * 67.3 + 2.1)),
    vx: (i % 2 ? 1 : -1) * (0.008 + (i % 5) * 0.003),
    vy: -(0.009 + (i % 4) * 0.004),
    size: 1.1 + (i % 4) * 0.48,
    diamond: i % 4 === 0,
    speed: 1.8 + (i % 5) * 0.48,
    ph: i * 2.17,
    color: i % 3 === 0 ? '#ffe4b0' : i % 3 === 1 ? '#bfeaff' : '#ffffff'
  }));

  function drawInterleavedSparks(dt, time, pulse, snap) {
    if (midCtx) midCtx.clearRect(0, 0, W, H);
    if (frontCtx) frontCtx.clearRect(0, 0, W, H);
    if (!snap || !snap.rotation || snap.pureMode) return;

    // 仅在照片模式且展开度 > 0.06 时温柔苏醒，聚拢看雕塑时保持 100% 纯净无遮挡
    const reveal = Math.min(1, Math.max(0, (snap.expansion - 0.04) / 0.42));
    if (reveal < 0.02) return;
    const ease = reveal * reveal * (3 - 2 * reveal);
    const rot = snap.rotation;
    const scaleRatio = W / Math.max(1, snap.width);
    const unitPx = snap.unit * scaleRatio;
    const cx = W * 0.5;
    const cy = snap.center * scaleRatio;
    const spreadMult = 0.72 + 0.95 * snap.expansion;

    // 1. 中排与前排照片之间的 3D 夹层闪烁星尘与精致四角钻石星芒
    if (midCtx) {
      midCtx.save();
      midCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < midMotes.length; i++) {
        const m = midMotes[i];
        const driftX = Math.sin(time * 0.45 + m.ph) * 0.06;
        const driftY = Math.cos(time * 0.38 + m.ph * 1.2) * 0.05;
        const lx = (m.bx + driftX) * spreadMult;
        const ly = (m.by + driftY) * spreadMult;
        const lz = m.bz * spreadMult;
        const back = rot[2] * lx + rot[5] * ly + rot[8] * lz;
        if (back < -0.35) continue;
        const persp = 3.8 / Math.max(0.45, 3.8 - back);
        const f = unitPx * persp * snap.zoom;
        const sx = cx + f * (rot[0] * lx + rot[6] * lz);
        const sy = cy - f * (rot[1] * lx + rot[4] * ly + rot[7] * lz);
        if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) continue;

        const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * m.speed + m.ph), 2);
        const alpha = Math.min(0.92, ease * tw * (0.48 + 0.44 * Math.min(1, (back + 0.35) / 1.4)));
        if (alpha < 0.05) continue;
        const rad = m.size * dpr * Math.min(1.45, persp) * (1 + pulse * 0.16);

        if (m.diamond) {
          drawFourStar(midCtx, sx, sy, rad * 3.2, m.color, alpha);
        } else {
          midCtx.globalAlpha = alpha * 0.36;
          midCtx.fillStyle = m.color;
          midCtx.beginPath();
          midCtx.arc(sx, sy, rad * 2.2, 0, Math.PI * 2);
          midCtx.fill();
          midCtx.globalAlpha = alpha;
          midCtx.fillStyle = '#fffdf8';
          midCtx.beginPath();
          midCtx.arc(sx, sy, rad * 0.85, 0, Math.PI * 2);
          midCtx.fill();
        }
      }
      midCtx.restore();
    }

    // 2. 最前排主照片之前极轻飘过的近景微星尘（克制通透绝不挡脸，拉满 3D 空气感！）
    if (frontCtx) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < frontMotes.length; i++) {
        const p = frontMotes[i];
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;
        const sx = p.x * W;
        const sy = p.y * H;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(time * p.speed + p.ph), 3);
        const alpha = ease * (0.14 + 0.44 * tw);
        if (alpha < 0.04) continue;
        const rad = p.size * dpr * (0.9 + 0.25 * tw);
        if (p.diamond) {
          drawFourStar(frontCtx, sx, sy, rad * 2.8, p.color, alpha * 0.82);
        } else {
          frontCtx.globalAlpha = alpha * 0.35;
          frontCtx.fillStyle = p.color;
          frontCtx.beginPath();
          frontCtx.arc(sx, sy, rad * 2.1, 0, Math.PI * 2);
          frontCtx.fill();
          frontCtx.globalAlpha = alpha * 0.9;
          frontCtx.fillStyle = '#fffdf8';
          frontCtx.beginPath();
          frontCtx.arc(sx, sy, rad * 0.78, 0, Math.PI * 2);
          frontCtx.fill();
        }
      }
      frontCtx.restore();
    }
  }

  function spawnMeteor() {
    const fromRight = Math.random() < 0.72;
    const x = fromRight ? (0.32 + Math.random() * 0.76) * W : Math.random() * 0.68 * W;
    const y = Math.random() * 0.36 * H;
    const angle = fromRight ? (Math.PI * (0.72 + Math.random() * 0.14)) : (Math.PI * (0.14 + Math.random() * 0.14));
    const speed = (680 + Math.random() * 540) * dpr;
    const len = (110 + Math.random() * 145) * dpr;
    const warm = Math.random() < 0.62;
    meteors.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.55,
      color: warm ? '255, 228, 176' : '168, 226, 255'
    });
  }

  let lastFrame = performance.now();
  function renderLoop(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!document.hidden && ctx) {
      t += dt;
      const pulse = (window.StarlightAudio?.getPulse?.() || 0) * fx.musicReact;
      const snap = window.StarlightEngine?.getCameraSnapshot?.();
      ctx.clearRect(0, 0, W, H);

      // 0. 🌌 5.0 流动全屏极光幕布 + 动态星尘瀑布
      drawAuroraCurtain(ctx, t, pulse, snap);
      drawStarRain(ctx, dt, t, pulse, snap);

      // 1. 电影感流动星云极光薄雾
      if (fx.nebula > 0.01) {
        const minDim = Math.min(W, H);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const b of blobs) {
          const cx = (b.rx + Math.sin(t * b.spx + b.ph) * 0.085) * W;
          const cy = (b.ry + Math.cos(t * b.spy + b.ph * 1.3) * 0.075) * H;
          const rad = b.r * minDim * (1 + 0.06 * Math.sin(t * 0.4 + b.ph) + pulse * 0.09);
          const alpha = Math.min(0.32, (0.10 + pulse * 0.05) * fx.nebula);
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          grad.addColorStop(0, `rgba(${b.c[0]}, ${b.c[1]}, ${b.c[2]}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${b.c[0]}, ${b.c[1]}, ${b.c[2]}, ${(alpha * 0.35).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        }
        ctx.restore();
      }

      // 2. 夜空浪漫流星雨
      if (fx.meteors > 0.02) {
        meteorCooldown -= dt * fx.meteors;
        if (meteorCooldown <= 0 && meteors.length < 7) {
          spawnMeteor();
          meteorCooldown = 1.45 + Math.random() * 2.1;
        }
      }
      if (meteors.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.life >= m.maxLife || m.x < -300 || m.x > W + 300 || m.y > H + 300) {
            meteors.splice(i, 1);
            continue;
          }
          const prog = m.life / m.maxLife;
          const alpha = Math.sin(Math.min(1, prog) * Math.PI) * 0.88;
          const speed = Math.hypot(m.vx, m.vy) || 1;
          const tx = m.x - (m.vx / speed) * m.len;
          const ty = m.y - (m.vy / speed) * m.len;
          const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
          g.addColorStop(0, `rgba(255, 252, 242, ${alpha.toFixed(3)})`);
          g.addColorStop(0.28, `rgba(${m.color}, ${(alpha * 0.62).toFixed(3)})`);
          g.addColorStop(1, `rgba(${m.color}, 0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 2.1 * dpr;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 252, 240, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 2.3 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. 💎 实体星核与 3D 流光丝带 + 💫 旋转发光星轨 + 🌌 展开宇宙奇观 + ⚡ 双手能量光桥 + 🌟 全屏星光闪烁
      drawCoreAndRibbons(ctx, t, pulse, snap);
      drawOrbits(ctx, t, pulse);
      drawWonders(ctx, t, pulse);
      drawDualHandBridge(ctx, t, pulse, snap);
      drawFlashLayer(ctx, t, pulse);
      drawInterleavedSparks(dt, t, pulse, snap);
    }
    requestAnimationFrame(renderLoop);
  }

  // 🎇 一键连放 3 波礼花冲击波 + 炫彩流星
  let salvoTimers = [];
  function triggerSalvo() {
    salvoTimers.forEach(clearTimeout);
    salvoTimers = [];
    window.StarlightEngine?.showToast('🎇 浪漫礼花三连放 · 点亮整片星海！');
    [0, 620, 1280].forEach(delay => {
      salvoTimers.push(setTimeout(() => {
        window.StarlightEngine?.triggerBurst?.();
        spawnMeteor();
        spawnMeteor();
      }, delay));
    });
  }

  // 🎬 自动漫游展演模式（定时丝滑切造型 + 偶尔放礼花）
  let showTimer = null;
  function setShowMode(on) {
    fx.showMode = Boolean(on);
    clearInterval(showTimer);
    showTimer = null;
    const chk = byId('tuneShowMode');
    if (chk) chk.checked = fx.showMode;
    const btn = byId('showModeBtn');
    if (btn) {
      btn.classList.toggle('is-active', fx.showMode);
      btn.textContent = fx.showMode ? '⏸️ 停止自动展演' : '🎬 开启自动漫游展演';
    }
    if (fx.showMode) {
      window.StarlightEngine?.setAutoOrbit?.(true);
      window.StarlightEngine?.showToast(`🎬 自动漫游展演已开启（每 ${fx.showInterval} 秒切换浪漫造型）`);
      let tick = 0;
      showTimer = setInterval(() => {
        if (document.hidden || window.StarlightEngine?.isPhotoFocused?.()) return;
        tick++;
        window.StarlightEngine?.nextShape?.();
        if (tick % 2 === 0) {
          setTimeout(() => {
            window.StarlightEngine?.triggerBurst?.();
            spawnMeteor();
          }, 900);
        }
      }, fx.showInterval * 1000);
    }
  }

  // 📸 一键高清留念海报存图（合成深空 + 星云流星 + WebGL 3D 星海 + 定制标题 + 版权落款）
  function capturePoster() {
    const glCanvas = byId('starCanvas');
    if (!glCanvas) return;
    try {
      const out = document.createElement('canvas');
      const cw = glCanvas.width || window.innerWidth;
      const ch = glCanvas.height || window.innerHeight;
      out.width = cw;
      out.height = ch;
      const c = out.getContext('2d');

      // 1. 深空径向底色
      const rootStyle = getComputedStyle(document.documentElement);
      const deep = rootStyle.getPropertyValue('--bg-deep').trim() || '#06070d';
      const glow = rootStyle.getPropertyValue('--bg-glow').trim() || '#15121d';
      const bgGrad = c.createRadialGradient(cw * 0.5, ch * 0.42, 0, cw * 0.5, ch * 0.42, Math.max(cw, ch) * 0.75);
      bgGrad.addColorStop(0, glow);
      bgGrad.addColorStop(1, deep);
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, cw, ch);

      // 2. 动态星云与流星层
      if (bgCanvas) c.drawImage(bgCanvas, 0, 0, cw, ch);

      // 辅助：把指定 DOM 照片层的黑曜石卡片按真实屏幕坐标、尺寸与透明度精准画进高清海报！
      const snap = window.StarlightEngine?.getCameraSnapshot?.();
      const scaleX = cw / Math.max(1, window.innerWidth);
      const scaleY = ch / Math.max(1, window.innerHeight);
      const drawPhotoLayerToPoster = layerId => {
        if (snap?.pureMode) return;
        const container = byId(layerId);
        if (!container || container.hidden) return;
        const list = Array.from(container.children).sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0));
        for (const card of list) {
          const img = card.querySelector('img');
          if (!img || !img.complete || !img.naturalWidth) continue;
          const rect = card.getBoundingClientRect();
          if (rect.width < 4 || rect.height < 4) continue;
          const op = parseFloat(getComputedStyle(card).opacity) || 1;
          if (op < 0.05) continue;
          const rx = rect.left * scaleX, ry = rect.top * scaleY;
          const rw = rect.width * scaleX, rh = rect.height * scaleY;
          const pad = 4 * scaleX, radius = 12 * scaleX;
          try {
            c.save();
            c.globalAlpha = op;
            c.beginPath();
            c.roundRect(rx, ry, rw, rh, radius);
            c.fillStyle = 'rgba(10, 12, 22, 0.88)';
            c.fill();
            c.strokeStyle = card.classList.contains('is-front') ? 'rgba(255, 224, 172, 0.82)' : 'rgba(255, 214, 152, 0.30)';
            c.lineWidth = Math.max(1, 1 * scaleX);
            c.stroke();
            c.beginPath();
            c.roundRect(rx + pad, ry + pad, Math.max(1, rw - pad * 2), Math.max(1, rh - pad * 2), Math.max(2, radius - 3 * scaleX));
            c.clip();
            // 居中 cover 裁剪绘制原图
            const iw = img.naturalWidth, ih = img.naturalHeight;
            const boxW = rw - pad * 2, boxH = rh - pad * 2;
            const ratio = Math.max(boxW / iw, boxH / ih);
            const dw = iw * ratio, dh = ih * ratio;
            c.drawImage(img, rx + pad + (boxW - dw) * 0.5, ry + pad + (boxH - dh) * 0.5, dw, dh);
            if (card.classList.contains('is-front')) {
              const cap = card.querySelector('span')?.textContent?.trim();
              if (cap) {
                const capH = 26 * scaleY;
                const cg = c.createLinearGradient(0, ry + rh - pad - capH, 0, ry + rh - pad);
                cg.addColorStop(0, 'rgba(6,7,14,0)');
                cg.addColorStop(1, 'rgba(6,7,14,0.88)');
                c.fillStyle = cg;
                c.fillRect(rx + pad, ry + rh - pad - capH, boxW, capH);
                c.fillStyle = '#fff3dd';
                c.textAlign = 'center';
                c.font = `600 ${Math.max(10, Math.round(11 * scaleX))}px "PingFang SC", "Microsoft YaHei", sans-serif`;
                c.fillText(cap.slice(0, 18), rx + rw * 0.5, ry + rh - pad - 7 * scaleY);
              }
            }
            c.restore();
          } catch { /* 跨域图片安全跳过 */ }
        }
      };

      // 3. 按真实 6 层 3D 夹心顺序合成：后排照片 -> WebGL 主星海 -> 中排照片 -> 夹层星光 -> 前排主照片 -> 近景柔光星点！
      drawPhotoLayerToPoster('photoLayerBack');
      c.drawImage(glCanvas, 0, 0, cw, ch);
      drawPhotoLayerToPoster('photoLayerMid');
      if (midCanvas) c.drawImage(midCanvas, 0, 0, cw, ch);
      drawPhotoLayerToPoster('photoLayer');
      if (frontCanvas) c.drawImage(frontCanvas, 0, 0, cw, ch);

      // 4. 若页面有定制浪漫标题寄语，优雅印在上方
      const bTitle = byId('bannerTitle')?.textContent?.trim();
      const bSub = byId('bannerSubtitle')?.textContent?.trim();
      const scale = Math.min(cw, ch) / 900;
      c.textAlign = 'center';
      if (bTitle) {
        c.fillStyle = '#fff3dd';
        c.shadowColor = 'rgba(242, 162, 86, 0.55)';
        c.shadowBlur = 22 * scale;
        c.font = `700 ${Math.round(38 * scale)}px "Noto Serif SC", "Songti SC", serif`;
        c.fillText(bTitle, cw * 0.5, Math.round(92 * scale));
        if (bSub) {
          c.shadowBlur = 12 * scale;
          c.fillStyle = 'rgba(255, 236, 208, 0.86)';
          c.font = `500 ${Math.round(18 * scale)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
          c.fillText(bSub.slice(0, 42), cw * 0.5, Math.round(130 * scale));
        }
      }

      // 4.5 若有正在流淌的星海诗意字幕，优雅印在画面下方
      const poetryLine = window.StarlightPoetry?.getCurrentLine?.();
      if (poetryLine) {
        c.shadowBlur = 16 * scale;
        c.shadowColor = 'rgba(248, 180, 104, 0.55)';
        c.fillStyle = '#fff3de';
        c.font = `600 ${Math.round(24 * scale)}px "Noto Serif SC", "Songti SC", serif`;
        c.fillText(poetryLine.slice(0, 34), cw * 0.5, ch - Math.round(74 * scale));
      }

      // 5. 精致底部鎏金落款
      c.shadowBlur = 8 * scale;
      c.shadowColor = 'rgba(0,0,0,0.65)';
      c.fillStyle = 'rgba(255, 232, 198, 0.72)';
      c.font = `500 ${Math.round(15 * scale)}px "JetBrains Mono", Consolas, monospace`;
      const mark = byId('copyrightMark')?.textContent?.trim() || '© 宇诺 · Starlight Air Gesture 5.0';
      c.fillText(mark, cw * 0.5, ch - Math.round(28 * scale));

      const dataUrl = out.toDataURL('image/png');
      const modal = byId('shotModal');
      const preview = byId('shotPreviewImg');
      const dl = byId('shotDownloadLink');
      if (modal && preview && dl) {
        preview.src = dataUrl;
        dl.href = dataUrl;
        dl.download = `starlight-${Date.now()}.png`;
        modal.hidden = false;
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `starlight-${Date.now()}.png`;
        a.click();
      }
      window.StarlightEngine?.showToast('📸 高清星海留念海报已生成！');
    } catch {
      window.StarlightEngine?.showToast('截屏暂不可用，可使用系统截屏保存 ✨');
    }
  }

  function pushEngineFx() {
    window.StarlightEngine?.setParams?.({
      trail: fx.trail,
      sparkle: fx.sparkle,
      bokeh: fx.bokeh,
      musicReact: fx.musicReact
    });
  }

  // 分栏调参舱 Tab 切换（✨ 光效 / 🎨 色彩 / ✋ 手势 / 🎬 展演）
  function initTabs() {
    const tabs = [...document.querySelectorAll('[data-tune-tab]')];
    const panes = [...document.querySelectorAll('[data-tune-pane]')];
    if (!tabs.length) return;
    const activate = name => {
      tabs.forEach(btn => {
        const on = btn.dataset.tuneTab === name;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      panes.forEach(p => { p.hidden = p.dataset.tunePane !== name; });
    };
    tabs.forEach(btn => btn.addEventListener('click', () => activate(btn.dataset.tuneTab)));
    activate(tabs[0].dataset.tuneTab);
  }

  function bindRange(id, valId, key, fmt, syncEngine = false) {
    const el = byId(id), out = byId(valId);
    if (!el) return;
    const apply = () => {
      const v = Number(el.value);
      fx[key] = v;
      if (out) out.textContent = fmt(v);
      if (syncEngine) pushEngineFx();
    };
    el.addEventListener('input', apply);
    apply();
  }

  function resetEffects() {
    fx.nebula = 0.16; fx.aurora = 0.18; fx.starrain = 0.22; fx.core = 0.12;
    fx.meteors = 0.55; fx.wonders = 1.0; fx.orbits = 0.0; fx.trail = 0.0;
    fx.sparkle = 1.0; fx.bokeh = 0.38; fx.musicReact = 0.85;
    fx.showInterval = 10;
    const pairs = [
      ['tuneNebula', 'valNebula', 0.16, v => Math.round(v * 100) + '%'],
      ['tuneAurora', 'valAurora', 0.18, v => Math.round(v * 100) + '%'],
      ['tuneStarRain', 'valStarRain', 0.22, v => Math.round(v * 100) + '%'],
      ['tuneCore', 'valCore', 0.12, v => Math.round(v * 100) + '%'],
      ['tuneMeteors', 'valMeteors', 0.55, v => Math.round(v * 100) + '%'],
      ['tuneWonders', 'valWonders', 1.0, v => Math.round(v * 100) + '%'],
      ['tuneOrbits', 'valOrbits', 0.0, v => Math.round(v * 100) + '%'],
      ['tuneTrail', 'valTrail', 0.0, v => Math.round(v * 100) + '%'],
      ['tuneSparkle', 'valSparkle', 1.0, v => Math.round(v * 100) + '%'],
      ['tuneBokeh', 'valBokeh', 0.38, v => Math.round(v * 100) + '%'],
      ['tuneMusicReact', 'valMusicReact', 0.85, v => Math.round(v * 100) + '%'],
      ['tuneShowInterval', 'valShowInterval', 10, v => v + 's']
    ];
    for (const [id, vid, val, fmt] of pairs) {
      const el = byId(id), out = byId(vid);
      if (el) el.value = String(val);
      if (out) out.textContent = fmt(val);
    }
    setShowMode(false);
    pushEngineFx();
    window.StarlightGesture?.reset?.();
    const gs = byId('tuneGestureSens'), gsv = byId('valGestureSens');
    if (gs) gs.value = '1.0';
    if (gsv) gsv.textContent = '1.00x';
    const gt = byId('tuneGestureThresh'), gtv = byId('valGestureThresh');
    if (gt) gt.value = '0.45';
    if (gtv) gtv.textContent = '0.45';
    const gm = byId('tuneGestureMirror');
    if (gm) gm.checked = true;
  }

  function init() {
    initTabs();
    bindRange('tuneNebula', 'valNebula', 'nebula', v => Math.round(v * 100) + '%');
    bindRange('tuneAurora', 'valAurora', 'aurora', v => Math.round(v * 100) + '%');
    bindRange('tuneStarRain', 'valStarRain', 'starrain', v => Math.round(v * 100) + '%');
    bindRange('tuneCore', 'valCore', 'core', v => Math.round(v * 100) + '%');
    bindRange('tuneMeteors', 'valMeteors', 'meteors', v => Math.round(v * 100) + '%');
    bindRange('tuneWonders', 'valWonders', 'wonders', v => Math.round(v * 100) + '%');
    bindRange('tuneOrbits', 'valOrbits', 'orbits', v => Math.round(v * 100) + '%');
    bindRange('tuneTrail', 'valTrail', 'trail', v => Math.round(v * 100) + '%', true);
    bindRange('tuneSparkle', 'valSparkle', 'sparkle', v => Math.round(v * 100) + '%', true);
    bindRange('tuneBokeh', 'valBokeh', 'bokeh', v => Math.round(v * 100) + '%', true);
    bindRange('tuneMusicReact', 'valMusicReact', 'musicReact', v => Math.round(v * 100) + '%', true);
    const si = byId('tuneShowInterval'), siv = byId('valShowInterval');
    if (si) {
      si.addEventListener('input', () => {
        fx.showInterval = Number(si.value);
        if (siv) siv.textContent = fx.showInterval + 's';
        if (fx.showMode) setShowMode(true);
      });
    }
    byId('tuneShowMode')?.addEventListener('change', e => setShowMode(e.target.checked));
    byId('showModeBtn')?.addEventListener('click', () => setShowMode(!fx.showMode));
    byId('salvoBtn')?.addEventListener('click', triggerSalvo);
    byId('resetViewBtn')?.addEventListener('click', () => {
      window.StarlightEngine?.resetView?.();
      window.StarlightEngine?.showToast('🔄 已重置 3D 视角与缩放');
    });
    byId('captureShotBtn')?.addEventListener('click', capturePoster);
    byId('topShotBtn')?.addEventListener('click', capturePoster);
    byId('tuneResetBtn')?.addEventListener('click', resetEffects);
    document.querySelectorAll('[data-shot-close]').forEach(b => b.addEventListener('click', () => {
      const m = byId('shotModal');
      if (m) m.hidden = true;
    }));

    resize();
    window.addEventListener('resize', resize);
    pushEngineFx();
    requestAnimationFrame(renderLoop);
  }

  window.StarlightFX = {
    getState: () => ({ ...fx }),
    triggerSalvo,
    setShowMode,
    capturePoster,
    resetEffects
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
