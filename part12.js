window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Coin Counter in HUD
  let coinCount = 0;
  const coinTag = document.createElement('div');
  coinTag.className = 'tag';
  coinTag.id = 'coinHud';
  coinTag.textContent = 'COINS: 0';
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(coinTag);

  function playCoinFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(987, ctx.currentTime);
      o.frequency.setValueAtTime(1318, ctx.currentTime + 0.08);
      g.gain.setValueAtTime(0.16, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.26);
    } catch (_) {}
  }

  // 2. Spinning Gold Anime Coins
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.45,
    metalness: 0.7,
    roughness: 0.25
  });

  for (let i = 0; i < 16; i++) {
    let x = 0, z = 0, ok = false;
    for (let t = 0; t < 20; t++) {
      x = (Math.random() - 0.5) * 110;
      z = (Math.random() - 0.5) * 110;
      if (!hitsBuilding || !hitsBuilding(x, z)) { ok = true; break; }
    }
    if (!ok) continue;
    const c = new THREE.Mesh(coinGeo, coinMat);
    c.rotation.z = Math.PI / 2;
    c.position.set(x, 1.15, z);
    scene.add(c);
    coins.push({ mesh: c, active: true, respawn: 0 });
  }

  // 3. Glowing Anime Neon Signs on Buildings
  const neonColors = [0xf43f5e, 0x38bdf8, 0xa855f7, 0x4ade80, 0xfacc15];
  const neonCoords = [
    [-34, 8, -44, 0], [34, 9, -44, 0], [-34, 7, 44, 0], [34, 8, 44, 0],
    [-44, 8, -34, Math.PI / 2], [44, 9, -34, Math.PI / 2],
    [-44, 7, 34, Math.PI / 2], [44, 8, 34, Math.PI / 2]
  ];
  const neons = [];
  neonCoords.forEach(([x, y, z, ry], idx) => {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.8, 0.25),
      new THREE.MeshBasicMaterial({ color: neonColors[idx % neonColors.length] })
    );
    sign.position.set(x, y, z);
    sign.rotation.y = ry;
    scene.add(sign);
    neons.push(sign);
  });

  // 4. Ninja SMOKE Bomb Button (Above KUNAI button)
  const smokeBtn = document.createElement('button');
  smokeBtn.id = 'smokeBtn';
  smokeBtn.textContent = 'SMOKE';
  smokeBtn.style.cssText =
    'position:fixed;bottom:162px;right:132px;width:68px;height:40px;border-radius:999px;' +
    'border:2px solid #94a3b8;background:rgba(30,41,59,0.92);color:#f1f5f9;' +
    'font-weight:900;font-size:11px;z-index:30;';
  document.body.appendChild(smokeBtn);

  let smokeReady = true;
  const smokePuffs = [];

  smokeBtn.addEventListener('pointerdown', () => {
    if (!me || !me.alive || !smokeReady || window.GAME.blocked) return;

    smokeReady = false;
    smokeBtn.style.opacity = '0.5';
    smokeBtn.textContent = 'CD...';

    const base = me.rig.root.position;
    for (let i = 0; i < 14; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.9 + Math.random() * 0.7, 8, 8),
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0xe2e8f0 : 0x94a3b8,
          transparent: true,
          opacity: 0.78
        })
      );
      puff.position.set(
        base.x + (Math.random() - 0.5) * 4.2,
        0.9 + Math.random() * 1.8,
        base.z + (Math.random() - 0.5) * 4.2
      );
      scene.add(puff);
      smokePuffs.push({ mesh: puff, life: 75, grow: 1.015 });
    }

    setTimeout(() => {
      smokeReady = true;
      smokeBtn.style.opacity = '1';
      smokeBtn.textContent = 'SMOKE';
    }, 8000);
  });

  // 5. Update Coins, Smoke Clouds & Neon Blink
  let tick = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    tick++;

    // Spin & collect coins
    coins.forEach(c => {
      if (!c.active) {
        c.respawn--;
        if (c.respawn <= 0) { c.active = true; c.mesh.visible = true; }
        return;
      }
      c.mesh.rotation.y += 0.12;
      if (me && me.alive && me.rig && me.rig.root) {
        const d = Math.hypot(
          c.mesh.position.x - me.rig.root.position.x,
          c.mesh.position.z - me.rig.root.position.z
        );
        if (d < 2.0) {
          c.active = false;
          c.mesh.visible = false;
          c.respawn = 200;
          coinCount += 10;
          coinTag.textContent = `COINS: ${coinCount}`;
          playCoinFX();
        }
      }
    });

    // Expand & fade smoke puffs
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const s = smokePuffs[i];
      s.life--;
      s.mesh.scale.multiplyScalar(s.grow);
      s.mesh.position.y += 0.025;
      s.mesh.material.opacity = Math.max(0, (s.life / 75) * 0.78);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        smokePuffs.splice(i, 1);
      }
    }

    // Subtle neon pulse
    if (tick % 12 === 0) {
      const idx = Math.floor(Math.random() * neons.length);
      neons[idx].visible = !neons[idx].visible;
      setTimeout(() => { neons[idx].visible = true; }, 160);
    }
  }, 60);

  // 6. Next-part loader hook (future part13.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part13.js';
  document.body.appendChild(nextScript);
})();

