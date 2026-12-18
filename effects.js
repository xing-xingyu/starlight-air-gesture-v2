(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const bgCanvas = byId('nebulaCanvas');
  const ctx = bgCanvas ? bgCanvas.getContext('2d') : null;

  const fx = {
    nebula: 0.72,      // 动态星云极光薄雾浓度 0 ~ 1.5
    meteors: 0.65,     // 浪漫流星雨频率 0 ~ 1.5
    wonders: 1.0,      // 展开宇宙奇观（圆润星空许愿瓶/迷你立体小星球/琉璃光球）0 ~ 1.8
    orbits: 1.0,       // 💫 3D 立体旋转发光星轨浓度 0 ~ 1.8
    trail: 0.35,       // 粒子拖尾光带强度 0 ~ 1.0
    sparkle: 1.0,      // 钻石星芒强度 0 ~ 2.0
    bokeh: 1.0,        // 镜头景深散景 0 ~ 2.0
    musicReact: 0.85,  // 音乐律动联动 0 ~ 1.5
    showMode: false,   // 自动漫游展演开关
    showInterval: 10   // 自动换造型间隔（秒）
  };

  let W = 1, H = 1, dpr = 1, t = 0;
  const blobs = [
    { rx: 0.24, ry: 0.32, r: 0.42, spx: 0.11, spy: 0.08, ph: 0.4, c: [110, 82, 215] },
    { rx: 0.76, ry: 0.64, r: 0.45, spx: 0.09, spy: 0.12, ph: 2.1, c: [228, 132, 76] },
    { rx: 0.52, ry: 0.22, r: 0.36, spx: 0.13, spy: 0.07, ph: 4.0, c: [64, 178, 224] },
    { rx: 0.36, ry: 0.78, r: 0.38, spx: 0.07, spy: 0.11, ph: 5.2, c: [216, 98, 152] }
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
    // 纯粒子殿堂模式下即使未展开也轻柔浮现一圈外围奇观；张掌展开时全部 20 个圆润星球与星空许愿瓶满天盛放！
    const baseReveal = snap.pureMode ? 0.38 : 0;
    const expandReveal = Math.min(1, Math.max(0, (snap.expansion - 0.04) / 0.52));
    const reveal = Math.max(baseReveal, expandReveal);
    if (reveal < 0.02) return;
    const ease = reveal * reveal * (3 - 2 * reveal);
    const rot = snap.rotation;
    const scaleRatio = W / Math.max(1, snap.width);
    const unitPx = snap.unit * scaleRatio;
    const cx = W * 0.5;
    const cy = snap.center * scaleRatio;
    const spreadMult = (snap.pureMode && snap.expansion < 0.15) ? 1.18 : (0.55 + 0.92 * snap.expansion);
    const projected = [];

    for (let i = 0; i < wonders.length; i++) {
      // 纯粒子未展开时只展示前 10 个错落点缀，张掌展开瞬间 20 个全部涌出！
      if (snap.pureMode && snap.expansion < 0.08 && i % 2 === 1) continue;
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

    const sizeBase = Math.min(W, H) / 860 * (0.65 + 0.35 * ease) * (0.72 + 0.28 * fx.wonders) * (1 + pulse * 0.08);
    for (const item of projected) {
      const depthAlpha = Math.max(0.22, Math.min(1, 0.55 + item.back * 0.28));
      const alpha = Math.min(0.96, ease * depthAlpha * Math.min(1.25, fx.wonders));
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

  function resize() {
    if (!bgCanvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = bgCanvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
    H = bgCanvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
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
      ctx.clearRect(0, 0, W, H);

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

      // 3. 💫 3D 旋转发光星轨 + 🌌 展开宇宙奇观（星球/星瓶） + 🌟 全屏星光闪烁光幕
      drawOrbits(ctx, t, pulse);
      drawWonders(ctx, t, pulse);
      drawFlashLayer(ctx, t, pulse);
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

      // 3. WebGL 3D 钻闪粒子画布
      c.drawImage(glCanvas, 0, 0, cw, ch);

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

      // 5. 精致底部鎏金落款
      c.shadowBlur = 8 * scale;
      c.shadowColor = 'rgba(0,0,0,0.65)';
      c.fillStyle = 'rgba(255, 232, 198, 0.72)';
      c.font = `500 ${Math.round(15 * scale)}px "JetBrains Mono", Consolas, monospace`;
      const mark = byId('copyrightMark')?.textContent?.trim() || '© 宇诺 · Starlight Air Gesture 3.0';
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
    fx.nebula = 0.72; fx.meteors = 0.65; fx.wonders = 1.0; fx.orbits = 1.0; fx.trail = 0.35;
    fx.sparkle = 1.0; fx.bokeh = 1.0; fx.musicReact = 0.85;
    fx.showInterval = 10;
    const pairs = [
      ['tuneNebula', 'valNebula', 0.72, v => Math.round(v * 100) + '%'],
      ['tuneMeteors', 'valMeteors', 0.65, v => Math.round(v * 100) + '%'],
      ['tuneWonders', 'valWonders', 1.0, v => Math.round(v * 100) + '%'],
      ['tuneOrbits', 'valOrbits', 1.0, v => Math.round(v * 100) + '%'],
      ['tuneTrail', 'valTrail', 0.35, v => Math.round(v * 100) + '%'],
      ['tuneSparkle', 'valSparkle', 1.0, v => Math.round(v * 100) + '%'],
      ['tuneBokeh', 'valBokeh', 1.0, v => Math.round(v * 100) + '%'],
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
