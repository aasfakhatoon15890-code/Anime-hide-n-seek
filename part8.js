window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Giant Red Japanese Torii Gate at Center Crossroads
  const torii = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });

  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 9.5, 12), redMat);
  pillarL.position.set(-4.2, 4.75, 0);
  const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 9.5, 12), redMat);
  pillarR.position.set(4.2, 4.75, 0);

  const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.65, 0.7), redMat);
  lowerBeam.position.set(0, 7.6, 0);

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.9, 1.0), redMat);
  topBeam.position.set(0, 9.4, 0);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.35, 1.2), darkMat);
  topCap.position.set(0, 9.95, 0);

  const centerPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.25), darkMat);
  centerPlaque.position.set(0, 8.5, 0);

  torii.add(pillarL, pillarR, lowerBeam, topBeam, topCap, centerPlaque);
  torii.position.set(0, 0, 0);
  scene.add(torii);

  // 2. Falling Sakura Petals (Lightweight for Mobile)
  const petals = [];
  const petalGeo = new THREE.PlaneGeometry(0.28, 0.22);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xf9a8d4,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });

  for (let i = 0; i < 45; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set(
      (Math.random() - 0.5) * 90,
      Math.random() * 24 + 2,
      (Math.random() - 0.5) * 90
    );
    p.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(p);
    petals.push({
      mesh: p,
      vy: 0.06 + Math.random() * 0.06,
      vx: (Math.random() - 0.5) * 0.05,
      vz: (Math.random() - 0.5) * 0.05
    });
  }

  // 3. ROLE Switch Button (Seeker <-> Hider)
  const roleBtn = document.createElement('button');
  roleBtn.id = 'roleBtn';
  roleBtn.textContent = 'ROLE: SEEKER';
  roleBtn.style.cssText =
    'position:fixed;top:82px;left:12px;padding:6px 12px;border-radius:999px;' +
    'border:1px solid #f43f5e;background:rgba(15,23,42,0.88);color:#fda4af;' +
    'font-weight:800;font-size:11px;z-index:30;';
  document.body.appendChild(roleBtn);

  roleBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || window.GAME.blocked) return;

    me.isSeeker = !me.isSeeker;
    roleBtn.textContent = me.isSeeker ? 'ROLE: SEEKER' : 'ROLE: HIDER';
    roleBtn.style.borderColor = me.isSeeker ? '#f43f5e' : '#38bdf8';
    roleBtn.style.color = me.isSeeker ? '#fda4af' : '#bae6fd';

    if (me.rig && me.rig.swordGroup) {
      me.rig.swordGroup.visible = me.isSeeker;
    }
    if (me.rig && me.rig.aura) {
      me.rig.aura.material.color.setHex(me.isSeeker ? 0xef4444 : 0x38bdf8);
    }

    const roleHud = document.getElementById('roleHud');
    if (roleHud) {
      roleHud.textContent = me.isSeeker ? 'YOU: SEEKER' : 'YOU: HIDER';
    }
  });

  // 4. Animate Sakura Petals
  setInterval(() => {
    if (window.GAME.blocked) return;
    for (const p of petals) {
      p.mesh.position.y -= p.vy;
      p.mesh.position.x += p.vx;
      p.mesh.position.z += p.vz;
      p.mesh.rotation.x += 0.05;
      p.mesh.rotation.y += 0.06;
      if (p.mesh.position.y < 0.2) {
        p.mesh.position.y = 22 + Math.random() * 6;
        p.mesh.position.x = (Math.random() - 0.5) * 90;
        p.mesh.position.z = (Math.random() - 0.5) * 90;
      }
    }
  }, 55);

  // 5. Next-part loader hook (future part9.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part9.js';
  document.body.appendChild(nextScript);
})();
