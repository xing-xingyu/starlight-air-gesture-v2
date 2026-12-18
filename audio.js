(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  // Each chord has a bass and four upper tones. Each melody row spans one bar in eighth notes.
  // Zero leaves space for the previous note to ring.
  const chords = {
    F: [41, 53, 60, 64, 69], E: [40, 52, 59, 62, 67],
    D: [38, 50, 57, 60, 65], C: [36, 48, 55, 59, 64],
    A: [45, 52, 57, 60, 67], G: [43, 50, 55, 59, 64],
    S: [43, 50, 55, 60, 62], H: [36, 48, 55, 62, 64],
    M: [38, 50, 57, 60, 64], L: [40, 52, 55, 62, 69]
  };
  const tracks = {
    piano: {
      title: '星空钢琴 · Starlight Nocturne', bpm: 72, progression: 'FEDCFADGFEDCFDSC',
      melody: [
        [0,69,72,0,76,0,74,72], [71,0,0,67,71,0,74,0],
        [69,0,65,0,0,69,72,74], [76,0,0,0,67,0,0,0],
        [72,0,76,77,0,76,72,0], [0,69,72,0,79,0,76,0],
        [77,0,76,74,0,72,69,0], [71,0,74,0,0,0,67,0],
        [69,72,0,76,81,0,79,76], [79,0,0,76,74,0,71,0],
        [0,69,74,0,77,76,74,0], [76,0,72,0,0,67,0,0],
        [69,0,72,0,76,0,0,72], [74,0,69,0,65,0,69,0],
        [67,0,0,69,72,0,74,0], [72,0,0,0,0,0,0,67]
      ]
    },
    musicbox: {
      title: '梦幻八音盒 · Celestial Music Box', bpm: 86, progression: 'CGAFDEFGCEAFDFGC',
      melody: [
        [76,0,79,0,84,83], [81,0,79,0,74,0], [76,0,0,72,76,81], [79,0,77,0,0,0],
        [74,0,77,81,84,0], [83,0,79,0,76,0], [81,79,77,0,72,0], [74,0,0,0,0,79],
        [84,0,83,79,76,0], [79,0,0,76,74,71], [72,0,76,0,81,0], [84,0,81,0,77,0],
        [81,0,77,74,69,0], [72,0,0,77,81,79], [74,0,79,0,83,0], [84,0,0,0,0,0]
      ]
    },
    harp: {
      title: '暖月竖琴 · Moonlight Harp', bpm: 68, progression: 'HAMSLMASHSLAMASH',
      melody: [
        [0,0,76,0,0,79,0,0], [81,0,0,0,76,0,72,0],
        [74,0,0,76,0,0,69,0], [67,0,0,0,0,0,0,0],
        [0,0,67,0,74,0,76,0], [0,69,72,0,0,74,0,0],
        [76,0,0,79,81,0,0,0], [79,0,74,0,0,0,0,0],
        [0,0,72,76,0,79,84,0], [0,0,79,0,0,74,0,0],
        [76,0,0,0,74,0,67,0], [69,0,72,0,0,0,76,0],
        [74,0,0,69,72,0,0,0], [0,76,0,0,72,0,69,0],
        [67,0,0,72,74,0,0,0], [72,0,0,0,0,0,0,0]
      ]
    }
  };
  const ids = Object.keys(tracks);
  let track = ids[0], enabled = true;
  let ctx, master, music, sfx, room, timer, nextTime, step = 0;
  let pulseEnergy = 0, pulseAt = 0;
  function bumpPulse(amount) {
    const now = performance.now();
    const dt = Math.max(0, (now - pulseAt) / 1000);
    pulseEnergy = Math.min(1.35, pulseEnergy * Math.exp(-dt * 3.8) + amount);
    pulseAt = now;
  }
  function getPulse() {
    if (!enabled || document.hidden) return 0;
    const now = performance.now();
    const dt = Math.max(0, (now - pulseAt) / 1000);
    pulseEnergy *= Math.exp(-dt * 3.8);
    pulseAt = now;
    return pulseEnergy < 0.004 ? 0 : pulseEnergy;
  }

  function gain(level, output) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  }

  function pan(position, output) {
    if (!ctx.createStereoPanner) return output;
    const node = ctx.createStereoPanner();
    node.pan.value = position;
    node.connect(output);
    return node;
  }

  function fade(node, level, seconds) {
    const now = ctx.currentTime, param = node.gain;
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
    param.linearRampToValueAtTime(level, now + seconds);
  }

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    limiter.connect(ctx.destination);
    master = gain(0, limiter);
    room = gain(1, master);
    sfx = gain(0.8, room);
    // Short reflections and two darker, offset echoes share the same acoustic space.
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2800;
    room.connect(damp);
    for (const [seconds, side, level] of [[0.043,-0.5,0.1], [0.071,0.5,0.09], [0.29,-0.75,0.17], [0.43,0.75,0.14]]) {
      const delay = ctx.createDelay();
      delay.delayTime.value = seconds;
      damp.connect(delay);
      delay.connect(gain(level, pan(side, master)));
      delay.connect(gain(seconds < 0.1 ? 0.38 : 0.24, delay));
    }
    ctx.onstatechange = sync;
  }

  // Frequency ratio, relative amplitude, relative decay. High partials fade first.
  const voices = {
    felt: [[1,1,1], [2,0.24,0.55], [3.005,0.07,0.28]],
    bell: [[1,1,1], [2.01,0.18,0.58], [4.16,0.055,0.22]],
    string: [[1,1,1], [2,0.32,0.47], [3,0.12,0.32]],
    pad: [[1,0.65,1], [1.004,0.48,1], [2,0.14,1]],
    air: [[1,1,1]]
  };
  function note(bus, voice, midi, time, length, volume, side = 0) {
    const output = pan(side, bus);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    for (const [ratio, weight, decay] of voices[voice]) {
      if (frequency * ratio > 5200) continue;
      const osc = ctx.createOscillator();
      const envelope = gain(0, output);
      const amp = envelope.gain, end = time + length * decay;
      const peak = volume * weight * Math.min(1, (660 / frequency) ** 0.6);
      const attack = voice === 'pad' ? length * 0.33 : voice === 'air' ? 0.075 : voice === 'felt' ? 0.019 : 0.009;
      osc.frequency.value = frequency * ratio;
      amp.setValueAtTime(0, time);
      amp.linearRampToValueAtTime(peak, time + attack);
      if (voice === 'pad') amp.linearRampToValueAtTime(peak * 0.78, time + length * 0.7);
      amp.exponentialRampToValueAtTime(0.00001, end);
      amp.linearRampToValueAtTime(0, end + 0.01);
      osc.connect(envelope);
      osc.start(time);
      osc.stop(end + 0.02);
    }
  }

  function score(time) {
    const { bpm, melody, progression } = tracks[track];
    const beats = melody[0].length, slot = step % beats;
    const bar = Math.floor(step / beats) % melody.length;
    const chord = chords[progression[bar]];
    const duration = beats * 30 / bpm;
    const accent = (1 + 0.12 * Math.sin(bar * 1.4 + slot * 0.8)) * (bar === 15 ? 0.82 : 1);
    if (!slot) {
      [0, 2, 3].forEach((index, i) => note(music, 'pad', chord[index], time,
        duration * 1.38, (i ? 0.026 : 0.053) * accent, [0,-0.42,0.42][i]));
    }
    const lead = melody[bar][slot];
    const at = time + (slot % 2 ? 0.014 : 0) + 0.006 * Math.random();
    if (track === 'musicbox') {
      if (!slot) note(music, 'felt', chord[0] + 12, time, 1.9, 0.06, -0.2);
      if (slot === 2 || slot === 4) {
        for (const i of [2, slot === 2 ? 3 : 4]) note(music, 'bell', chord[i], at, 1.2, 0.022 * accent, -0.32);
      }
      if (lead) note(music, 'bell', lead, at, 2.1, 0.082 * accent, 0.16);
      if (bar % 4 === 3 && slot === 4) note(music, 'air', chord[2] + 24, at, 1.6, 0.022, 0.52);
    } else {
      const harp = track === 'harp';
      const pattern = harp ? [1,2,3,4,3,2,1,2] : [1,2,3,2,4,3,2,3];
      const index = pattern[harp && bar % 2 ? 7 - slot : slot];
      const voice = harp ? 'string' : 'felt';
      if (slot !== 7 || bar % 4 !== 3) {
        note(music, voice, chord[index], at, harp ? 2.6 : 2.1,
          (slot ? 0.033 : 0.052) * accent, harp ? (index - 2.5) * 0.27 : -0.25);
      }
      if (lead) note(music, voice, lead, at + 0.012, harp ? 3.5 : 2.9, 0.084 * accent, 0.19);
    }
    if (lead) {
      bumpPulse(track === 'musicbox' ? 0.55 : 0.48);
    } else if (!slot) {
      bumpPulse(0.28);
    }
    step = (step + 1) % (beats * melody.length);
    return 30 / bpm;
  }

  function schedule() {
    const now = ctx.currentTime;
    // Rebase after a long frame instead of firing overdue notes together.
    if (nextTime < now) nextTime = now + 0.015;
    while (nextTime < now + 0.16) nextTime += score(nextTime);
  }
  function stopMusic() {
    if (!music) return;
    clearInterval(timer);
    fade(music, 0, 0.25);
    music = null;
  }
  function sync() {
    if (!master) return;
    if (!enabled || document.hidden || ctx.state !== 'running') {
      stopMusic();
      fade(master, 0, 0.16);
    } else if (!music) {
      fade(master, 0.85, 0.35);
      music = gain(0, room);
      fade(music, 0.9, 1.25);
      nextTime = ctx.currentTime + 0.035;
      schedule();
      timer = setInterval(schedule, 55);
    }
  }
  function unlock() {
    if (!enabled || document.hidden) return;
    try {
      if (!ctx) init();
      if (!ctx) return;
      if (ctx.state !== 'running') {
        // Keep resume in the gesture call stack, including on older WebKit.
        const result = ctx.resume();
        if (result) result.then(sync, () => {});
      }
      sync();
    } catch {
      // A WebView may deny audio until a later user gesture.
    }
  }
  for (const event of ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click', 'WeixinJSBridgeReady']) {
    document.addEventListener(event, unlock, true);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sync();
    else if (ctx) unlock();
  });

  function setTrack(id) {
    if (!ids.includes(id)) return track;
    if (id !== track) {
      stopMusic();
      track = id;
      step = 0;
      sync();
    }
    const label = byId('bgmTrackLabel');
    if (label) label.textContent = tracks[id].title.split(' · ')[0];
    return track;
  }
  const nextTrack = () => setTrack(ids[(ids.indexOf(track) + 1) % ids.length]);
  byId('bgmTrackBtn')?.addEventListener('click', () => {
    nextTrack();
    window.StarlightEngine?.showToast('🎶 ' + tracks[track].title);
  });
  function setEnabled(value) {
    enabled = Boolean(value);
    const button = byId('soundBtn'), icon = byId('soundBtnIcon');
    button?.classList.toggle('is-active', enabled);
    button?.setAttribute('aria-pressed', String(enabled));
    if (icon) icon.textContent = enabled ? '🔊' : '🔇';
    if (enabled) unlock();
    else sync();
    return enabled;
  }

  function sweep(voice, pitches, interval, length, level, offset = 0, width = 0.45) {
    if (!sfx || !enabled || document.hidden || ctx.state !== 'running') return;
    const start = ctx.currentTime + 0.01 + offset;
    pitches.forEach((pitch, i) => {
      const progress = i / (pitches.length - 1);
      note(sfx, voice, pitch, start + i * interval, length,
        level * (1 - progress * 0.28), width * (2 * progress - 1));
    });
  }
  window.StarlightAudio = {
    unlock, setTrack, nextTrack, getTrack: () => track, getPulse,
    setEnabled, toggle: () => setEnabled(!enabled), isEnabled: () => enabled,
    playBloom() {
      bumpPulse(0.95);
      sweep('string', [48,55,60,64,67,72,76,79,84], 0.065, 2.2, 0.075);
      sweep('string', [57,62,67,69,74,79,81,86], 0.079, 1.8, 0.046, 0.095, -0.65);
      sweep('air', [91,88,96,93,100], 0.113, 1.3, 0.034, 0.38, 0.8);
    },
    playGather: () => sweep('bell', [84,79,76,72,67,60], 0.106, 2.3, 0.084, 0, -0.36),
    playGrab: () => sweep('bell', [76,83], 0.122, 1.65, 0.115, 0, 0.15),
    playRelease: () => sweep('air', [79,76,72,84], 0.095, 1.5, 0.065),
    playMorph: () => sweep('string', [62,69,76,81,79], 0.077, 1.65, 0.085)
  };
})();
