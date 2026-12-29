window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Lightweight 3D Rain Particles around Player
  const RAIN_COUNT = 320;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN_COUNT * 3);

  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 70;
    rainPos[i * 3 + 1] = Math.random() * 26 + 2;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));

  const rainMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.72
  });
  const rainSystem = new THREE.Points(rainGeo, rainMat);
  rainSystem.visible = false;
  scene.add(rainSystem);

  // 2. Lightning Screen Flash Overlay (No clicks blocked)
  const flashEl = document.createElement('div');
  flashEl.id = 'lightningFlash';
  flashEl.style.cssText =
    'position:fixed;inset:0;background:#e0f2fe;opacity:0;pointer-events:none;' +
    'z-index:25;transition:opacity 0.08s ease-out;';
  document.body.appendChild(flashEl);

  function playThunderFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const bufferSize = ctx.sampleRate * 0.6;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.58);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (_) {}
  }

  function triggerLightning() {
    if (window.GAME.blocked) return;
    flashEl.style.opacity = '0.42';
    setTimeout(() => { flashEl.style.opacity = '0'; }, 90);
    setTimeout(() => {
      flashEl.style.opacity = '0.28';
      setTimeout(() => { flashEl.style.opacity = '0'; }, 110);
    }, 150);
    playThunderFX();
  }

  // 3. Automatic Weather Cycle: 0 = Clear, 1 = Rain, 2 = Storm
  let weatherMode = 0;
  const WEATHER_NAMES = ['CLEAR SKY', 'ANIME RAIN', 'THUNDER STORM'];

  function showWeatherAlert(label) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = `WEATHER: ${label}`;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 2000);
  }

  function setWeather(mode) {
    weatherMode = mode;
    rainSystem.visible = mode > 0;
    rainMat.opacity = mode === 2 ? 0.88 : 0.65;
    if (scene.fog) {
      scene.fog.near = mode === 2 ? 18 : mode === 1 ? 26 : 36;
      scene.fog.far = mode === 2 ? 72 : mode === 1 ? 95 : 120;
    }
    showWeatherAlert(WEATHER_NAMES[mode]);
    if (mode === 2) triggerLightning();
  }

  // Start first rain after 18s, then cycle every 40s
  setTimeout(() => {
    setWeather(1);
    setInterval(() => {
      if (window.GAME.blocked) return;
      setWeather((weatherMode + 1) % 3);
    }, 40000);
  }, 18000);

  // 4. Rain Animation & Random Storm Lightning
  let tick = 0;
  setInterval(() => {
    if (window.GAME.blocked || weatherMode === 0) return;
    tick++;

    const me = state.players && state.players[0];
    const px = (me && me.rig && me.rig.root) ? me.rig.root.position.x : 0;
    const pz = (me && me.rig && me.rig.root) ? me.rig.root.position.z : 0;

    const posArr = rainGeo.attributes.position.array;
    const fallSpeed = weatherMode === 2 ? 1.15 : 0.78;

    for (let i = 0; i < RAIN_COUNT; i++) {
      posArr[i * 3 + 1] -= fallSpeed;
      if (posArr[i * 3 + 1] < 0.2) {
        posArr[i * 3] = px + (Math.random() - 0.5) * 65;
        posArr[i * 3 + 1] = 22 + Math.random() * 8;
        posArr[i * 3 + 2] = pz + (Math.random() - 0.5) * 65;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;

    if (weatherMode === 2 && tick % 110 === 0 && Math.random() < 0.65) {
      triggerLightning();
    }
  }, 45);

  // 5. Next-part loader hook (Part 27: Glowing Street Lamps & Footstep Dust)
  const nextScript = document.createElement('script');
  nextScript.src = 'part27.js';
  document.body.appendChild(nextScript);
})();
