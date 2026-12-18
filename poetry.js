(() => {
  'use strict';
  const byId = id => document.getElementById(id);

  // 💌 四款一键体验浪漫预设（随时预览 3D 发光粒子字 + 星尘打字机电影字幕双重梦幻效果）
  const presets = {
    chase: {
      particleText: '追上光，成为光',
      storyText: '原来每一次仰望星海，都不是在等奇迹降临。\n是在提醒自己：再微弱的光，认真走下去也会汇成银河。\n愿你永远眼里有星辰，心里有温柔，步伐有力量。',
      style: 'gold'
    },
    friend: {
      particleText: '岁岁常欢愉',
      storyText: '把这片会呼吸的星海送给最好的你。\n谢谢你陪我走过那么多平凡又闪光的日子，\n愿你以后走过的每一程，都有清风明月与满天星河作伴。',
      style: 'aurora'
    },
    goodnight: {
      particleText: '晚安，星海有你',
      storyText: '今天辛苦啦，把所有的疲惫都交给夜空吧。\n这一刻的星光、微风与钢琴声，全部只为你轻轻点亮。\n愿你今夜好梦，醒来依旧满怀热爱。',
      style: 'sakura'
    },
    birthday: {
      particleText: '生日快乐 ✨',
      storyText: '祝你生日快乐，不止今天，而是岁岁年年的每一天。\n愿你被世界温柔以待，也拥有随时奔赴山海的自由与勇气。\n这一片星海烟花，专程为你盛放！',
      style: 'gold'
    }
  };

  const state = {
    particleText: '追上光，成为光',
    storyText: '',
    style: 'gold',        // gold | aurora | sakura
    speed: 65,            // 单字浮现间隔 ms (35 ~ 130)
    sync3d: false,        // 是否随字幕按句自动切换中央 3D 发光粒子字
    playing: false,
    paused: false,
    hidden: false,
    lines: [],
    lineIndex: 0
  };

  let charTimer = null;
  let nextTimer = null;

  function splitLines(raw) {
    const clean = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!clean) return [];
    const blocks = clean.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const out = [];
    for (const block of blocks) {
      if (block.length <= 28) {
        out.push(block);
      } else {
        // 按句号/问号/感叹号/分号温柔切分，保持阅读韵律
        const parts = block.match(/[^。！？!?；;]+[。！？!?；;]?/g) || [block];
        let buf = '';
        for (const p of parts) {
          const piece = p.trim();
          if (!piece) continue;
          if (buf && (buf + piece).length > 32) {
            out.push(buf);
            buf = piece;
          } else {
            buf += piece;
          }
        }
        if (buf) out.push(buf);
      }
    }
    return out;
  }

  function clearTimers() {
    clearTimeout(charTimer);
    clearTimeout(nextTimer);
    charTimer = nextTimer = null;
  }

  function applyStageTheme() {
    const stage = byId('poetryStage');
    if (!stage) return;
    stage.dataset.style = state.style;
    document.querySelectorAll('[data-poetry-style]').forEach(btn => {
      const on = btn.dataset.poetryStyle === state.style;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  function updateStageControls() {
    const pauseBtn = byId('poetryPauseBtn');
    if (pauseBtn) {
      pauseBtn.textContent = state.paused ? '▶' : '⏸';
      pauseBtn.title = state.paused ? '继续播放字幕' : '暂停字幕';
    }
    const counter = byId('poetryCounter');
    if (counter) {
      counter.textContent = state.lines.length > 1 ? `${state.lineIndex + 1} / ${state.lines.length}` : '✦ 星语';
    }
  }

  function updateFullLetter() {
    const body = byId('poetryLetterBody');
    const titleEl = byId('poetryLetterTitle');
    if (titleEl) titleEl.textContent = state.particleText || '星海来信';
    if (!body) return;
    body.textContent = '';
    const paragraphs = String(state.storyText || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
    if (!paragraphs.length) {
      const p = document.createElement('p');
      p.textContent = state.particleText || '写下你的心里话，让它在星海里发光。';
      body.appendChild(p);
      return;
    }
    for (const para of paragraphs) {
      const p = document.createElement('p');
      p.textContent = para;
      body.appendChild(p);
    }
  }

  function renderCurrentLine() {
    clearTimers();
    const stage = byId('poetryStage');
    const lineEl = byId('poetryLine');
    if (!stage || !lineEl) return;

    if (!state.lines.length || state.hidden) {
      stage.hidden = true;
      return;
    }

    stage.hidden = false;
    applyStageTheme();
    updateStageControls();

    const text = state.lines[state.lineIndex % state.lines.length];
    lineEl.textContent = '';

    // 可选联动：把当前这一句短句同步化作中央 3D 发光粒子立体字！
    if (state.sync3d) {
      const shortPhrase = text.replace(/[，。！？、；：,.!?;:]+$/g, '').slice(0, 18);
      if (shortPhrase) {
        window.StarlightEngine?.setParticleText?.(shortPhrase, { switchShape: true });
      }
    }

    const chars = Array.from(text);
    let idx = 0;

    function stepChar() {
      if (state.paused || state.hidden || !state.playing) return;
      if (idx < chars.length) {
        const span = document.createElement('span');
        span.className = 'poetry-char';
        span.textContent = chars[idx];
        lineEl.appendChild(span);
        idx++;
        const ch = chars[idx - 1];
        const extraPause = /[，、,；;：:]/.test(ch) ? state.speed * 2.2 : /[。！？!?]/.test(ch) ? state.speed * 3.0 : 0;
        charTimer = setTimeout(stepChar, state.speed + extraPause);
      } else {
        // 本句完整展示后，留足温柔阅读时间，再丝滑切换下一句
        const holdMs = Math.max(2600, Math.min(5400, 1800 + chars.length * 95));
        nextTimer = setTimeout(() => {
          if (state.paused || state.hidden || !state.playing) return;
          if (state.lines.length > 1) {
            state.lineIndex = (state.lineIndex + 1) % state.lines.length;
            renderCurrentLine();
          }
        }, holdMs);
      }
    }

    stepChar();
  }

  function syncInputsFromState() {
    const pIn = byId('poetry3dInput');
    const sIn = byId('poetryStoryInput');
    const spd = byId('poetrySpeedInput');
    const spdVal = byId('valPoetrySpeed');
    const syncChk = byId('poetrySync3dChk');
    if (pIn && pIn.value !== state.particleText) pIn.value = state.particleText;
    if (sIn && sIn.value !== state.storyText) sIn.value = state.storyText;
    if (spd) spd.value = String(state.speed);
    if (spdVal) spdVal.textContent = state.speed + 'ms';
    if (syncChk) syncChk.checked = state.sync3d;
    applyStageTheme();
    updateFullLetter();
  }

  function setConfig(cfg = {}, opts = {}) {
    if (typeof cfg.particleText === 'string') state.particleText = cfg.particleText.trim().slice(0, 48);
    if (typeof cfg.storyText === 'string') state.storyText = cfg.storyText.trim().slice(0, 600);
    if (cfg.style && ['gold', 'aurora', 'sakura'].includes(cfg.style)) state.style = cfg.style;
    if (typeof cfg.speed === 'number' && Number.isFinite(cfg.speed)) {
      state.speed = Math.max(30, Math.min(140, Math.round(cfg.speed)));
    }
    if (typeof cfg.sync3d === 'boolean') state.sync3d = cfg.sync3d;

    state.lines = splitLines(state.storyText);
    state.lineIndex = 0;
    state.hidden = false;
    state.paused = false;

    syncInputsFromState();

    if (state.particleText) {
      window.StarlightEngine?.setParticleText?.(state.particleText, { switchShape: Boolean(opts.switch3d) });
    }

    if (state.lines.length && opts.autoPlay !== false) {
      state.playing = true;
      renderCurrentLine();
    } else if (!state.lines.length) {
      state.playing = false;
      clearTimers();
      const stage = byId('poetryStage');
      if (stage) stage.hidden = true;
    }

    // 通知 DIY 工坊同步字段（若存在）
    window.dispatchEvent(new CustomEvent('starlight:poetry-change', { detail: getConfig() }));
  }

  function getConfig() {
    return {
      particleText: state.particleText,
      storyText: state.storyText,
      style: state.style,
      speed: state.speed,
      sync3d: state.sync3d
    };
  }

  function togglePanel(open) {
    const panel = byId('poetryPanel');
    const btn = byId('poetryToggleBtn');
    if (!panel) return;
    const next = typeof open === 'boolean' ? open : panel.hidden;
    panel.hidden = !next;
    btn?.classList.toggle('is-active', next);
    btn?.setAttribute('aria-expanded', String(next));
    // 打开星语面板时自动收起调参舱避免遮挡
    if (next) {
      const tune = byId('tunePanel');
      const tuneBtn = byId('tuneToggleBtn');
      if (tune && !tune.hidden) {
        tune.hidden = true;
        tuneBtn?.classList.remove('is-active');
        tuneBtn?.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function playShow() {
    const pIn = byId('poetry3dInput');
    const sIn = byId('poetryStoryInput');
    const pText = (pIn ? pIn.value : state.particleText).trim();
    const sText = (sIn ? sIn.value : state.storyText).trim();
    if (!pText && !sText) {
      window.StarlightEngine?.showToast?.('先写一句发光粒子字或一段心里话，再点亮星语秀吧 ✨');
      return;
    }
    setConfig({
      particleText: pText || state.particleText || '追上光，成为光',
      storyText: sText
    }, { switch3d: Boolean(pText), autoPlay: true });
    togglePanel(false);
    window.StarlightEngine?.showToast?.('✍️ 星海文字秀已点亮 · 粒子聚字与诗意字幕同步流淌 ✨');
  }

  function clearShow() {
    clearTimers();
    state.storyText = '';
    state.lines = [];
    state.playing = false;
    state.hidden = true;
    const sIn = byId('poetryStoryInput');
    if (sIn) sIn.value = '';
    const stage = byId('poetryStage');
    if (stage) stage.hidden = true;
    const modal = byId('poetryLetterModal');
    if (modal) modal.hidden = true;
    window.dispatchEvent(new CustomEvent('starlight:poetry-change', { detail: getConfig() }));
    window.StarlightEngine?.showToast?.('已收起星海字幕');
  }

  function init() {
    byId('poetryToggleBtn')?.addEventListener('click', () => togglePanel());
    byId('poetryCloseBtn')?.addEventListener('click', () => togglePanel(false));

    byId('poetryForm3dBtn')?.addEventListener('click', () => {
      const val = (byId('poetry3dInput')?.value || '').trim() || '追上光，成为光';
      setConfig({ particleText: val }, { switch3d: true, autoPlay: Boolean(state.storyText) });
      window.StarlightEngine?.showToast?.(`✨ 已化作 3D 发光粒子字：「${val.slice(0, 14)}」`);
    });

    byId('poetryPlayBtn')?.addEventListener('click', playShow);
    byId('poetryClearBtn')?.addEventListener('click', clearShow);

    byId('poetrySpeedInput')?.addEventListener('input', e => {
      state.speed = Number(e.target.value);
      const out = byId('valPoetrySpeed');
      if (out) out.textContent = state.speed + 'ms';
    });

    byId('poetrySync3dChk')?.addEventListener('change', e => {
      state.sync3d = Boolean(e.target.checked);
    });

    document.querySelectorAll('[data-poetry-style]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.style = btn.dataset.poetryStyle;
        applyStageTheme();
        window.dispatchEvent(new CustomEvent('starlight:poetry-change', { detail: getConfig() }));
      });
    });

    document.querySelectorAll('[data-poetry-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.poetryPreset;
        const p = presets[key];
        if (!p) return;
        setConfig({ particleText: p.particleText, storyText: p.storyText, style: p.style }, { switch3d: true, autoPlay: true });
        window.StarlightEngine?.showToast?.(`✨ 已载入预设星语「${p.particleText}」`);
      });
    });

    // 底部字幕条迷你控制按钮
    byId('poetryPauseBtn')?.addEventListener('click', () => {
      state.paused = !state.paused;
      updateStageControls();
      if (!state.paused) renderCurrentLine();
      else clearTimers();
    });

    byId('poetryNextBtn')?.addEventListener('click', () => {
      if (!state.lines.length) return;
      state.paused = false;
      state.lineIndex = (state.lineIndex + 1) % state.lines.length;
      renderCurrentLine();
    });

    byId('poetryExpandBtn')?.addEventListener('click', () => {
      updateFullLetter();
      const modal = byId('poetryLetterModal');
      if (modal) modal.hidden = false;
    });

    byId('poetryHideStageBtn')?.addEventListener('click', () => {
      state.hidden = true;
      clearTimers();
      const stage = byId('poetryStage');
      if (stage) stage.hidden = true;
      window.StarlightEngine?.showToast?.('已隐藏星海字幕，点顶部「✍️ 星语」可随时重开');
    });

    document.querySelectorAll('[data-letter-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modal = byId('poetryLetterModal');
        if (modal) modal.hidden = true;
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const modal = byId('poetryLetterModal');
        if (modal && !modal.hidden) modal.hidden = true;
      }
    });

    syncInputsFromState();
  }

  window.StarlightPoetry = {
    setConfig,
    getConfig,
    playShow,
    clearShow,
    togglePanel,
    getCurrentLine: () => state.lines.length && !state.hidden ? state.lines[state.lineIndex % state.lines.length] : ''
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
