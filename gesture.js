(() => {
  'use strict';
  const messages = {
    idle: '👋 请将手掌移入镜头前（支持单手 / 双手互动）',
    move: '👋 移动旋转 · 前后推拉缩放',
    open: '🖐️ 张掌 · 繁华星海盛放',
    fist: '✊ 握拳 · 聚拢星光雕塑',
    victory: '✌️ 比耶 · 切换星海造型',
    victoryLocked: '✌️ 已切换造型 · 换个姿势可再切',
    pinch: '👌 捏合 · 隔空抓取照片特写',
    pinchLocked: '👌 已抓取特写 · 换个姿势可再抓',
    dual: '⚡ 双手星穹 · 拉开撑爆星海 / 合拢聚星'
  };

  const holds = { open: 95, fist: 100, pinch: 110, victory: 115, move: 140, dual: 165 };
  const REARM_HOLD_MS = 350;
  const DUAL_SPREAD_HOLD_MS = 140;
  const EXPLODE_COOLDOWN_MS = 280;
  const palmIndices = [0, 5, 9, 13, 17];
  const test = Object.freeze({ classify, createSession, processFrame, dedupeHands });
  if (typeof window === 'undefined') {
    if (typeof module !== 'undefined') module.exports = test;
    return;
  }

  const engine = window.StarlightEngine;
  const byId = id => document.getElementById(id);
  const button = byId('cameraBtn');
  const label = byId('cameraBtnLabel');
  const pip = byId('camPip');
  const video = byId('camVideo');
  const overlay = byId('camOverlay');
  const pen = overlay ? overlay.getContext('2d') : null;
  const badge = byId('gestureBadge');

  // 国内实测提速 10 倍的优选线路顺序：淘宝 npmmirror -> gcore -> jsdelivr -> unpkg
  const sources = [
    { name: '国内极速镜像', base: 'https://registry.npmmirror.com/@mediapipe/hands/0.4.1675469240/files/' },
    { name: '高速备用节点', base: 'https://gcore.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/' },
    { name: '标准全球节点', base: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/' },
    { name: '兜底线路', base: 'https://unpkg.com/@mediapipe/hands@0.4.1675469240/' }
  ];

  const paths = [
    [0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12],
    [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [17, 0]
  ];

  // 可调手势参数（支持分栏调参舱实时调节）
  const cfg = {
    sensitivity: 1.0,    // 跟手灵敏度 0.4 ~ 1.8
    threshold: 0.45,     // 检测置信度阈值 0.25 ~ 0.70（越低暗光越易检出）
    mirror: true,        // 镜像画面与左右手势
    refPalm: 0.19,       // 校准参考手掌大小（用于前后推拉缩放）
    frameBudget: 32      // 推理间隔 ms（~30fps 流畅极速）
  };

  // 离屏 320x240 快照画布：单帧像素缩至 1/4，推理速度翻倍且兼容微信/QQ 内置浏览器
  const feedCanvas = document.createElement('canvas');
  feedCanvas.width = 320;
  feedCanvas.height = 240;
  const feedCtx = feedCanvas.getContext('2d', { willReadFrequently: false });

  let session = null;
  let lastPalmSize = 0.19;

  function applyMirrorUI() {
    if (video) video.style.transform = cfg.mirror ? 'scaleX(-1)' : 'none';
    if (overlay) overlay.style.transform = cfg.mirror ? 'scaleX(-1)' : 'none';
  }

  function draw(handsList) {
    if (!pen || !overlay) return;
    const width = 320, height = 240;
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width;
      overlay.height = height;
    }
    pen.clearRect(0, 0, width, height);
    if (!handsList || !handsList.length) return;

    const styles = [
      { stroke: 'rgba(255, 214, 142, 0.88)', fill: '#fff2ce', glow: '#ffa63b' },
      { stroke: 'rgba(126, 232, 255, 0.90)', fill: '#e6fcff', glow: '#4fd2ff' }
    ];

    // 双手同框时在小窗里同步画出等离子能量连线
    if (handsList.length >= 2) {
      const p1 = handsList[0][9], p2 = handsList[1][9];
      const grad = pen.createLinearGradient(p1.x * width, p1.y * height, p2.x * width, p2.y * height);
      grad.addColorStop(0, 'rgba(255, 212, 138, 0.92)');
      grad.addColorStop(0.5, 'rgba(210, 165, 255, 0.95)');
      grad.addColorStop(1, 'rgba(116, 234, 255, 0.92)');
      pen.save();
      pen.strokeStyle = grad;
      pen.lineWidth = 2.4;
      pen.shadowColor = '#a8e4ff';
      pen.shadowBlur = 10;
      pen.beginPath();
      pen.moveTo(p1.x * width, p1.y * height);
      pen.lineTo(p2.x * width, p2.y * height);
      pen.stroke();
      pen.restore();
    }

    handsList.forEach((points, hIdx) => {
      const st = styles[hIdx % styles.length];
      pen.lineWidth = 1.4;
      pen.lineJoin = 'round';
      pen.strokeStyle = st.stroke;
      pen.beginPath();
      for (const path of paths) {
        path.forEach((index, step) => {
          const point = points[index];
          if (!step) pen.moveTo(point.x * width, point.y * height);
          else pen.lineTo(point.x * width, point.y * height);
        });
      }
      pen.stroke();
      pen.fillStyle = st.fill;
      pen.shadowColor = st.glow;
      pen.shadowBlur = 7;
      for (let tip = 0; tip < points.length; tip++) {
        pen.beginPath();
        pen.arc(points[tip].x * width, points[tip].y * height, tip && tip % 4 === 0 ? 3.2 : 1.7, 0, Math.PI * 2);
        pen.fill();
      }
      pen.shadowBlur = 0;
    });
  }

  function pointDistance(a, b) {
    return Math.hypot(a.x - b.x, (a.y - b.y) * (240 / 320), ((a.z ?? 0) - (b.z ?? 0)) * 0.65);
  }

  function palmSize(points) {
    return Math.max(0.001, (pointDistance(points[0], points[9]) + pointDistance(points[5], points[17])) / 2);
  }

  function palmCenter(points, axis) {
    return palmIndices.reduce((sum, i) => sum + points[i][axis], 0) / palmIndices.length;
  }

  function dedupeHands(allHands) {
    if (!allHands?.[1]) return allHands || [];
    const [a, b] = allHands;
    const centerDist = Math.hypot(palmCenter(a, 'x') - palmCenter(b, 'x'), palmCenter(a, 'y') - palmCenter(b, 'y'));
    const palmSum = palmSize(a) + palmSize(b);
    const meanDist = palmIndices.reduce((sum, i) =>
      sum + Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y), 0) / palmIndices.length;
    return centerDist < Math.max(0.115, palmSum * 0.52) || meanDist < Math.max(0.10, palmSum * 0.45)
      ? [a] : allHands;
  }

  function classify(points, activeMode) {
    const distance = (a, b) => pointDistance(points[a], points[b]);
    const palm = palmSize(points);
    const victory = activeMode === 'victory', pinch = activeMode === 'pinch';
    const open = activeMode === 'open', fist = activeMode === 'fist';
    // 维持已伸直的手指用较宽阈值，已弯曲的手指需明显伸直才退出。
    const extended = (tip, reach, ratio) =>
      distance(tip, 0) > distance(tip - 2, 0) + reach * palm &&
      distance(tip, tip - 3) > ratio * distance(tip - 2, tip - 3);
    const fingers = [8, 12, 16, 20].map(tip => {
      if (open || (victory && tip <= 12)) return extended(tip, 0.10, 1.22);
      if (fist || victory) return extended(tip, 0.20, 1.42);
      return extended(tip, 0.15, 1.32);
    });
    const [index, middle, ring, pinky] = fingers;
    const thumb = distance(4, 17) > distance(3, 17) + palm * (open ? 0.04 : 0.08) &&
      distance(4, 5) > palm * (open ? 0.38 : 0.45);
    const gap = distance(4, 8) / palm;
    const isVictory = index && middle && !ring && !pinky && gap > (victory ? 0.30 : 0.38);
    const isPinch = gap < (pinch ? 0.48 : 0.34) &&
      (middle || ring || pinky || distance(8, 0) > palm * 1.1);
    // 两种手势的阈值重叠时优先保持当前手势。
    let mode = 'move';
    if (isVictory && !(pinch && isPinch)) mode = 'victory';
    else if (isPinch) mode = 'pinch';
    else if (index && middle && ring && pinky && thumb) mode = 'open';
    else if (!index && !middle && !ring && !pinky) mode = 'fist';
    return { mode, palm };
  }

  function createSession() {
    return {
      mode: 'idle', pending: null, since: 0, seen: -Infinity, palmInit: false,
      dualTarget: null, dualSince: 0, lastExploded: null, lastExplodeAt: -Infinity,
      latched: { victory: false, pinch: false },
      nonPoseSince: { victory: null, pinch: null }
    };
  }

  // hands 为 MediaPipe 的 multiHandLandmarks。只修改传入的会话，动作交由浏览器执行。
  function processFrame(current, hands, now, options) {
    return advanceFrame(current, dedupeHands(hands), now, options);
  }

  function advanceFrame(current, hands, now, { sensitivity = 1, photoFocused = false } = {}) {
    const mode = !hands?.[0] ? 'idle' : hands[1] ? 'dual' : classify(hands[0], current.mode).mode;
    if (mode !== current.pending) {
      current.pending = mode;
      current.since = now;
      current.dualTarget = null;
    }
    const held = now - current.since;
    // 只要连续处于非该手势（支持过渡动作如 move -> open / idle 顺滑衔接）满 350ms 才解锁；
    // 中途只要回到该手势就清零计时，防止多次短暂抖动累加误解锁。
    for (const key of ['victory', 'pinch']) {
      if (mode === key) {
        current.nonPoseSince[key] = null;
      } else {
        if (current.nonPoseSince[key] === null) current.nonPoseSince[key] = now;
        if (now - current.nonPoseSince[key] >= REARM_HOLD_MS) current.latched[key] = false;
      }
    }

    const previous = current.mode;
    if (mode !== 'idle') current.seen = now;
    if (mode === 'idle') {
      if (now - current.seen >= 160) current.mode = 'idle';
    } else {
      const holdLimit = mode === 'dual' ? holds.dual : holds[mode] / Math.max(0.55, Math.min(1.5, sensitivity));
      // 延后反向切换，持续保持的姿势在冷却结束后仍可触发。张掌关闭特写不受影响。
      const reversing = (mode === 'open' && !photoFocused && current.lastExploded === false) ||
        (mode === 'fist' && current.lastExploded === true);
      if (held >= holdLimit && (!reversing || now - current.lastExplodeAt >= EXPLODE_COOLDOWN_MS)) current.mode = mode;
      else if (previous === 'idle' || previous === 'dual') current.mode = 'move';
    }

    const active = current.mode;
    let action = null;
    if (active !== previous && !current.latched[active]) {
      if (active === 'open' || active === 'fist') action = active;
      else if (active === 'victory' || (active === 'pinch' && !photoFocused)) {
        current.latched[active] = true;
        action = active;
      }
    }
    const message = messages[current.latched[active] ? active + 'Locked' : active];
    return { mode: active, action, message };
  }

  function setGestureExplosion(current, enabled, now) {
    if (!engine || (engine.isExploded?.() ?? current.lastExploded) === enabled) return;
    engine.setExploded(enabled);
    current.lastExploded = enabled;
    current.lastExplodeAt = now;
  }

  function handSpread(dx, dy) {
    const dist = Math.hypot(dx, dy * 0.82);
    return Math.max(0, Math.min(1.45, (dist - 0.14) / 0.44));
  }

  function updateDualExplosion(current, a, b, now) {
    // 用原始间距计时，避免平滑坐标掩盖中途越界。
    const spread = handSpread(palmCenter(a, 'x') - palmCenter(b, 'x'), palmCenter(a, 'y') - palmCenter(b, 'y'));
    const target = spread > 0.72 ? true : spread < 0.22 ? false : null;
    if (target !== current.dualTarget) {
      current.dualTarget = target;
      current.dualSince = now;
    }
    if (target !== null && now - current.dualSince >= DUAL_SPREAD_HOLD_MS) {
      setGestureExplosion(current, target, now);
    }
  }

  function results(current, data) {
    const now = performance.now();
    const allHands = dedupeHands(data.multiHandLandmarks);
    const landmarks = allHands[0];
    const lastSeen = current.seen;
    // 用原始帧计时，避免坐标平滑把短暂偏离拖长到解锁阈值。旋转和缩放仍用平滑坐标。
    const photoFocused = engine?.isPhotoFocused();
    const { mode, action, message } = advanceFrame(current, allHands, now, {
      sensitivity: cfg.sensitivity, photoFocused
    });
    if (badge && badge.textContent !== message) badge.textContent = message;
    if (!landmarks) {
      if (mode !== 'idle') return;
      current.points = null;
      current.points2 = null;
      current.anchor = null;
      draw(null);
      engine?.setGestureState({ active: false, dualHand: { active: false } });
      return;
    }
    const smoothTau = 52 / Math.max(0.4, cfg.sensitivity);
    const alpha = 1 - Math.exp(-Math.max(10, now - lastSeen) / smoothTau);
    const smoothHand = (raw, priorList) => raw.map((point, index) => {
      const prior = priorList?.[index] || point;
      return {
        x: prior.x + alpha * (point.x - prior.x),
        y: prior.y + alpha * (point.y - prior.y),
        z: (prior.z || 0) + alpha * ((point.z || 0) - (prior.z || 0))
      };
    });
    const points = smoothHand(landmarks, current.points);
    current.points = points;
    const points2 = mode === 'dual' && allHands[1] ? smoothHand(allHands[1], current.points2) : null;
    current.points2 = points2;
    draw(points2 ? [points, points2] : [points]);

    // ⚡ 双手互动模式（致敬并超越 NEBULA-HAND：双掌能量光桥 + 拉开无缝撑爆星海！）
    if (points2) {
      const hx1 = palmCenter(points, 'x'), hy1 = palmCenter(points, 'y');
      const hx2 = palmCenter(points2, 'x'), hy2 = palmCenter(points2, 'y');
      const sx1 = cfg.mirror ? 1 - hx1 : hx1;
      const sx2 = cfg.mirror ? 1 - hx2 : hx2;
      const spread = handSpread(sx2 - sx1, hy2 - hy1);
      const midX = (hx1 + hx2) * 0.5, midY = (hy1 + hy2) * 0.5;
      if (!current.anchor) current.anchor = { horizontal: midX, vertical: midY };
      const dir = cfg.mirror ? 1 : -1;
      updateDualExplosion(current, allHands[0], allHands[1], now);
      engine?.setGestureState({
        active: true,
        rotX: (midY - current.anchor.vertical) * 2.8 * cfg.sensitivity,
        rotY: dir * (current.anchor.horizontal - midX) * Math.PI * 2.6 * cfg.sensitivity,
        zoom: 0.78 + spread * 0.78,
        spread,
        dualHand: { active: true, x1: sx1, y1: hy1, x2: sx2, y2: hy2, spread }
      });
      return;
    }

    // 双手同时入镜时，等确认后用双掌中点建立旋转基准，避免视角从第一只手跳到中点。
    if (allHands[1] && !current.anchor) {
      engine?.setGestureState({ active: false, dualHand: { active: false } });
      return;
    }
    const palm = palmSize(points);
    lastPalmSize = palm;
    if (!current.palmInit) {
      cfg.refPalm = Math.max(0.08, Math.min(0.42, palm));
      current.palmInit = true;
    }

    if (action === 'open') {
      if (photoFocused) engine.releasePhoto();
      else setGestureExplosion(current, true, now);
    } else if (action === 'fist') {
      engine?.releasePhoto();
      setGestureExplosion(current, false, now);
    } else if (action === 'pinch') engine?.grabFrontPhoto();
    else if (action === 'victory') engine?.nextShape();

    const horizontal = palmCenter(points, 'x'), vertical = palmCenter(points, 'y');
    if (!current.anchor) current.anchor = { horizontal, vertical };
    const dir = cfg.mirror ? 1 : -1;
    const depthRatio = Math.max(0.55, Math.min(2.1, palm / Math.max(0.06, cfg.refPalm)));
    const zoom = 1 + (depthRatio - 1) * 0.72 * cfg.sensitivity;

    engine?.setGestureState({
      active: true,
      rotX: (vertical - current.anchor.vertical) * 3.4 * cfg.sensitivity,
      rotY: dir * (current.anchor.horizontal - horizontal) * Math.PI * 3.0 * cfg.sensitivity,
      zoom: Math.max(0.55, Math.min(2.15, zoom)),
      dualHand: { active: false }
    });
  }

  async function timed(task, milliseconds) {
    let timer;
    try {
      return await Promise.race([task, new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('加载超时')), milliseconds);
      })]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadScript(base) {
    if (window.Hands) return window.Hands;
    const script = document.createElement('script');
    script.src = base + 'hands.js';
    script.crossOrigin = 'anonymous';
    try {
      await timed(new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      }), 8000);
      if (!window.Hands) throw Error('未找到手势组件');
      return window.Hands;
    } finally {
      script.remove();
    }
  }

  function dispose(current) {
    const model = current.model;
    current.model = null;
    if (model) Promise.resolve().then(() => model.close()).catch(() => {});
  }

  function stop(current, message) {
    if (!current || session !== current) return;
    session = null;
    cancelAnimationFrame(current.frame);
    current.stream?.getTracks().forEach(track => track.stop());
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    if (pip) pip.hidden = true;
    if (pen && overlay) pen.clearRect(0, 0, overlay.width, overlay.height);
    dispose(current);
    button?.classList.remove('is-live');
    button?.setAttribute('aria-pressed', 'false');
    if (label) label.textContent = button?.dataset.defaultLabel || '开启隔空手势';
    engine?.setGestureState({ active: false });
    if (message) engine?.showToast(message);
  }

  function trackFrames(current) {
    let lastVideoTime = -1, lastFrame = -Infinity, busy = false;
    async function update(now) {
      if (session !== current) return;
      if (!busy && video && video.readyState >= 2 && lastVideoTime !== video.currentTime && now - lastFrame >= cfg.frameBudget) {
        lastVideoTime = video.currentTime;
        lastFrame = now;
        busy = true;
        try {
          feedCtx.drawImage(video, 0, 0, feedCanvas.width, feedCanvas.height);
          await timed(current.model.send({ image: feedCanvas }), 8000);
        } catch {
          stop(current, '手势识别中断，请重新开启');
          return;
        } finally {
          busy = false;
        }
      }
      if (session === current) current.frame = requestAnimationFrame(update);
    }
    current.frame = requestAnimationFrame(update);
  }

  async function start() {
    if (!window.isSecureContext) return engine?.showToast('请使用 HTTPS 或 localhost 开启摄像头');
    if (!navigator.mediaDevices?.getUserMedia) return engine?.showToast('浏览器不支持摄像头，可继续触屏或鼠标游玩');
    if (button && label && !button.dataset.defaultLabel) button.dataset.defaultLabel = label.textContent;
    const current = createSession();
    session = current;
    if (label) label.textContent = '极速启动中…';
    button?.setAttribute('aria-pressed', 'true');
    applyMirrorUI();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 } }
      });
      if (session !== current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      current.stream = stream;
      stream.getVideoTracks().forEach(t => t.addEventListener('ended', () => stop(current, '摄像头已断开')));
      video.srcObject = stream;
      if (pip) pip.hidden = false;
      if (badge) badge.textContent = '⚡ 正在连接国内极速模型…';
      await timed(video.play(), 8000);
    } catch (error) {
      stop(current, error.name === 'NotAllowedError' ? '未获得摄像头权限，可继续触屏或鼠标游玩' : '摄像头无法启动，请检查设备或占用情况');
      return;
    }

    for (const src of sources) {
      if (session !== current) return;
      try {
        if (badge) badge.textContent = `⚡ 加载手势引擎（${src.name}）…`;
        const Hands = await loadScript(src.base);
        if (session !== current) return;
        const model = new Hands({ locateFile: file => src.base + file });
        current.model = model;
        model.setOptions({
          maxNumHands: 2,
          modelComplexity: 0,
          minDetectionConfidence: cfg.threshold,
          minTrackingConfidence: cfg.threshold
        });
        model.onResults(data => {
          if (session === current && current.model === model) results(current, data);
        });
        feedCtx.drawImage(video, 0, 0, feedCanvas.width, feedCanvas.height);
        await timed(model.send({ image: feedCanvas }), 16000);
        if (session !== current) return;
        button?.classList.add('is-live');
        if (label) label.textContent = '关闭隔空手势';
        if (badge) badge.textContent = '✨ 极速手势已就绪 · 伸手试试！';
        trackFrames(current);
        return;
      } catch {
        if (session !== current) return;
        dispose(current);
        if (badge) badge.textContent = '正在切换下一极速线路…';
      }
    }
    stop(current, '手势组件加载失败，请检查网络或浏览器支持');
  }

  function setOptions(partial = {}) {
    if (typeof partial.sensitivity === 'number') cfg.sensitivity = Math.max(0.4, Math.min(1.8, partial.sensitivity));
    if (typeof partial.threshold === 'number') {
      cfg.threshold = Math.max(0.25, Math.min(0.7, partial.threshold));
      session?.model?.setOptions({
        minDetectionConfidence: cfg.threshold,
        minTrackingConfidence: cfg.threshold
      });
    }
    if (typeof partial.mirror === 'boolean') {
      cfg.mirror = partial.mirror;
      applyMirrorUI();
    }
  }

  function calibrate() {
    if (!session) {
      engine?.showToast('请先开启隔空手势，再把手放到舒适距离校准 ✨');
      return false;
    }
    cfg.refPalm = Math.max(0.08, Math.min(0.42, lastPalmSize));
    if (session) session.anchor = null;
    engine?.showToast('👌 已校准当前手掌距离与中心视角！');
    return true;
  }

  function reset() {
    setOptions({ sensitivity: 1.0, threshold: 0.45, mirror: true });
    cfg.refPalm = 0.19;
    if (session) session.anchor = null;
  }

  // 安全绑定调参舱里的手势控件
  const sensInput = byId('tuneGestureSens'), sensVal = byId('valGestureSens');
  if (sensInput) {
    sensInput.addEventListener('input', () => {
      const v = Number(sensInput.value);
      setOptions({ sensitivity: v });
      if (sensVal) sensVal.textContent = v.toFixed(2) + 'x';
    });
  }
  const threshInput = byId('tuneGestureThresh'), threshVal = byId('valGestureThresh');
  if (threshInput) {
    threshInput.addEventListener('input', () => {
      const v = Number(threshInput.value);
      setOptions({ threshold: v });
      if (threshVal) threshVal.textContent = v.toFixed(2);
    });
  }
  const mirrorInput = byId('tuneGestureMirror');
  if (mirrorInput) {
    mirrorInput.addEventListener('change', () => setOptions({ mirror: mirrorInput.checked }));
  }
  byId('tuneCalibrateBtn')?.addEventListener('click', calibrate);

  window.StarlightGesture = { start, stop: () => stop(session), setOptions, calibrate, reset, isActive: () => Boolean(session) };
  Object.defineProperty(window.StarlightGesture, '_test', { value: test });

  button?.addEventListener('click', () => session ? stop(session) : start());
  window.addEventListener('pagehide', () => stop(session));
})();
