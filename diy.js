(() => {
  'use strict';

  const SUPABASE_URL = 'https://gtotfqzimvgkzznjwlho.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd0b3RmcXppbXZna3p6bmp3bGhvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzM5MzIsImV4cCI6MjExMjc0OTkzMn0.yaT94bzOXgW4Bk3Ou-Du8XJHAVURgrQCUef-PkU9_CE';
  const table = SUPABASE_URL + '/rest/v1/starlight_diy_spaces';
  const storage = SUPABASE_URL + '/storage/v1/object/';
  const publicPhotos = storage + 'public/diy-photos/';
  const limit = 30;
  const byId = id => document.getElementById(id);
  const engine = window.StarlightEngine, audio = window.StarlightAudio;
  const studio = byId('diyStudio'), toggle = byId('diyToggleBtn');
  const shape = byId('diyShapeSelect'), palette = byId('diyPaletteSelect'), bgm = byId('diyBgmSelect');
  const title = byId('diyTitleInput'), subtitle = byId('diySubInput');
  const particleTextIn = byId('diyParticleTextInput'), storyIn = byId('diyStoryInput');
  const picker = byId('diyFileInput'), publish = byId('publishDiyBtn');
  const modal = byId('shareResultModal'), shareUrl = byId('shareUrlInput');
  const photos = [];
  const status = message => { byId('diyStatus').textContent = message; };

  async function request(url, body, headers = {}, retries = 0) {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch(url, {
          method: body ? 'POST' : 'GET', body, signal: controller.signal,
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
            ...headers
          }
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        if (!body) return await response.json();
        return;
      } catch (err) {
        lastError = err;
        if (attempt < retries) await new Promise(r => setTimeout(r, 600 * (attempt + 1)));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }

  function banner(main, sub) {
    byId('bannerTitle').textContent = main;
    byId('bannerSubtitle').textContent = sub;
    byId('customBanner').hidden = !main && !sub;
  }

  function showStudio(open) {
    studio.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  async function compress(file) {
    const source = URL.createObjectURL(file);
    const canvas = document.createElement('canvas');
    const image = new Image();
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = source;
      });
      const longest = Math.max(image.naturalWidth, image.naturalHeight);
      const encode = type => new Promise(resolve => canvas.toBlob(resolve, type, 0.82));
      let type = 'image/webp';
      for (let edge = Math.min(760, longest); edge >= 1; edge = Math.floor(edge * 0.8)) {
        canvas.width = Math.max(1, Math.round(image.naturalWidth * edge / longest));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * edge / longest));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        let blob = await encode(type).catch(() => null);
        // 不支持 WebP 的浏览器可能静默返回 PNG。
        if (type === 'image/webp' && blob?.type !== type) {
          type = 'image/jpeg';
          blob = await encode(type);
        }
        if (!blob?.size || blob.type !== type) break;
        if (blob.size < 500000) return blob;
      }
      throw new Error('无法压缩照片');
    } finally {
      URL.revokeObjectURL(source);
      canvas.width = canvas.height = 0;
    }
  }

  function syncPhotos() {
    byId('diyPhotoCount').textContent = photos.length;
    byId('diyEmptyTip').hidden = photos.length > 0;
    engine.setCustomPhotos(photos.map(({ id, title, caption, src }) => ({ id, title, caption, src })));
  }

  let sequence = 0;
  function addPhoto(blob) {
    const id = ++sequence;
    const photo = { id, title: '回忆 ' + id, caption: '', src: URL.createObjectURL(blob), blob };
    const item = document.createElement('div');
    item.className = 'diy-photo-item';
    const thumb = new Image();
    thumb.src = photo.src;
    thumb.alt = '';
    const fields = document.createElement('div');
    fields.className = 'diy-photo-fields';
    for (const [key, label, length] of [['title', '照片小标题', 30], ['caption', '写下这张照片的回忆', 100]]) {
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = label;
      input.setAttribute('aria-label', label);
      input.maxLength = length;
      input.value = photo[key];
      input.oninput = () => {
        photo[key] = input.value;
        syncPhotos();
      };
      fields.append(input);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'diy-item-del';
    remove.textContent = '✕';
    remove.setAttribute('aria-label', '删除照片');
    remove.onclick = () => {
      photos.splice(photos.indexOf(photo), 1);
      item.remove();
      syncPhotos();
      URL.revokeObjectURL(photo.src);
      status('照片已移除，可以继续创作啦～');
    };
    item.append(thumb, fields, remove);
    byId('diyPhotoList').append(item);
    photos.push(photo);
    syncPhotos();
  }

  async function importPhotos() {
    const files = Array.from(picker.files);
    picker.value = '';
    if (!files.length) return;
    const batch = files.slice(0, limit - photos.length);
    picker.disabled = publish.disabled = true;
    let failed = 0;
    try {
      for (const [i, file] of batch.entries()) {
        status(`正在整理第 ${i + 1} / ${batch.length} 张照片…`);
        try {
          addPhoto(await compress(file));
        } catch {
          failed++;
        }
      }
      const tips = [];
      if (batch.length < files.length) tips.push('最多添加 30 张，已跳过多选的照片。');
      if (failed) tips.push(`${failed} 张照片无法读取，请换成 JPG 或 PNG 试试。`);
      status(tips.join('') || '照片已加入星海，点「收起」就能预览 ✨');
    } finally {
      picker.disabled = publish.disabled = false;
    }
  }

  async function unusedId() {
    // 上传启用了 upsert，先避开已有分享的照片目录。
    for (let attempt = 0; attempt < 3; attempt++) {
      const bytes = crypto.getRandomValues(new Uint8Array(7));
      const id = Array.from(bytes, n => (n % 36).toString(36)).join('');
      const rows = await request(table + '?short_id=eq.' + id + '&select=short_id');
      if (rows.length === 0) return id;
    }
    throw new Error('短码已占用');
  }

  async function publishSpace() {
    const poetryCfg = window.StarlightPoetry?.getConfig?.() || {};
    const pText = (particleTextIn?.value ?? poetryCfg.particleText ?? '').trim().slice(0, 48);
    const sText = (storyIn?.value ?? poetryCfg.storyText ?? '').trim().slice(0, 600);
    if (!title.value.trim() && !photos.length && !pText && !sText) {
      status('先写个标题、星语文字或添加一张照片，再送出你的星海吧 ✨');
      title.focus();
      return;
    }
    const rawTitle = title.value.trim();
    const rawSub = subtitle.value.trim();
    const space = {
      title: (rawTitle || pText || '送你一片专属的星海').slice(0, 30),
      subtitle: rawSub.slice(0, 80),
      shape: shape.value, palette: palette.value, bgm: bgm.value, photos: []
    };
    const controls = studio.querySelectorAll('.diy-body input, .diy-body textarea, select, .diy-item-del, #publishDiyBtn');
    controls.forEach(control => control.disabled = true);
    status('正在准备专属链接…');
    try {
      const shortId = space.short_id = await unusedId();
      const uploaded = new Array(photos.length);
      let done = 0, cursor = 0;
      const workerCount = Math.min(3, photos.length);
      await Promise.all(Array.from({ length: workerCount }, async () => {
        while (cursor < photos.length) {
          const i = cursor++;
          const { id, title: pTitle, caption: pCap, blob } = photos[i];
          const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
          const path = `${shortId}/p${i}.${ext}`;
          await request(storage + 'diy-photos/' + path, blob, {
            'Content-Type': blob.type || 'image/webp'
          }, 2);
          uploaded[i] = { id, title: (pTitle || '').slice(0, 30), caption: (pCap || '').slice(0, 100), src: publicPhotos + path };
          done++;
          status(`正在封存第 ${done} / ${photos.length} 张回忆照片...`);
        }
      }));
      space.photos = uploaded;
      if (pText || sText) {
        space.photos.push({
          __meta: 'starlight_v5',
          particleText: pText,
          storyText: sText,
          style: poetryCfg.style || 'gold',
          speed: poetryCfg.speed || 65,
          sync3d: Boolean(poetryCfg.sync3d)
        });
      }
      status('正在保存你的星海…');
      await request(table, JSON.stringify(space), { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, 1);
      shareUrl.value = byId('openSharePreviewLink').href = location.origin + location.pathname + '?s=' + shortId;
      byId('shareCopyTip').textContent = '';
      modal.hidden = false;
      byId('copyShareUrlBtn').focus();
      status('专属链接已生成 ✨');
    } catch (err) {
      const reason = err?.message ? `（${err.message}）` : '';
      status(`这次没能生成链接${reason}，作品还在这里，请重试一次。`);
    } finally {
      controls.forEach(control => control.disabled = false);
    }
  }

  async function copyLink() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(shareUrl.value);
      copied = true;
    } catch {
      shareUrl.focus();
      shareUrl.select();
      shareUrl.setSelectionRange(0, shareUrl.value.length);
      try { copied = document.execCommand('copy'); } catch { /* 保持选中，方便长按复制 */ }
    }
    byId('shareCopyTip').textContent = copied ? '已复制，快去微信分享吧 ✨' : '请长按上方链接，选择「复制」';
  }

  function create() {
    showStudio(true);
    toggle.onclick = () => showStudio(studio.hidden);
    byId('diyCloseBtn').onclick = () => showStudio(false);
    title.oninput = subtitle.oninput = () => banner(title.value.trim(), subtitle.value.trim());
    if (particleTextIn) {
      particleTextIn.oninput = () => {
        const val = particleTextIn.value.trim();
        window.StarlightPoetry?.setConfig?.({ particleText: val || '追上光，成为光' }, { switch3d: shape.value === 'text', autoPlay: false });
      };
    }
    if (storyIn) {
      storyIn.oninput = () => {
        window.StarlightPoetry?.setConfig?.({ storyText: storyIn.value }, { switch3d: false, autoPlay: Boolean(storyIn.value.trim()) });
      };
    }
    window.addEventListener('starlight:poetry-change', e => {
      const d = e.detail || {};
      if (particleTextIn && typeof d.particleText === 'string' && document.activeElement !== particleTextIn) {
        particleTextIn.value = d.particleText;
      }
      if (storyIn && typeof d.storyText === 'string' && document.activeElement !== storyIn) {
        storyIn.value = d.storyText;
      }
    });
    shape.onchange = () => {
      if (shape.value === 'text' && particleTextIn?.value.trim()) {
        engine.setParticleText?.(particleTextIn.value.trim(), { switchShape: true });
      } else {
        engine.setShape(shape.value);
      }
    };
    palette.onchange = () => engine.setPalette(palette.value);
    bgm.onchange = () => audio.setTrack(bgm.value);
    picker.onchange = importPhotos;
    publish.onclick = publishSpace;
    byId('copyShareUrlBtn').onclick = copyLink;
    function closeModal() {
      modal.hidden = true;
      publish.focus();
    }
    document.querySelectorAll('[data-share-close]').forEach(button => button.onclick = closeModal);
    document.addEventListener('keydown', event => {
      if (!modal.hidden && event.key === 'Escape') closeModal();
    });
    syncPhotos();
  }

  async function view(shortId) {
    showStudio(false);
    toggle.hidden = true;
    toggle.style.display = 'none';
    const gate = byId('viewerGate'), enter = byId('vgEnterBtn');
    const heading = byId('vgTitle'), detail = byId('vgSubtitle');
    const defaultTitle = heading.textContent, defaultSub = detail.textContent;
    gate.hidden = false;
    enter.disabled = true;
    detail.textContent = '正在点亮这片星海…';
    try {
      if (!/^[a-z0-9]{5,12}$/.test(shortId)) throw new Error('无效短码');
      const [space] = await request(table + '?short_id=eq.' + encodeURIComponent(shortId) + '&select=*');
      if (!space) throw new Error('未找到分享');
      const main = (space.title || '').trim(), sub = (space.subtitle || '').trim();
      banner(main, sub);
      document.title = heading.textContent = main || defaultTitle;
      detail.textContent = sub || defaultSub;
      const list = Array.isArray(space.photos) ? space.photos : [];
      const meta = list.find(item => item && item.__meta === 'starlight_v5');
      if (meta?.particleText) {
        engine.setParticleText?.(meta.particleText, { switchShape: space.shape === 'text' });
      }
      engine.setShape(space.shape);
      engine.setPalette(space.palette, { keepNative: true });
      audio.setTrack(space.bgm);
      engine.setCustomPhotos(list.filter(photo => typeof photo?.src === 'string' &&
        photo.src.startsWith(publicPhotos)).slice(0, limit));
      enter.onclick = () => {
        audio.unlock();
        gate.hidden = true;
        if (meta && (meta.particleText || meta.storyText)) {
          window.StarlightPoetry?.setConfig?.({
            particleText: meta.particleText || '',
            storyText: meta.storyText || '',
            style: meta.style || 'gold',
            speed: meta.speed || 65,
            sync3d: Boolean(meta.sync3d)
          }, { switch3d: space.shape === 'text', autoPlay: Boolean(meta.storyText) });
        }
        if (space.shape !== 'text') {
          setTimeout(() => engine.setExploded(true), 400);
        }
      };
    } catch {
      heading.textContent = '暂时没能找到这片星海';
      detail.textContent = '链接可能有误，或网络暂时不通。可以刷新重试，也可以亲手做一份礼物。';
      gate.querySelector('.vg-hint').hidden = true;
      enter.textContent = '进入 DIY 工坊自己做一个';
      enter.onclick = () => location.assign(location.pathname);
    }
    enter.disabled = false;
  }

  const shortId = new URLSearchParams(location.search).get('s');
  if (shortId === null) create();
  else view(shortId);
})();
