(() => {
  'use strict';
  const engine = window.StarlightEngine;
  const byId = id => document.getElementById(id);
  const button = byId('cameraBtn');
  const label = byId('cameraBtnLabel');
  const pip = byId('camPip');
  const video = byId('camVideo');
  const overlay = byId('camOverlay');
  const pen = overlay.getContext('2d');
  const badge = byId('gestureBadge');
  const sources = ['https://cdn.jsdelivr.net/npm/@mediapipe/hands/', 'https://unpkg.com/@mediapipe/hands/'];
  const messages = {
    idle: '👋 请将手掌移入镜头前',
    move: '👋 移动手掌 · 旋转星海',
    open: '🖐️ 张掌 · 繁华星海盛放',
    fist: '✊ 握拳 · 聚拢星光雕塑',
    victory: '✌️ 比耶 · 切换星海造型',
    pinch: '👌 捏合 · 隔空抓取照片特写'
  };
  const paths = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12],
    [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [17, 0]];
  const holds = { open: 220, fist: 240, pinch: 240, victory: 150, move: 70 };
  let session;

  function draw(points) {
    const width = video.videoWidth || 320;
    const height = video.videoHeight || 240;
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width;
      overlay.height = height;
    }
    pen.clearRect(0, 0, width, height);
    if (!points) return;
    const scale = Math.max(width, height) / 320;
    pen.lineWidth = 1.25 * scale;
    pen.lineJoin = 'round';
    pen.strokeStyle = 'rgba(255, 212, 139, .82)';
    pen.beginPath();
    for (const path of paths) {
      path.forEach((index, step) => {
        const point = points[index];
        if (!step) pen.moveTo(point.x * width, point.y * height);
        else pen.lineTo(point.x * width, point.y * height);
      });
    }
    pen.stroke();
    pen.fillStyle = '#fff0c6';
    pen.shadowColor = '#ffa63b';
    pen.shadowBlur = 7 * scale;
    for (let tip = 0; tip < points.length; tip++) {
      pen.beginPath();
      pen.arc(points[tip].x * width, points[tip].y * height, (tip && tip % 4 === 0 ? 3 : 1.6) * scale, 0, 2 * Math.PI);
      pen.fill();
    }
    pen.shadowBlur = 0;
  }

  function classify(points, previous) {
    const aspect = video.videoHeight / video.videoWidth || 0.75;
    function distance(first, second) {
      const start = points[first], end = points[second];
      return Math.hypot(start.x - end.x, (start.y - end.y) * aspect, (start.z - end.z) * 0.65);
    }
    const palm = Math.max(0.001, (distance(0, 9) + distance(5, 17)) / 2);
    const fingers = [8, 12, 16, 20].map(tip =>
      distance(tip, 0) > distance(tip - 2, 0) + 0.17 * palm &&
      distance(tip, tip - 3) > 1.38 * distance(tip - 2, tip - 3));
    const [index, middle, ring, pinky] = fingers;
    const thumb = distance(4, 17) > distance(3, 17) + palm * 0.09 && distance(4, 5) > palm * 0.49;
    const total = fingers.filter(Boolean).length + Number(thumb);
    const gap = distance(4, 8) / palm;
    let mode = 'move';
    if (gap < (previous === 'pinch' ? 0.46 : 0.32) &&
      (middle || ring || pinky || distance(8, 0) > palm * 1.12)) mode = 'pinch';
    else if (index && middle && !ring && !pinky && !thumb) mode = 'victory';
    else if (total === 5) mode = 'open';
    else if (!index && !middle && !ring && !pinky) mode = 'fist';
    return mode;
  }

  function results(current, data) {
    const now = performance.now();
    const landmarks = data.multiHandLandmarks?.[0];
    if (!landmarks) {
      if (current.points && now - current.seen < 180) return;
      current.points = null;
      current.anchor = null;
      current.mode = current.pending = 'idle';
      draw(null);
      if (badge.textContent !== messages.idle) badge.textContent = messages.idle;
      engine.setGestureState({ active: false });
      return;
    }
    const alpha = 1 - Math.exp(-Math.max(10, now - current.seen) / 55);
    current.seen = now;
    const points = landmarks.map((point, index) => {
      const prior = current.points?.[index] || point;
      return {
        x: prior.x + alpha * (point.x - prior.x),
        y: prior.y + alpha * (point.y - prior.y),
        z: (prior.z || 0) + alpha * ((point.z || 0) - (prior.z || 0))
      };
    });
    current.points = points;
    draw(points);
    const mode = classify(points, current.pending);
    if (mode !== current.pending) {
      current.pending = mode;
      current.since = now;
    }
    if (current.mode === 'idle') current.mode = 'move';
    if (current.mode !== mode && now - current.since >= holds[mode]) {
      current.mode = mode;
      if (mode === 'open') {
        if (engine.isPhotoFocused()) engine.releasePhoto();
        else engine.setExploded(true);
      } else if (mode === 'fist') {
        engine.releasePhoto();
        engine.setExploded(false);
      } else if (mode === 'pinch' && !engine.isPhotoFocused() && now - current.lastGrab >= 1200) {
        current.lastGrab = now;
        engine.grabFrontPhoto();
      } else if (mode === 'victory' && now - current.lastSwitch >= 1400) {
        current.lastSwitch = now;
        engine.nextShape();
      }
    }
    const active = current.mode;
    if (badge.textContent !== messages[active]) badge.textContent = messages[active];
    const center = axis => [0, 5, 9, 13, 17].reduce((sum, index) => sum + points[index][axis], 0) / 5;
    const horizontal = center('x'), vertical = center('y');
    if (!current.anchor) current.anchor = { horizontal, vertical };
    engine.setGestureState({ active: true, rotX: (vertical - current.anchor.vertical) * 3.2,
      rotY: (current.anchor.horizontal - horizontal) * Math.PI * 2.8 });
  }

  async function timed(task, milliseconds) {
    let timer;
    try {
      return await Promise.race([task, new Promise((resolve, reject) => {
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
      }), 10000);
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
    video.pause();
    video.srcObject = null;
    pip.hidden = true;
    pen.clearRect(0, 0, overlay.width, overlay.height);
    dispose(current);
    button.classList.remove('is-live');
    button.setAttribute('aria-pressed', 'false');
    label.textContent = '开启隔空手势';
    engine.setGestureState({ active: false });
    if (message) engine.showToast(message);
  }

  function trackFrames(current) {
    let lastVideoTime = -1, lastFrame = -Infinity;
    async function update(now) {
      if (session !== current) return;
      if (video.readyState >= 2 && lastVideoTime !== video.currentTime && now - lastFrame >= 40) {
        lastVideoTime = video.currentTime;
        lastFrame = now;
        try {
          await timed(current.model.send({ image: video }), 10000);
        } catch {
          stop(current, '手势识别中断，请重新开启');
          return;
        }
      }
      if (session === current) current.frame = requestAnimationFrame(update);
    }
    current.frame = requestAnimationFrame(update);
  }

  async function start() {
    if (!window.isSecureContext) return engine.showToast('请使用 HTTPS 或 localhost 开启摄像头');
    if (!navigator.mediaDevices?.getUserMedia) return engine.showToast('浏览器不支持摄像头，可继续触屏或鼠标游玩');
    const current = { mode: 'idle', seen: 0, lastGrab: -Infinity, lastSwitch: -Infinity };
    session = current;
    label.textContent = '准备中 · 点击取消';
    button.setAttribute('aria-pressed', 'true');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      if (session !== current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      current.stream = stream;
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => stop(current, '摄像头已断开')));
      video.srcObject = stream;
      pip.hidden = false;
      badge.textContent = '📷 正在准备手势识别...';
      await timed(video.play(), 10000);
    } catch (error) {
      stop(current, error.name === 'NotAllowedError' ? '未获得摄像头权限，可继续触屏或鼠标游玩' : '摄像头无法启动，请检查设备或占用情况');
      return;
    }
    for (const base of sources) {
      if (session !== current) return;
      try {
        const Hands = await loadScript(base);
        if (session !== current) return;
        const model = new Hands({ locateFile: file => base + file });
        current.model = model;
        model.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.65, minTrackingConfidence: 0.6 });
        model.onResults(data => {
          if (session === current && current.model === model) results(current, data);
        });
        await timed(model.send({ image: video }), 25000);
        if (session !== current) return;
        button.classList.add('is-live');
        label.textContent = '关闭隔空手势';
        trackFrames(current);
        return;
      } catch {
        if (session !== current) return;
        dispose(current);
        badge.textContent = '正在尝试备用线路…';
      }
    }
    stop(current, '手势组件加载失败，请检查网络或浏览器支持');
  }

  button.addEventListener('click', () => session ? stop(session) : start());
  window.addEventListener('pagehide', () => stop(session));
})();
