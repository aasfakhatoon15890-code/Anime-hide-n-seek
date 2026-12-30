window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Live Proximity Radar Tag in HUD (Zero extra buttons)
  const radarTag = document.createElement('div');
  radarTag.className = 'tag';
  radarTag.id = 'radarHud';
  radarTag.textContent = 'RADAR: SCAN...';
  radarTag.style.borderColor = '#38bdf8';
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(radarTag);

  // 2. 3D Sound Wave Rings & Anime Whistle Audio
  const whistleRings = [];

  function playWhistleFX(volume) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const t = ctx.currentTime;
      o.frequency.setValueAtTime(920, t);
      o.frequency.exponentialRampToValueAtTime(1480, t + 0.14);
      o.frequency.exponentialRampToValueAtTime(1120, t + 0.28);

      const v = Math.max(0.03, Math.min(0.18, volume || 0.12));
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.34);
    } catch (_) {}
  }

  function spawnWhistleWave(x, y, z, colorHex) {
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex || 0xf472b6,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.65, 20), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y + 1.4 + i * 0.45, z);
      scene.add(ring);
      whistleRings.push({ mesh: ring, mat, life: 28, delay: i * 5 });
    }
  }

  // 3. Online Whistle Sync (MQTT)
  const myWhistleId = 'wh_' + Math.random().toString(36).slice(2, 9);
  const WHISTLE_TOPIC = 'hamza_anime_prophunt_global_v1/whistle';
  let whistleClient = null;

  function initWhistleMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initWhistleMQTT, 1500);
      return;
    }
    whistleClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myWhistleId,
      clean: true
    });
    whistleClient.on('connect', () => {
      whistleClient.subscribe(WHISTLE_TOPIC);
    });
    whistleClient.on('message', (_t, payload) => {
      try {
        const d = JSON.parse(payload.toString());
        if (!d || d.id === myWhistleId) return;
        spawnWhistleWave(d.x, d.y || 0, d.z, 0x38bdf8);

        if (me && me.rig && me.rig.root) {
          const dist = Math.hypot(me.rig.root.position.x - d.x, me.rig.root.position.z - d.z);
          if (dist < 42) {
            playWhistleFX(0.16 * (1 - dist / 45));
          }
        }
      } catch (_) {}
    });
  }
  initWhistleMQTT();

  // 4. Auto-Whistle when Disguised as a Prop (Every 16s -> +10 Coins)
  setInterval(() => {
    if (window.GAME.blocked || !me || !me.alive || !me.rig || !me.rig.root) return;
    if (!window.GAME.currentProp || window.GAME.currentProp === 'human') return;

    const p = me.rig.root.position;
    spawnWhistleWave(p.x, p.y, p.z, 0xf472b6);
    playWhistleFX(0.14);

    if (whistleClient && whistleClient.connected) {
      whistleClient.publish(WHISTLE_TOPIC, JSON.stringify({
        id: myWhistleId,
        x: Number(p.x.toFixed(1)),
        y: Number(p.y.toFixed(1)),
        z: Number(p.z.toFixed(1))
      }));
    }

    if (window.GAME.profile) {
      window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 10;
      if (window.GAME.saveProfile) window.GAME.saveProfile();
      if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
    }

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = 'PROP WHISTLE! +10 COINS';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1500);
    }
  }, 16000);

  // 5. Update Radar Distance & Animate 3D Sound Waves
  setInterval(() => {
    if (window.GAME.blocked) return;

    // Animate whistle waves
    for (let i = whistleRings.length - 1; i >= 0; i--) {
      const w = whistleRings[i];
      if (w.delay > 0) {
        w.delay--;
        continue;
      }
      w.life--;
      w.mesh.scale.multiplyScalar(1.09);
      w.mesh.position.y += 0.06;
      w.mat.opacity = Math.max(0, (w.life / 28) * 0.9);
      if (w.life <= 0) {
        scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mat.dispose();
        whistleRings.splice(i, 1);
      }
    }

    // Update Seeker Proximity Radar
    if (!me || !me.alive || !me.rig || !me.rig.root) return;
    const mx = me.rig.root.position.x;
    const mz = me.rig.root.position.z;
    let nearest = Infinity;

    for (let i = 1; i < players.length; i++) {
      const p = players[i];
      if (!p.alive || !p.rig || !p.rig.root) continue;
      const d = Math.hypot(p.rig.root.position.x - mx, p.rig.root.position.z - mz);
      if (d < nearest) nearest = d;
    }

    if (nearest === Infinity) {
      radarTag.textContent = 'RADAR: CLEAR';
      radarTag.style.borderColor = '#64748b';
      radarTag.style.color = '#cbd5e1';
    } else {
      const m = Math.round(nearest);
      if (m <= 12) {
        radarTag.textContent = `RADAR: ${m}m (HOT!)`;
        radarTag.style.borderColor = '#ef4444';
        radarTag.style.color = '#fca5a5';
      } else if (m <= 28) {
        radarTag.textContent = `RADAR: ${m}m (NEAR)`;
        radarTag.style.borderColor = '#facc15';
        radarTag.style.color = '#fef08a';
      } else {
        radarTag.textContent = `RADAR: ${m}m`;
        radarTag.style.borderColor = '#38bdf8';
        radarTag.style.color = '#bae6fd';
      }
    }
  }, 55);

  // 6. Next-part loader hook (Part 33: Live Mini-Map Radar)
  const nextScript = document.createElement('script');
  nextScript.src = 'part33.js';
  document.body.appendChild(nextScript);
})();
