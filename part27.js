window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Japanese Street Lamps with Ground Light Pools (Mobile-Friendly)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.22
  });
  const poolMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide
  });

  function createStreetLamp(x, z, rotY) {
    const g = new THREE.Group();

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 8), poleMat);
    pole.position.y = 2.6;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), poleMat);
    arm.position.set(0.5, 5.05, 0);

    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.42), lampMat);
    lantern.position.set(0.95, 4.72, 0);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), haloMat);
    halo.position.set(0.95, 4.72, 0);

    const groundPool = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16), poolMat);
    groundPool.rotation.x = -Math.PI / 2;
    groundPool.position.set(0.95, 0.04, 0);

    g.add(pole, arm, lantern, halo, groundPool);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }

  const lampSpots = [
    [-7.5, -14, 0], [7.5, -14, Math.PI],
    [-7.5, 14, 0], [7.5, 14, Math.PI],
    [-7.5, -36, 0], [7.5, -36, Math.PI],
    [-7.5, 36, 0], [7.5, 36, Math.PI],
    [-14, -7.5, -Math.PI / 2], [14, -7.5, -Math.PI / 2],
    [-14, 7.5, Math.PI / 2], [14, 7.5, Math.PI / 2]
  ];

  lampSpots.forEach(([x, z, ry]) => {
    if (!hitsBuilding || !hitsBuilding(x, z)) createStreetLamp(x, z, ry);
  });

  // 2. Anime Footstep Dust Trail when Running
  const dustGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const dustPuffs = [];
  let lastX = 0, lastZ = 0, hasInitPos = false, dustCooldown = 0;

  function spawnDust(x, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.65
    });
    const m = new THREE.Mesh(dustGeo, mat);
    m.position.set(
      x + (Math.random() - 0.5) * 0.4,
      0.18,
      z + (Math.random() - 0.5) * 0.4
    );
    scene.add(m);
    dustPuffs.push({ mesh: m, life: 16 });
  }

  setInterval(() => {
    if (window.GAME.blocked) return;

    if (me && me.alive && me.rig && me.rig.root) {
      const pos = me.rig.root.position;
      if (!hasInitPos) {
        lastX = pos.x;
        lastZ = pos.z;
        hasInitPos = true;
      } else {
        const speed = Math.hypot(pos.x - lastX, pos.z - lastZ);
        lastX = pos.x;
        lastZ = pos.z;

        if (dustCooldown > 0) dustCooldown--;
        if (speed > 0.08 && pos.y < 0.35 && dustCooldown <= 0) {
          spawnDust(pos.x, pos.z);
          dustCooldown = 3;
        }
      }
    }

    for (let i = dustPuffs.length - 1; i >= 0; i--) {
      const d = dustPuffs[i];
      d.life--;
      d.mesh.position.y += 0.035;
      d.mesh.scale.multiplyScalar(1.07);
      d.mesh.material.opacity = Math.max(0, (d.life / 16) * 0.65);
      if (d.life <= 0) {
        scene.remove(d.mesh);
        dustPuffs.splice(i, 1);
      }
    }
  }, 50);

  // 3. Next-part loader hook (Part 28: Hit Impact Sparks & Damage Numbers)
  const nextScript = document.createElement('script');
  nextScript.src = 'part28.js';
  document.body.appendChild(nextScript);
})();

