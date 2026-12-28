window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Japanese Street Banners (Nobori Flags)
  const flags = [];
  const flagColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899];
  const flagCoords = [
    [-10, -20], [10, -20], [-10, 20], [10, 20],
    [-20, -10], [20, -10], [-20, 10], [20, 10]
  ];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  flagCoords.forEach(([x, z], idx) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), poleMat);
    pole.position.y = 2.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.06), poleMat);
    arm.position.set(0.55, 4.3, 0);
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 2.5),
      new THREE.MeshBasicMaterial({
        color: flagColors[idx % flagColors.length],
        side: THREE.DoubleSide
      })
    );
    cloth.position.set(0.55, 3.0, 0);
    g.add(pole, arm, cloth);
    g.position.set(x, 0, z);
    scene.add(g);
    flags.push({ cloth, phase: idx * 0.9 });
  });

  // 2. Green Healing Orbs (Restore HP to 100)
  const healOrbs = [];
  const orbGeo = new THREE.SphereGeometry(0.42, 12, 12);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.7,
    roughness: 0.25
  });

  for (let i = 0; i < 6; i++) {
    let x = 0, z = 0, ok = false;
    for (let t = 0; t < 20; t++) {
      x = (Math.random() - 0.5) * 95;
      z = (Math.random() - 0.5) * 95;
      if (!hitsBuilding || !hitsBuilding(x, z)) { ok = true; break; }
    }
    if (!ok) continue;
    const m = new THREE.Mesh(orbGeo, orbMat);
    m.position.set(x, 1.25, z);
    scene.add(m);
    healOrbs.push({ mesh: m, active: true, respawn: 0 });
  }

  function playCloneFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(320, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.2);
    } catch (_) {}
  }

  // 3. Shadow Clone Button (Above TP button)
  const cloneBtn = document.createElement('button');
  cloneBtn.id = 'cloneBtn';
  cloneBtn.textContent = 'CLONE';
  cloneBtn.style.cssText =
    'position:fixed;bottom:262px;right:132px;width:68px;height:40px;border-radius:999px;' +
    'border:2px solid #f59e0b;background:rgba(120,53,15,0.92);color:#fef3c7;' +
    'font-weight:900;font-size:11px;z-index:30;';
  document.body.appendChild(cloneBtn);

  let cloneReady = true;
  const clones = [];

  cloneBtn.addEventListener('pointerdown', () => {
    if (!me || !me.alive || !cloneReady || window.GAME.blocked) return;

    cloneReady = false;
    cloneBtn.style.opacity = '0.5';
    cloneBtn.textContent = 'CD...';
    playCloneFX();

    // Lightweight Glowing Shadow Clone Mesh
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.32, 1.15, 10), mat);
    body.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), mat);
    head.position.y = 2.05;
    g.add(body, head);

    g.position.copy(me.rig.root.position);
    scene.add(g);

    const dir = state.yaw + (Math.random() - 0.5) * 0.8;
    clones.push({ mesh: g, dir, life: 110 });

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = '影分身の術！(Kage Bunshin!)';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1800);
    }

    setTimeout(() => {
      cloneReady = true;
      cloneBtn.style.opacity = '1';
      cloneBtn.textContent = 'CLONE';
    }, 9000);
  });

  // 4. Update Loop (Flags, Heal Orbs, Running Clones)
  let t = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    t += 0.14;

    // Wave flags
    flags.forEach(f => {
      f.cloth.rotation.y = Math.sin(t + f.phase) * 0.28;
    });

    // Heal orbs
    healOrbs.forEach(o => {
      if (!o.active) {
        o.respawn--;
        if (o.respawn <= 0) { o.active = true; o.mesh.visible = true; }
        return;
      }
      o.mesh.position.y = 1.25 + Math.sin(t) * 0.2;
      if (me && me.alive && me.rig && me.rig.root) {
        const d = Math.hypot(
          o.mesh.position.x - me.rig.root.position.x,
          o.mesh.position.z - me.rig.root.position.z
        );
        if (d < 2.1) {
          o.active = false;
          o.mesh.visible = false;
          o.respawn = 220;
          me.hp = 100;
          playCloneFX();
        }
      }
    });

    // Move Shadow Clones
    for (let i = clones.length - 1; i >= 0; i--) {
      const c = clones[i];
      c.life--;
      const nx = c.mesh.position.x + Math.sin(c.dir) * 0.35;
      const nz = c.mesh.position.z + Math.cos(c.dir) * 0.35;
      if (hitsBuilding && hitsBuilding(nx, nz)) {
        c.dir += 1.5;
      } else {
        c.mesh.position.x = nx;
        c.mesh.position.z = nz;
      }
      c.mesh.rotation.y = c.dir;
      if (c.life <= 0) {
        scene.remove(c.mesh);
        clones.splice(i, 1);
      }
    }
  }, 55);

  // 5. Next-part loader hook (future part15.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part15.js';
  document.body.appendChild(nextScript);
})();
