window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Japanese Vending Machines along streets
  function createVendingMachine(x, z, rotY, color) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.4, 0.9),
      new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
    );
    body.position.y = 1.2;

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    screen.position.set(0, 1.55, 0.45);

    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.35, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    slot.position.set(0, 0.5, 0.45);

    g.add(body, screen, slot);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }

  const vmSpots = [
    [-12, -33, 0, 0xdc2626], [12, -33, 0, 0x2563eb],
    [-12, 33, Math.PI, 0x2563eb], [12, 33, Math.PI, 0xdc2626],
    [-33, -12, Math.PI / 2, 0xea580c], [33, 12, -Math.PI / 2, 0x16a34a]
  ];
  vmSpots.forEach(([x, z, ry, col]) => {
    if (!hitsBuilding || !hitsBuilding(x, z)) createVendingMachine(x, z, ry, col);
  });

  // 2. Street Park Benches
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  function createBench(x, z, rotY) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.7), woodMat);
    seat.position.y = 0.55;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.12), woodMat);
    back.position.set(0, 0.9, -0.32);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.6), ironMat);
    legL.position.set(-0.9, 0.27, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.6), ironMat);
    legR.position.set(0.9, 0.27, 0);
    g.add(seat, back, legL, legR);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }

  const benchSpots = [
    [-16, -9, 0], [16, -9, 0], [-16, 9, Math.PI], [16, 9, Math.PI]
  ];
  benchSpots.forEach(([x, z, ry]) => {
    if (!hitsBuilding || !hitsBuilding(x, z)) createBench(x, z, ry);
  });

  // 3. Anime Teleport / Flash Step Button (Above SMOKE button)
  const tpBtn = document.createElement('button');
  tpBtn.id = 'tpBtn';
  tpBtn.textContent = 'TP';
  tpBtn.style.cssText =
    'position:fixed;bottom:212px;right:132px;width:68px;height:40px;border-radius:999px;' +
    'border:2px solid #c084fc;background:rgba(59,7,100,0.92);color:#f3e8ff;' +
    'font-weight:900;font-size:12px;z-index:30;';
  document.body.appendChild(tpBtn);

  let tpReady = true;
  const tpRings = [];

  function playTeleportFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(1200, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.18);
      g.gain.setValueAtTime(0.16, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.22);
    } catch (_) {}
  }

  function spawnTPRing(x, z, color) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 1.1, z);
    scene.add(ring);
    tpRings.push({ mesh: ring, life: 18 });
  }

  tpBtn.addEventListener('pointerdown', () => {
    if (!me || !me.alive || !tpReady || window.GAME.blocked) return;

    tpReady = false;
    tpBtn.style.opacity = '0.5';
    tpBtn.textContent = 'CD...';

    const startX = me.rig.root.position.x;
    const startZ = me.rig.root.position.z;
    spawnTPRing(startX, startZ, 0xc084fc);

    const fx = Math.sin(state.yaw), fz = Math.cos(state.yaw);
    let finalX = startX, finalZ = startZ;
    for (let dist = 1; dist <= 14; dist++) {
      const nx = startX + fx * dist;
      const nz = startZ + fz * dist;
      if (hitsBuilding && hitsBuilding(nx, nz)) break;
      finalX = nx;
      finalZ = nz;
    }

    me.rig.root.position.x = finalX;
    me.rig.root.position.z = finalZ;
    spawnTPRing(finalX, finalZ, 0x38bdf8);
    playTeleportFX();

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = '瞬身の術！(Shunshin no Jutsu!)';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1600);
    }

    setTimeout(() => {
      tpReady = true;
      tpBtn.style.opacity = '1';
      tpBtn.textContent = 'TP';
    }, 5500);
  });

  // 4. Animate Teleport Rings
  setInterval(() => {
    if (window.GAME.blocked) return;
    for (let i = tpRings.length - 1; i >= 0; i--) {
      const r = tpRings[i];
      r.life--;
      r.mesh.scale.multiplyScalar(1.08);
      r.mesh.position.y += 0.08;
      r.mesh.material.opacity = Math.max(0, (r.life / 18) * 0.9);
      if (r.life <= 0) {
        scene.remove(r.mesh);
        tpRings.splice(i, 1);
      }
    }
  }, 45);

  // 5. Next-part loader hook (future part14.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part14.js';
  document.body.appendChild(nextScript);
})();
