(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const bgCanvas = byId('nebulaCanvas');
  const ctx = bgCanvas ? bgCanvas.getContext('2d') : null;

  const fx = {
    nebula: 0.72,      // 动态星云极光薄雾浓度 0 ~ 1.5
    meteors: 0.65,     // 浪漫流星雨频率 0 ~ 1.5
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
    fx.nebula = 0.72; fx.meteors = 0.65; fx.trail = 0.35;
    fx.sparkle = 1.0; fx.bokeh = 1.0; fx.musicReact = 0.85;
    fx.showInterval = 10;
    const pairs = [
      ['tuneNebula', 'valNebula', 0.72, v => Math.round(v * 100) + '%'],
      ['tuneMeteors', 'valMeteors', 0.65, v => Math.round(v * 100) + '%'],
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
