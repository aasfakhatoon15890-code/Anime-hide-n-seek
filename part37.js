window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Build 3D Medkit Pickups (+40 HP)
  const medkits = [];
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  function createMedkit(x, z) {
    if (hitsBuilding && hitsBuilding(x, z)) return;
    const g = new THREE.Group();

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.7), whiteMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.74), redMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.74), redMat);

    g.add(box, crossH, crossV);
    g.position.set(x, 1.0, z);
    scene.add(g);
    medkits.push({ mesh: g, active: true, respawn: 0 });
  }

  [[-18, -18], [18, 18], [-18, 18], [18, -18]].forEach(([x, z]) => createMedkit(x, z));

  // 2. Build 3D Energy Shield Pickups (10s Invincibility Dome)
  const shields = [];
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    side: THREE.DoubleSide
  });

  function createShieldPickup(x, z) {
    if (hitsBuilding && hitsBuilding(x, z)) return;
    const g = new THREE.Group();

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), orbMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 16), ringMat);
    ring.rotation.x = Math.PI / 2;

    g.add(core, ring);
    g.position.set(x, 1.15, z);
    scene.add(g);
    shields.push({ mesh: g, active: true, respawn: 0 });
  }

  [[0, -28], [28, 0], [-28, 0]].forEach(([x, z]) => createShieldPickup(x, z));

  // 3. 3D Energy Shield Dome around Player
  let shieldDome = null;
  if (me && me.rig && me.rig.root) {
    shieldDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        wireframe: true
      })
    );
    shieldDome.position.y = 1.25;
    shieldDome.visible = false;
    me.rig.root.add(shieldDome);
  }

  function playPickupFX(isShield) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = isShield ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(isShield ? 440 : 520, t);
      o.frequency.exponentialRampToValueAtTime(isShield ? 1120 : 880, t + 0.2);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.25);
    } catch (_) {}
  }

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 1600);
  }

  // 4. Pickup Detection, Shield Protection & Float Animation Loop
  let shieldTicks = 0; // 10s at 50ms/tick = 200 ticks
  let protectedHp = 100;
  let bobTick = 0;

  setInterval(() => {
    if (window.GAME.blocked) return;
    bobTick += 0.12;

    const hasMe = me && me.alive && me.rig && me.rig.root;
    const px = hasMe ? me.rig.root.position.x : 0;
    const pz = hasMe ? me.rig.root.position.z : 0;

    // Update Medkits
    medkits.forEach(m => {
      if (!m.active) {
        m.respawn--;
        if (m.respawn <= 0) {
          m.active = true;
          m.mesh.visible = true;
        }
        return;
      }
      m.mesh.rotation.y += 0.06;
      m.mesh.position.y = 1.0 + Math.sin(bobTick) * 0.16;

      if (hasMe && Math.hypot(m.mesh.position.x - px, m.mesh.position.z - pz) < 1.8) {
        const maxHp = me.maxHp || 100;
        if (me.hp < maxHp) {
          me.hp = Math.min(maxHp, me.hp + 40);
          protectedHp = me.hp;
          m.active = false;
          m.mesh.visible = false;
          m.respawn = 500; // ~25s
          playPickupFX(false);
          showSub('MEDKIT! +40 HP RESTORED');
        }
      }
    });

    // Update Shield Pickups
    shields.forEach(s => {
      if (!s.active) {
        s.respawn--;
        if (s.respawn <= 0) {
          s.active = true;
          s.mesh.visible = true;
        }
        return;
      }
      s.mesh.rotation.y -= 0.08;
      s.mesh.position.y = 1.15 + Math.cos(bobTick) * 0.18;

      if (hasMe && Math.hypot(s.mesh.position.x - px, s.mesh.position.z - pz) < 1.8) {
        s.active = false;
        s.mesh.visible = false;
        s.respawn = 500; // ~25s
        shieldTicks = 200; // 10s
        protectedHp = me.hp;
        playPickupFX(true);
        showSub('ENERGY SHIELD ACTIVE (10s)!');
      }
    });

    // Active Shield Dome & Damage Block
    if (shieldTicks > 0 && hasMe) {
      shieldTicks--;
      if (me.hp < protectedHp) {
        me.hp = protectedHp; // Block incoming damage
      } else {
        protectedHp = me.hp;
      }
      if (shieldDome) {
        shieldDome.visible = true;
        shieldDome.rotation.y += 0.09;
        shieldDome.material.opacity = shieldTicks < 40 && shieldTicks % 6 < 3 ? 0.1 : 0.32;
      }
    } else if (shieldDome) {
      shieldDome.visible = false;
    }
  }, 50);

  // 5. Next-part loader hook (Part 38: Mystery Supply Drops from Sky)
  const nextScript = document.createElement('script');
  nextScript.src = 'part38.js';
  document.body.appendChild(nextScript);
})();
