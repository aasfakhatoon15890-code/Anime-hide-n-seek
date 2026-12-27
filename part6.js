window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Orbiting Anime Energy Orbs on each character
  const orbRigs = [];
  players.forEach((p, idx) => {
    if (!p.rig || !p.rig.root) return;
    const holder = new THREE.Group();
    holder.position.y = 1.35;
    const color = p.isSeeker ? 0xef4444 : (idx % 3 === 0 ? 0xfacc15 : idx % 3 === 1 ? 0x38bdf8 : 0xa855f7);
    const orbs = [];

    for (let k = 0; k < 3; k++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78 })
      );
      const ang = (k / 3) * Math.PI * 2;
      orb.position.set(Math.cos(ang) * 0.85, (k - 1) * 0.22, Math.sin(ang) * 0.85);
      holder.add(orb);
      orbs.push(orb);
    }

    p.rig.root.add(holder);
    orbRigs.push({ player: p, holder, phase: idx * 1.1 });
  });

  // 2. AURA Toggle Button
  const auraBtn = document.createElement('button');
  auraBtn.id = 'auraBtn';
  auraBtn.textContent = 'AURA: ON';
  auraBtn.style.cssText =
    'position:fixed;bottom:316px;right:28px;padding:8px 14px;border-radius:999px;' +
    'border:2px solid #38bdf8;background:rgba(15,23,42,0.92);color:#bae6fd;' +
    'font-weight:900;font-size:11px;z-index:30;';
  document.body.appendChild(auraBtn);

  let auraEnabled = true;
  auraBtn.addEventListener('pointerdown', () => {
    auraEnabled = !auraEnabled;
    auraBtn.textContent = auraEnabled ? 'AURA: ON' : 'AURA: OFF';
    orbRigs.forEach(r => { r.holder.visible = auraEnabled; });
  });

  // 3. Footstep Dust Rings
  const dust = [];
  const lastPos = new Map();
  players.forEach((p, i) => {
    if (p.rig && p.rig.root) lastPos.set(i, p.rig.root.position.clone());
  });

  function spawnDust(pos, fleeing) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.34, 12),
      new THREE.MeshBasicMaterial({
        color: fleeing ? 0xfca5a5 : 0xe2e8f0,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.06, pos.z);
    scene.add(ring);
    dust.push({ mesh: ring, life: 16, scale: 1 });
  }

  // 4. Reload visual sync + Orbit/Dust loop
  const slashBtn = document.getElementById('slashBtn');
  setInterval(() => {
    if (window.GAME.blocked) return;

    orbRigs.forEach(r => {
      if (!r.player.alive) {
        r.holder.visible = false;
        return;
      }
      r.holder.visible = auraEnabled;
      r.phase += r.player.fleeTimer > 0 ? 0.28 : 0.12;
      r.holder.rotation.y = r.phase;
    });

    players.forEach((p, i) => {
      if (!p.rig || !p.rig.root || !p.alive) return;
      const prev = lastPos.get(i);
      const cur = p.rig.root.position;
      if (prev && cur.distanceTo(prev) > 0.32) {
        spawnDust(cur, p.fleeTimer > 0);
        lastPos.set(i, cur.clone());
      }
    });

    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.life--;
      d.scale += 0.12;
      d.mesh.scale.set(d.scale, d.scale, 1);
      d.mesh.material.opacity = Math.max(0, (d.life / 16) * 0.55);
      if (d.life <= 0) {
        scene.remove(d.mesh);
        dust.splice(i, 1);
      }
    }

    if (slashBtn && me) {
      slashBtn.style.opacity = state.reloading ? '0.55' : '1';
    }
  }, 75);

  // 5. Next-part loader hook (future part7.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part7.js';
  document.body.appendChild(nextScript);
})();
