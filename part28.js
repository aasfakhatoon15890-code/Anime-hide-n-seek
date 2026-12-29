window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  const sparks = [];
  const dmgPopups = [];
  const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);

  // 1. Helper: Create Floating 3D Damage Number Sprite
  function createDamageSprite(text, isCrit) {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 64;
    const ctx = c.getContext('2d');

    ctx.font = isCrit ? '900 34px system-ui, sans-serif' : '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#020617';
    ctx.strokeText(text, 96, 32);

    ctx.fillStyle = isCrit ? '#f43f5e' : '#facc15';
    ctx.fillText(text, 96, 32);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(isCrit ? 2.1 : 1.6, isCrit ? 0.72 : 0.55, 1);
    return { sprite: sp, tex, mat };
  }

  // 2. Spawn Hit Sparks + Damage Popup + Micro Screen Shake
  function spawnHitFX(x, y, z, dmg, isCrit) {
    // Burst of 3D Sparks
    const count = isCrit ? 12 : 7;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: isCrit ? (i % 2 === 0 ? 0xf43f5e : 0xfef08a) : (i % 2 === 0 ? 0xfacc15 : 0x38bdf8),
        transparent: true,
        opacity: 0.95
      });
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.set(x, y, z);
      scene.add(m);

      const angle = Math.random() * Math.PI * 2;
      const spd = 0.14 + Math.random() * 0.24;
      sparks.push({
        mesh: m,
        vx: Math.cos(angle) * spd,
        vy: 0.12 + Math.random() * 0.22,
        vz: Math.sin(angle) * spd,
        life: 14
      });
    }

    // Floating Damage Text
    const label = isCrit ? `CRIT -${dmg}` : `-${dmg}`;
    const { sprite, tex, mat } = createDamageSprite(label, isCrit);
    sprite.position.set(
      x + (Math.random() - 0.5) * 0.5,
      y + 0.9,
      z + (Math.random() - 0.5) * 0.5
    );
    scene.add(sprite);
    dmgPopups.push({ sprite, tex, mat, life: 22 });

    // Subtle Screen Shake on Hit
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const power = isCrit ? 5 : 2.5;
      canvas.style.transform = `translate(${(Math.random() - 0.5) * power * 2}px, ${(Math.random() - 0.5) * power * 2}px)`;
      setTimeout(() => { canvas.style.transform = 'translate(0px, 0px)'; }, 85);
    }
  }

  window.GAME.spawnHitFX = spawnHitFX;

  // 3. Hook Existing SLASH / SHOOT Button for Hit FX
  const slashBtn = document.getElementById('slashBtn');
  if (slashBtn) {
    slashBtn.addEventListener('pointerdown', () => {
      if (!me || !me.alive || window.GAME.blocked || state.reloading) return;

      const weapon = (window.GAME.profile && window.GAME.profile.weapon) || 'katana';
      const isGun = weapon === 'pistol' || weapon === 'railgun';
      const range = isGun ? 18 : 6.2;
      const baseDmg = weapon === 'railgun' ? 65 : weapon === 'plasma' ? 55 : weapon === 'crimson' ? 45 : 35;

      const mx = me.rig.root.position.x;
      const mz = me.rig.root.position.z;

      for (let i = 1; i < players.length; i++) {
        const p = players[i];
        if (!p.alive || !p.rig || !p.rig.root) continue;
        const px = p.rig.root.position.x;
        const pz = p.rig.root.position.z;
        const d = Math.hypot(px - mx, pz - mz);

        if (d <= range) {
          const isCrit = Math.random() < 0.25;
          const finalDmg = isCrit ? Math.round(baseDmg * 1.4) : baseDmg;
          spawnHitFX(px, p.rig.root.position.y + 1.5, pz, finalDmg, isCrit);
          break;
        }
      }
    });
  }

  // 4. Animate Sparks & Damage Popups (Auto Cleanup for Smooth FPS)
  setInterval(() => {
    if (window.GAME.blocked) return;

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life--;
      s.mesh.position.x += s.vx;
      s.mesh.position.y += s.vy;
      s.mesh.position.z += s.vz;
      s.vy -= 0.025;
      s.mesh.rotation.x += 0.3;
      s.mesh.rotation.y += 0.3;
      s.mesh.material.opacity = Math.max(0, s.life / 14);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        s.mesh.material.dispose();
        sparks.splice(i, 1);
      }
    }

    for (let i = dmgPopups.length - 1; i >= 0; i--) {
      const d = dmgPopups[i];
      d.life--;
      d.sprite.position.y += 0.075;
      d.mat.opacity = Math.max(0, d.life / 22);
      if (d.life <= 0) {
        scene.remove(d.sprite);
        d.tex.dispose();
        d.mat.dispose();
        dmgPopups.splice(i, 1);
      }
    }
  }, 45);

  // 5. Next-part loader hook (Part 29: Private Friend Rooms via Room Code)
  const nextScript = document.createElement('script');
  nextScript.src = 'part29.js';
  document.body.appendChild(nextScript);
})();
