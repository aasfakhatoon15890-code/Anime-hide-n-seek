window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  if (!me || !me.rig || !me.rig.root) return;

  let ultCharge = 40; // Starts at 40% so players can test quickly
  const activeNovas = [];

  // 1. Compact ULT Button (Top-Right, cleanly below BGM pill)
  const ultBtn = document.createElement('button');
  ultBtn.id = 'ultNovaBtn';
  ultBtn.textContent = 'ULT 40%';
  ultBtn.style.cssText =
    'position:fixed;top:46px;right:116px;padding:6px 11px;border-radius:999px;' +
    'border:1px solid #a855f7;background:rgba(15,23,42,0.9);color:#e9d5ff;' +
    'font-weight:900;font-size:10px;z-index:43;font-family:system-ui,sans-serif;' +
    'transition:transform 0.15s,box-shadow 0.2s;';
  document.body.appendChild(ultBtn);

  // Domain Flash Overlay
  const novaFlash = document.createElement('div');
  novaFlash.style.cssText =
    'position:fixed;inset:0;background:radial-gradient(circle,rgba(192,132,252,0.55),rgba(15,23,42,0.75));' +
    'opacity:0;pointer-events:none;z-index:29;transition:opacity 0.22s ease-out;';
  document.body.appendChild(novaFlash);

  function updateUltUI() {
    const pct = Math.min(100, Math.floor(ultCharge));
    if (pct >= 100) {
      ultBtn.textContent = '⚡ DOMAIN NOVA!';
      ultBtn.style.background = 'linear-gradient(135deg,#7c3aed,#db2777)';
      ultBtn.style.borderColor = '#facc15';
      ultBtn.style.color = '#fef08a';
      ultBtn.style.boxShadow = '0 0 14px rgba(219,39,119,0.85)';
    } else {
      ultBtn.textContent = `ULT ${pct}%`;
      ultBtn.style.background = 'rgba(15,23,42,0.9)';
      ultBtn.style.borderColor = '#a855f7';
      ultBtn.style.color = '#e9d5ff';
      ultBtn.style.boxShadow = 'none';
    }
  }

  // 2. Epic Anime Domain Expansion Bass-Drop Audio FX
  function playDomainAudio() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;

      // Deep sub-bass drop
      const o1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(190, t);
      o1.frequency.exponentialRampToValueAtTime(36, t + 0.55);
      g1.gain.setValueAtTime(0.22, t);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      o1.connect(g1);
      g1.connect(ctx.destination);
      o1.start(t);
      o1.stop(t + 0.65);

      // High anime shimmer chime
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(880, t);
      o2.frequency.exponentialRampToValueAtTime(1760, t + 0.25);
      g2.gain.setValueAtTime(0.12, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o2.connect(g2);
      g2.connect(ctx.destination);
      o2.start(t);
      o2.stop(t + 0.38);
    } catch (_) {}
  }

  // 3. Spawn 3D Domain Nova Dome & Dual Shockwave Rings
  function spawnDomainNova(x, y, z, colorHex) {
    const mainColor = colorHex || 0xa855f7;
    const domeGeo = new THREE.SphereGeometry(1.2, 18, 14);
    const domeMat = new THREE.MeshBasicMaterial({
      color: mainColor,
      transparent: true,
      opacity: 0.42,
      wireframe: true
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.set(x, y + 1.0, z);
    scene.add(dome);

    const ringGeo = new THREE.RingGeometry(0.9, 1.45, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.25, z);
    scene.add(ring);

    const innerRingGeo = new THREE.TorusGeometry(1.0, 0.14, 8, 24);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.85
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.set(x, y + 1.4, z);
    scene.add(innerRing);

    activeNovas.push({
      dome, domeGeo, domeMat,
      ring, ringGeo, ringMat,
      innerRing, innerRingGeo, innerRingMat,
      life: 26
    });
  }

  // 4. Online MQTT Sync for Domain Nova Visuals
  const myUltId = 'ult_' + Math.random().toString(36).slice(2, 9);
  const ULT_TOPIC = 'hamza_anime_prophunt_global_v1/ultimate';
  let ultClient = null;

  function initUltMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initUltMQTT, 1500);
      return;
    }
    ultClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myUltId,
      clean: true
    });
    ultClient.on('connect', () => {
      ultClient.subscribe(ULT_TOPIC);
    });
    ultClient.on('message', (_t, payload) => {
      try {
        const d = JSON.parse(payload.toString());
        if (!d || d.id === myUltId) return;
        spawnDomainNova(d.x, d.y || 0, d.z, 0xf43f5e);
      } catch (_) {}
    });
  }
  initUltMQTT();

  // 5. Cast Local DOMAIN NOVA (AoE Damage + Knockback + Rewards)
  function castDomainNova() {
    if (window.GAME.blocked || !me.alive || ultCharge < 100) return;
    ultCharge = 0;
    updateUltUI();

    const pos = me.rig.root.position;
    spawnDomainNova(pos.x, pos.y, pos.z, 0xa855f7);
    playDomainAudio();

    // Screen flash & micro camera shake
    novaFlash.style.opacity = '0.75';
    setTimeout(() => { novaFlash.style.opacity = '0'; }, 240);
    const canvas = document.querySelector('canvas');
    if (canvas) {
      canvas.style.transform = 'translate(5px,-5px)';
      setTimeout(() => { canvas.style.transform = 'translate(-5px,4px)'; }, 60);
      setTimeout(() => { canvas.style.transform = 'translate(0px,0px)'; }, 130);
    }

    // Broadcast to online players
    if (ultClient && ultClient.connected) {
      ultClient.publish(ULT_TOPIC, JSON.stringify({
        id: myUltId,
        x: Number(pos.x.toFixed(1)),
        y: Number(pos.y.toFixed(1)),
        z: Number(pos.z.toFixed(1))
      }));
    }

    // Apply AoE damage (16m radius) & safe knockback to nearby enemies
    let hits = 0;
    for (let i = 1; i < players.length; i++) {
      const p = players[i];
      if (!p.alive || !p.rig || !p.rig.root) continue;
      const dx = p.rig.root.position.x - pos.x;
      const dz = p.rig.root.position.z - pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 16) {
        hits++;
        const dmg = 85;
        if (typeof p.hp === 'number') {
          p.hp = Math.max(0, p.hp - dmg);
        }

        // Knockback away from player without clipping into buildings
        const nx = dist > 0.1 ? dx / dist : 1;
        const nz = dist > 0.1 ? dz / dist : 0;
        const targetX = p.rig.root.position.x + nx * 5.5;
        const targetZ = p.rig.root.position.z + nz * 5.5;
        if (!hitsBuilding || !hitsBuilding(targetX, p.rig.root.position.z)) {
          p.rig.root.position.x = targetX;
        }
        if (!hitsBuilding || !hitsBuilding(p.rig.root.position.x, targetZ)) {
          p.rig.root.position.z = targetZ;
        }

        if (window.GAME.spawnHitFX) {
          window.GAME.spawnHitFX(p.rig.root.position.x, p.rig.root.position.y + 1.5, p.rig.root.position.z, dmg, true);
        }
      }
    }

    if (hits > 0) {
      const bonus = hits * 20;
      if (window.GAME.profile) {
        window.GAME.profile.coins = (window.GAME.profile.coins || 0) + bonus;
        if (window.GAME.saveProfile) window.GAME.saveProfile();
        if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
      }
      if (window.GAME.addXP) window.GAME.addXP(hits * 30);
    }

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = hits > 0
        ? `DOMAIN NOVA! ${hits} HIT (+${hits * 20} COINS)`
        : 'DOMAIN NOVA UNLEASHED!';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1800);
    }
  }

  ultBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    castDomainNova();
  });
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'q' || e.key === 'Q') && !e.repeat) castDomainNova();
  });

  // Gain extra charge on every SLASH / SHOOT
  const slashBtn = document.getElementById('slashBtn');
  if (slashBtn) {
    slashBtn.addEventListener('pointerdown', () => {
      if (!window.GAME.blocked && me.alive && ultCharge < 100) {
        ultCharge = Math.min(100, ultCharge + 5);
        updateUltUI();
      }
    });
  }

  // 6. Passive Charge (+4%/sec) + Bonus Charge on KO (+25%)
  function getScoreKO() {
    const scoreHud = document.getElementById('scoreHud');
    if (!scoreHud) return 0;
    const m = scoreHud.textContent.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }
  let lastKO = getScoreKO();

  setInterval(() => {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby || !me.alive) return;

    const curKO = getScoreKO();
    if (curKO > lastKO) {
      ultCharge = Math.min(100, ultCharge + (curKO - lastKO) * 25);
      lastKO = curKO;
    } else if (ultCharge < 100) {
      ultCharge = Math.min(100, ultCharge + 4);
    }
    updateUltUI();
  }, 1000);

  // 7. Animate Active 3D Domain Novas & Dispose Cleanly
  setInterval(() => {
    if (window.GAME.blocked || activeNovas.length === 0) return;

    for (let i = activeNovas.length - 1; i >= 0; i--) {
      const n = activeNovas[i];
      n.life--;
      const progress = 1 - n.life / 26;
      const scale = 1 + progress * 12.5;

      n.dome.scale.
      
