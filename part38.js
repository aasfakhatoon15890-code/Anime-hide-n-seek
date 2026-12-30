window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Build 3D Supply Crate + Parachute + Sky Beacon Beam
  const dropGroup = new THREE.Group();

  const crateMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.4,
    metalness: 0.35
  });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.5,
    side: THREE.DoubleSide
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), crateMat);
  const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 1.48), trimMat);
  const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.48, 1.48), trimMat);
  dropGroup.add(crate, band1, band2);

  // Parachute Canopy (hides once crate lands)
  const chuteGroup = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    chuteMat
  );
  canopy.position.y = 3.2;
  const cordMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([cx, cz]) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 5), cordMat);
    cord.position.set(cx * 1.4, 2.0, cz * 1.4);
    chuteGroup.add(cord);
  });
  chuteGroup.add(canopy);
  dropGroup.add(chuteGroup);

  // Tall Golden Sky Beacon Beam (Visible from across the map)
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.85, 55, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide
    })
  );
  beacon.position.y = 27.5;
  dropGroup.add(beacon);

  dropGroup.visible = false;
  scene.add(dropGroup);

  // Drop state
  const drop = {
    active: false,
    landed: false,
    x: 0,
    y: 42,
    z: 0,
    lifeTicks: 0
  };

  function playDropSound(isCollect) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = isCollect ? 'triangle' : 'sine';
      if (isCollect) {
        o.frequency.setValueAtTime(523, t);
        o.frequency.setValueAtTime(784, t + 0.08);
        o.frequency.setValueAtTime(1046, t + 0.16);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.38);
      } else {
        o.frequency.setValueAtTime(440, t);
        o.frequency.exponentialRampToValueAtTime(220, t + 0.28);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.34);
      }
    } catch (_) {}
  }

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 2400);
  }

  // 2. Spawn a New Supply Drop at a Clear Spot
  function spawnSupplyDrop() {
    if (window.GAME.blocked || drop.active) return;

    let sx = 0, sz = 0;
    for (let tries = 0; tries < 25; tries++) {
      const rx = (Math.random() - 0.5) * 68;
      const rz = (Math.random() - 0.5) * 68;
      if (!hitsBuilding || !hitsBuilding(rx, rz)) {
        sx = rx;
        sz = rz;
        break;
      }
    }

    drop.active = true;
    drop.landed = false;
    drop.x = sx;
    drop.y = 42;
    drop.z = sz;
    drop.lifeTicks = 700; // ~35 seconds before despawn

    dropGroup.position.set(sx, 42, sz);
    chuteGroup.visible = true;
    dropGroup.visible = true;
    playDropSound(false);
    showSub('SUPPLY DROP INCOMING! सुनहरी बीम ढूँढो');
  }

  // First drop after 12s, then every 45s
  setTimeout(() => {
    spawnSupplyDrop();
    setInterval(spawnSupplyDrop, 45000);
  }, 12000);

  // 3. Grant Random Mystery Reward on Pickup
  function claimSupplyDrop() {
    drop.active = false;
    dropGroup.visible = false;
    playDropSound(true);

    const roll = Math.random();
    let coins = 100;
    let msg = 'SUPPLY JACKPOT! +100 COINS';

    if (roll < 0.35) {
      coins = 50;
      if (me) me.hp = me.maxHp || 100;
      msg = 'SUPPLY DROP: FULL HP + 50 COINS!';
    } else if (roll < 0.7) {
      coins = 60;
      state.slashesLeft = state.maxSlashes || 10;
      state.reloading = false;
      const slashHud = document.getElementById('slashHud');
      if (slashHud) slashHud.textContent = `KATANA: ${state.slashesLeft} / ${state.maxSlashes || 10}`;
      msg = 'SUPPLY DROP: MAX AMMO + 60 COINS!';
    }

    if (window.GAME.profile) {
      window.GAME.profile.coins = (window.GAME.profile.coins || 0) + coins;
      if (window.GAME.saveProfile) window.GAME.saveProfile();
      if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
    }
    showSub(msg);
  }

  // 4. Animate Fall, Beacon Spin & Pickup Check
  setInterval(() => {
    if (window.GAME.blocked || !drop.active) return;

    beacon.rotation.y += 0.06;

    if (!drop.landed) {
      drop.y -= 0.42;
      dropGroup.position.y = drop.y;
      dropGroup.rotation.y += 0.03;
      if (drop.y <= 0.72) {
        drop.y = 0.72;
        dropGroup.position.y = 0.72;
        drop.landed = true;
        chuteGroup.visible = false;
      }
    } else {
      dropGroup.rotation.y += 0.04;
      drop.lifeTicks--;
      if (drop.lifeTicks <= 0) {
        drop.active = false;
        dropGroup.visible = false;
        return;
      }

      if (me && me.alive && me.rig && me.rig.root) {
        const p = me.rig.root.position;
        const d = Math.hypot(p.x - drop.x, p.z - drop.z);
        if (d < 2.2 && p.y < 2.4) {
          claimSupplyDrop();
        }
      }
    }
  }, 50);

  // 5. Next-part loader hook (Part 39: Anime Warp Portals across the Map)
  const nextScript = document.createElement('script');
  nextScript.src = 'part39.js';
  document.body.appendChild(nextScript);
})();
