window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const camera = window.GAME.camera;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || !camera || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Floating 3D HP Bars above other players
  const hpBars = [];
  players.forEach((p, idx) => {
    if (idx === 0 || !p.rig || !p.rig.root) return;
    const g = new THREE.Group();
    g.position.set(0, 2.85, 0);

    const bg = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.15, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    const fill = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.1, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    g.add(bg, fill);
    p.rig.root.add(g);
    hpBars.push({ player: p, group: g, fill });
  });

  // 2. Floating Power-Up Crystals (Instant Katana Refill)
  const crystals = [];
  const cryGeo = new THREE.OctahedronGeometry(0.45, 0);

  function spawnCrystal() {
    let x = 0, z = 0, ok = false;
    for (let t = 0; t < 20; t++) {
      x = (Math.random() - 0.5) * 100;
      z = (Math.random() - 0.5) * 100;
      if (!hitsBuilding || !hitsBuilding(x, z)) { ok = true; break; }
    }
    if (!ok) return;
    const m = new THREE.Mesh(
      cryGeo,
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.6,
        roughness: 0.25
      })
    );
    m.position.set(x, 1.35, z);
    scene.add(m);
    crystals.push({ mesh: m, active: true, respawn: 0 });
  }

  for (let i = 0; i < 8; i++) spawnCrystal();

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(660, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.22);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.3);
    } catch (_) {}
  }

  // 3. Anime ULT Button (Shockwave Attack)
  const ultBtn = document.createElement('button');
  ultBtn.id = 'ultBtn';
  ultBtn.innerHTML = 'ULT<br><span style="font-size:9px;">WAVE</span>';
  ultBtn.style.cssText =
    'position:fixed;bottom:34px;right:132px;width:68px;height:68px;border-radius:50%;' +
    'border:3px solid #38bdf8;background:radial-gradient(circle at 30% 30%, #7c3aed, #1e1b4b);' +
    'color:#fff;font-weight:900;font-size:12px;z-index:30;' +
    'box-shadow:0 6px 18px rgba(56,189,248,0.45);';
  document.body.appendChild(ultBtn);

  let ultReady = true;
  const waves = [];

  ultBtn.addEventListener('pointerdown', () => {
    if (!me || !me.alive || !ultReady || window.GAME.blocked) return;

    ultReady = false;
    ultBtn.style.opacity = '0.5';
    ultBtn.innerHTML = '15s';

    // Expanding 3D Shockwave Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.5, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(me.rig.root.position.x, 0.35, me.rig.root.position.z);
    scene.add(ring);
    waves.push({ mesh: ring, scale: 1, life: 22 });

    playChime();
    me.leapVy = 0.36;

    // Damage & push back nearby enemies
    players.forEach((p, idx) => {
      if (idx === 0 || !p.alive || !p.rig || !p.rig.root) return;
      const dx = p.rig.root.position.x - me.rig.root.position.x;
      const dz = p.rig.root.position.z - me.rig.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 11) {
        p.hp = Math.max(5, p.hp - 45);
        p.fleeTimer = 220;
        p.dir = Math.atan2(dz, dx);
      }
    });

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = '必殺技・衝撃波！(Hissatsu Waza!)';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 2200);
    }

    let cd = 15;
    const cdTimer = setInterval(() => {
      cd--;
      if (cd <= 0) {
        clearInterval(cdTimer);
        ultReady = true;
        ultBtn.style.opacity = '1';
        ultBtn.innerHTML = 'ULT<br><span style="font-size:9px;">WAVE</span>';
      } else {
        ultBtn.innerHTML = cd + 's';
      }
    }, 1000);
  });

  // 4. Main Update Loop (HP Bars, Crystals, Shockwaves)
  let t = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    t += 0.12;

    // Update HP bars
    hpBars.forEach(h => {
      h.group.visible = h.player.alive;
      if (!h.player.alive) return;
      const ratio = Math.max(0.01, Math.min(1, h.player.hp / 100));
      h.fill.scale.x = ratio;
      h.fill.material.color.setHex(ratio > 0.5 ? 0x22c55e : ratio > 0.25 ? 0xfacc15 : 0xef4444);
      h.group.lookAt(camera.position);
    });

    // Update Crystals
    crystals.forEach(c => {
      if (!c.active) {
        c.respawn--;
        if (c.respawn <= 0) {
          c.active = true;
          c.mesh.visible = true;
        }
        return;
      }
      c.mesh.rotation.y += 0.1;
      c.mesh.position.y = 1.35 + Math.sin(t) * 0.22;

      if (me && me.alive && me.rig && me.rig.root) {
        const d = Math.hypot(
          c.mesh.position.x - me.rig.root.position.x,
          c.mesh.position.z - me.rig.root.position.z
        );
        if (d < 2.2) {
          c.active = false;
          c.mesh.visible = false;
          c.respawn = 160;
          state.slashesLeft = 10;
          state.reloading = false;
          const slashHud = document.getElementById('slashHud');
          if (slashHud) slashHud.textContent = 'KATANA: 10 / 10';
          playChime();
        }
      }
    });

    // Animate Shockwave Rings
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.life--;
      w.scale += 0.65;
      w.mesh.scale.set(w.scale, w.scale, 1);
      w.mesh.material.opacity = Math.max(0, (w.life / 22) * 0.9);
      if (w.life <= 0) {
        scene.remove(w.mesh);
        waves.splice(i, 1);
      }
    }
  }, 60);

  // 5. Next-part loader hook (future part11.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part11.js';
  document.body.appendChild(nextScript);
})();
