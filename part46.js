window.GAME = window.GAME || {};

(function () {
  const BGM_KEY = 'anime_prophunt_bgm_mode';
  const MODES = ['OFF', 'CYBER', 'PHONK'];
  let modeIdx = MODES.indexOf(localStorage.getItem(BGM_KEY) || 'CYBER');
  if (modeIdx < 0) modeIdx = 1;

  let audioCtx = null;
  let noiseBuf = null;
  let step = 0;
  let timer = null;
  let userUnlocked = false;

  // 1. Initialize Shared Web Audio Context Safely
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();

      // Reusable short white-noise buffer for crisp hi-hats
      noiseBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.06), audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // 2. Lightweight Synth Instruments
  function playKick(t, gainVal) {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(135, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.11);
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t);
    o.stop(t + 0.14);
  }

  function playHat(t, gainVal) {
    if (!noiseBuf) return;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, t);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(audioCtx.destination);
    src.start(t);
    src.stop(t + 0.05);
  }

  function playNote(freq, t, dur, type, gainVal, cutoff) {
    if (!freq) return;
    const o = audioCtx.createOscillator();
    const f = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff || 1600, t);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    o.connect(f);
    f.connect(g);
    g.connect(audioCtx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // 3. 16-Step Sequencer Patterns (Anime Cyber-Synth & Dark Phonk)
  const CYBER_BASS = [110, 0, 110, 110, 87.3, 0, 87.3, 0, 98, 0, 98, 98, 82.4, 0, 98, 0];
  const CYBER_LEAD = [440, 0, 523.2, 659.2, 0, 523.2, 587.3, 0, 392, 0, 493.8, 587.3, 659.2, 0, 523.2, 440];

  const PHONK_BASS = [65.4, 0, 65.4, 0, 65.4, 0, 77.8, 0, 58.3, 0, 58.3, 0, 73.4, 0, 65.4, 0];
  const PHONK_COWBELL = [523.2, 0, 622.2, 0, 523.2, 698.5, 0, 622.2, 523.2, 0, 622.2, 0, 784, 0, 622.2, 0];

  function tickMusic() {
    if (document.hidden || MODES[modeIdx] === 'OFF' || !userUnlocked) return;
    if (!ensureAudio() || audioCtx.state !== 'running') return;

    const t = audioCtx.currentTime;
    const s = step % 16;
    const mode = MODES[modeIdx];

    if (mode === 'CYBER') {
      if (s % 4 === 0) playKick(t, 0.14);
      if (s % 2 === 1) playHat(t, 0.028);
      if (CYBER_BASS[s]) playNote(CYBER_BASS[s], t, 0.16, 'sawtooth', 0.048, 520);
      if (CYBER_LEAD[s]) playNote(CYBER_LEAD[s], t, 0.18, 'triangle', 0.04, 2400);
    } else if (mode === 'PHONK') {
      if (s === 0 || s === 6 || s === 10) playKick(t, 0.18);
      if (s % 2 === 0) playHat(t, 0.032);
      if (PHONK_BASS[s]) playNote(PHONK_BASS[s], t, 0.22, 'sawtooth', 0.065, 360);
      if (PHONK_COWBELL[s]) playNote(PHONK_COWBELL[s], t, 0.12, 'square', 0.032, 1800);
    }

    step++;
  }

  function startLoop() {
    if (timer) return;
    timer = setInterval(tickMusic, 145);
  }

  // 4. Compact Top-Right Pill (Next to Mini-Map, Zero Overlap) + Lobby Toggle
  const hudBgmBtn = document.createElement('button');
  hudBgmBtn.id = 'bgmToggleBtn';
  hudBgmBtn.style.cssText =
    'position:fixed;top:14px;right:116px;padding:6px 10px;border-radius:999px;' +
    'border:1px solid #38bdf8;background:rgba(15,23,42,0.88);color:#bae6fd;' +
    'font-weight:900;font-size:10px;z-index:43;font-family:system-ui,sans-serif;';
  document.body.appendChild(hudBgmBtn);

  let lobbyBgmBtn = null;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (extraArea) {
    lobbyBgmBtn = document.createElement('button');
    lobbyBgmBtn.id = 'lobbyBgmBtn';
    lobbyBgmBtn.style.cssText =
      'padding:10px 20px;border-radius:999px;border:2px solid #a855f7;' +
      'background:rgba(15,23,42,0.9);color:#e9d5ff;font-weight:900;font-size:13px;';
    extraArea.appendChild(lobbyBgmBtn);
  }

  function updateUI() {
    const mode = MODES[modeIdx];
    const active = mode !== 'OFF';
    hudBgmBtn.textContent = active ? `♪ ${mode}` : '♪ OFF';
    hudBgmBtn.style.borderColor = mode === 'PHONK' ? '#f43f5e' : active ? '#38bdf8' : '#64748b';
    hudBgmBtn.style.color = mode === 'PHONK' ? '#fecdd3' : active ? '#bae6fd' : '#94a3b8';

    if (lobbyBgmBtn) {
      lobbyBgmBtn.textContent = `BGM: ${mode}`;
      lobbyBgmBtn.style.borderColor = mode === 'PHONK' ? '#f43f5e' : active ? '#a855f7' : '#64748b';
    }
  }

  function cycleMode(e) {
    if (e) e.stopPropagation();
    userUnlocked = true;
    ensureAudio();
    modeIdx = (modeIdx + 1) % MODES.length;
    try { localStorage.setItem(BGM_KEY, MODES[modeIdx]); } catch (_) {}
    updateUI();
    startLoop();
  }

  hudBgmBtn.addEventListener('pointerdown', cycleMode);
  if (lobbyBgmBtn) lobbyBgmBtn.addEventListener('click', cycleMode);

  // Unlock BGM cleanly on first user tap anywhere if mode is ON
  function unlockOnFirstTap() {
    if (userUnlocked) return;
    userUnlocked = true;
    if (MODES[modeIdx] !== 'OFF') {
      ensureAudio();
      startLoop();
    }
  }
  window.addEventListener('pointerdown', unlockOnFirstTap, { once: true });
  window.addEventListener('keydown', unlockOnFirstTap, { once: true });

  // Pause audio context when browser tab is minimized
  document.addEventListener('visibilitychange', () => {
    if (!audioCtx) return;
    if (document.hidden) audioCtx.suspend().catch(() => {});
    else if (MODES[modeIdx] !== 'OFF' && userUnlocked) audioCtx.resume().catch(() => {});
  });

  updateUI();

  // 5. Next-part loader hook (Part 47: Anime XP Level & Rank Badge System)
  const nextScript = document.createElement('script');
  nextScript.src = 'part47.js';
  document.body.appendChild(nextScript);
})();
