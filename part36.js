window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Build 3D Neon Speed Boost Pads on Main Roads
  const boostPads = [];
  const padBaseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.5
  });
  const stripMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    side: THREE.DoubleSide
  });

  function createBoostPad(x, z, rotY) {
    if (hitsBuilding && hitsBuilding(x, z)) return;
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 3.8), padBaseMat);
    base.position.y = 0.06;
    g.add(base);

    const stripes = [];
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), stripMat.clone());
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(0, 0.14, i * 1.05);
      g.add(bar);
      stripes.push(bar);
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    boostPads.push({ group: g, stripes, x, z, cd: 0 });
  }

  // Place 6 boost pads along roads (clear of jump pads & ramps)
  const padLocations = [
    [0, -14, 0],
    [0, 14, Math.PI],
    [-14, 0, Math.PI / 2],
    [14, 0, -Math.PI / 2],
    [0, -40, 0],
    [0, 40, Math.PI]
  ];
  padLocations.forEach(([x, z, ry]) => createBoostPad(x, z, ry));

  // 2. Boost Audio FX
  function playBoostFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.28);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.34);
    } catch (_) {}
  }

  // 3. Nitro Boost State & 3D Neon Speed Trail
  let boostTicks = 0; // 4.5s at 40ms/tick ≈ 112 ticks
  const trailOrbs = [];
  const trailGeo = new THREE.OctahedronGeometry(0.26, 0);

  function spawnTrailOrb(x, y, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: Math.random() < 0.5 ? 0x22d3ee : 0xf472b6,
      transparent: true,
      opacity: 0.85
    });
    const m = new THREE.Mesh(trailGeo, mat);
    m.position.set(
      x + (Math.random() - 0.5) * 0.45,
      y + 0.7 + Math.random() * 0.8,
      z + (Math.random() - 0.5) * 0.45
    );
    scene.add(m);
    trailOrbs.push({ mesh: m, mat, life: 14 });
  }

  // 4. Boost Movement, Pad Detection & Trail Animation Loop
  let pulseTick = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    pulseTick++;

    // Animate pad stripes pulsing
    boostPads.forEach(p => {
      if (p.cd > 0) p.cd--;
      p.stripes.forEach((bar, idx) => {
        const active = ((Math.floor(pulseTick / 4) + idx) % 3) === 0;
        bar.material.color.setHex(active ? 0xfacc15 : 0x22d3ee);
      });

      if (me && me.alive && p.cd <= 0 && me.rig && me.rig.root) {
        const d = Math.hypot(me.rig.root.position.x - p.x, me.rig.root.position.z - p.z);
        if (d < 2.1 && me.rig.root.position.y < 1.2) {
          p.cd = 45;
          boostTicks = 112;
          playBoostFX();
          const subEl = document.getElementById('sub');
          if (subEl) {
            subEl.textContent = 'NITRO SPEED BOOST!';
            subEl.style.opacity = '1';
            setTimeout(() => { subEl.style.opacity = '0'; }, 1400);
          }
        }
      }
    });

    // Apply extra speed & spawn neon trail while boosted
    if (boostTicks > 0 && me && me.alive && me.rig && me.rig.root) {
      boostTicks--;
      if (Math.hypot(state.joyX || 0, state.joyY || 0) > 0.08) {
        const extra = 0.22;
        const fwdX = Math.sin(state.yaw), fwdZ = Math.cos(state.yaw);
        const rightX = Math.cos(state.yaw), rightZ = -Math.sin(state.yaw);
        const mx = (rightX * state.joyX - fwdX * state.joyY) * extra;
        const mz = (rightZ * state.joyX - fwdZ * state.joyY) * extra;

        const pos = me.rig.root.position;
        if (!hitsBuilding || !hitsBuilding(pos.x + mx, pos.z)) pos.x += mx;
        if (!hitsBuilding || !hitsBuilding(pos.x, pos.z + mz)) pos.z += mz;

        if (pulseTick % 2 === 0) {
          spawnTrailOrb(pos.x, pos.y, pos.z);
        }
      }
    }

    // Fade & clean up trail orbs
    for (let i = trailOrbs.length - 1; i >= 0; i--) {
      const o = trailOrbs[i];
      o.life--;
      o.mesh.scale.multiplyScalar(0.92);
      o.mesh.rotation.y += 0.25;
      o.mat.opacity = Math.max(0, (o.life / 14) * 0.85);
      if (o.life <= 0) {
        scene.remove(o.mesh);
        o.mat.dispose();
        trailOrbs.splice(i, 1);
      }
    }
  }, 40);

  // 5. Next-part loader hook (Part 37: Medkits & Energy Shield Pickups)
  const nextScript = document.createElement('script');
  nextScript.src = 'part37.js';
  document.body.appendChild(nextScript);
})();
