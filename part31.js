window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  if (!me || !me.rig || !me.rig.root) return;

  // 1. Build 3D Prop Disguise Models
  function buildCrate() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.35, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    box.position.y = 0.68;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.16, 1.42),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    frame.position.y = 0.68;
    g.add(box, frame);
    return g;
  }

  function buildVending() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 2.35, 0.88),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
    );
    body.position.y = 1.18;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 1.05, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    screen.position.set(0, 1.5, 0.44);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.32, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    slot.position.set(0, 0.48, 0.44);
    g.add(body, screen, slot);
    return g;
  }

  function buildBench() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.68), wood);
    seat.position.y = 0.55;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.12), wood);
    back.position.set(0, 0.88, -0.3);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.58), iron);
    legL.position.set(-0.85, 0.27, 0);
    const legR = legL.clone();
    legR.position.x = 0.85;
    g.add(seat, back, legL, legR);
    return g;
  }

  function buildBarrel() {
    const g = new THREE.Group();
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.35, 14),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.4 })
    );
    drum.position.y = 0.68;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    band.position.y = 0.68;
    g.add(drum, band);
    return g;
  }

  const PROPS = [
    { id: 'human', label: 'PROP', mesh: null },
    { id: 'crate', label: 'CRATE', mesh: buildCrate() },
    { id: 'vending', label: 'VENDING', mesh: buildVending() },
    { id: 'bench', label: 'BENCH', mesh: buildBench() },
    { id: 'barrel', label: 'BARREL', mesh: buildBarrel() }
  ];

  const propHolder = new THREE.Group();
  propHolder.name = 'propDisguiseHolder';
  PROPS.forEach(p => {
    if (p.mesh) {
      p.mesh.visible = false;
      propHolder.add(p.mesh);
    }
  });
  me.rig.root.add(propHolder);

  // 2. Morph Sound & Poof Ring FX
  const poofRings = [];
  function playMorphFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(340, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.15, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.2);
    } catch (_) {}

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.1, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(me.rig.root.position.x, me.rig.root.position.y + 0.9, me.rig.root.position.z);
    scene.add(ring);
    poofRings.push({ mesh: ring, life: 16 });
  }

  // 3. Compact PROP Button (Top Left, next to CHAT — Zero bottom clutter)
  const propBtn = document.createElement('button');
  propBtn.id = 'propToggleBtn';
  propBtn.textContent = 'PROP';
  propBtn.style.cssText =
    'position:fixed;top:48px;left:156px;padding:6px 12px;border-radius:999px;' +
    'border:1px solid #4ade80;background:rgba(15,23,42,0.88);color:#bbf7d0;' +
    'font-weight:800;font-size:11px;z-index:35;';
  document.body.appendChild(propBtn);

  let currentIdx = 0;
  let hiddenParts = [];

  function setDisguise(idx) {
    currentIdx = idx % PROPS.length;
    const chosen = PROPS[currentIdx];
    window.GAME.currentProp = chosen.id;

    // Restore previously hidden character parts
    hiddenParts.forEach(obj => { obj.visible = true; });
    hiddenParts = [];

    // Hide all prop meshes first
    PROPS.forEach(p => { if (p.mesh) p.mesh.visible = false; });

    if (chosen.id === 'human') {
      propBtn.textContent = 'PROP';
      propBtn.style.background = 'rgba(15,23,42,0.88)';
      propBtn.style.color = '#bbf7d0';
    } else {
      me.rig.root.children.forEach(child => {
        if (child !== propHolder && child.visible) {
          child.visible = false;
          hiddenParts.push(child);
        }
      });
      chosen.mesh.visible = true;
      propBtn.textContent = chosen.label;
      propBtn.style.background = '#22c55e';
      propBtn.style.color = '#0f172a';
    }

    playMorphFX();
    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = chosen.id === 'human'
        ? 'DISGUISE OFF: HUMAN MODE'
        : `DISGUISED AS: ${chosen.label}`;
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1500);
    }
  }

  propBtn.addEventListener('pointerdown', () => {
    if (!me.alive || window.GAME.blocked) return;
    setDisguise(currentIdx + 1);
  });

  // 4. Poof Animation + Stealth Hide Coin Bonus (+5 Coins per 10s while still)
  let lastX = me.rig.root.position.x;
  let lastZ = me.rig.root.position.z;
  let stillTicks = 0;

  setInterval(() => {
    if (window.GAME.blocked) return;

    // Animate morph rings
    for (let i = poofRings.length - 1; i >= 0; i--) {
      const r = poofRings[i];
      r.life--;
      r.mesh.scale.multiplyScalar(1.09);
      r.mesh.material.opacity = Math.max(0, (r.life / 16) * 0.9);
      if (r.life <= 0) {
        scene.remove(r.mesh);
        r.mesh.material.dispose();
        poofRings.splice(i, 1);
      }
    }

    // Check stealth hiding bonus
    if (currentIdx > 0 && me.alive) {
      const pos = me.rig.root.position;
      const moved = Math.hypot(pos.x - lastX, pos.z - lastZ);
      lastX = pos.x;
      lastZ = pos.z;

      if (moved < 0.05) {
        stillTicks++;
        if (stillTicks >= 200) { // ~10 seconds
          stillTicks = 0;
          if (window.GAME.profile) {
            window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 5;
            if (window.GAME.saveProfile) window.GAME.saveProfile();
            if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
          }
          const subEl = document.getElementById('sub');
          if (subEl) {
            subEl.textContent = 'STEALTH HIDE BONUS! +5 COINS';
            subEl.style.opacity = '1';
            setTimeout(() => { subEl.style.opacity = '0'; }, 1500);
          }
        }
      } else {
        stillTicks = 0;
      }
    } else {
      stillTicks = 0;
    }
  }, 50);

  // 5. Next-part loader hook (Part 32: Seeker Radar Pulse & Prop Whistle)
  const nextScript = document.createElement('script');
  nextScript.src = 'part32.js';
  document.body.appendChild(nextScript);
})();
