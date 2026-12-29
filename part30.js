window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  const SKY_Y = 5.5;
  const platforms = []; // { minX, maxX, minZ, maxZ, y }
  const ramps = [];     // { minX, maxX, minZ, maxZ, axis, lowVal, highVal, topY }

  // Materials
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.65,
    roughness: 0.28,
    transparent: true,
    opacity: 0.9
  });
  const neonCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const neonPink = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // Helper: Create Elevated Flat Deck + Neon Rails
  function addDeck(cx, cz, w, d, railColor) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), deckMat);
    deck.position.set(cx, SKY_Y - 0.175, cz);
    g.add(deck);

    // Neon edge trims
    const rMat = railColor === 'pink' ? neonPink : neonCyan;
    if (w >= d) {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.12), rMat);
      r1.position.set(cx, SKY_Y + 0.55, cz - d / 2 + 0.08);
      const r2 = r1.clone();
      r2.position.z = cz + d / 2 - 0.08;
      g.add(r1, r2);
    } else {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, d), rMat);
      r1.position.set(cx - w / 2 + 0.08, SKY_Y + 0.55, cz);
      const r2 = r1.clone();
      r2.position.x = cx + w / 2 - 0.08;
      g.add(r1, r2);
    }

    scene.add(g);
    platforms.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      y: SKY_Y
    });
  }

  // 1. Central Sky Plaza + Glowing Emblem + Support Pillars
  addDeck(0, 0, 8.4, 8.4, 'pink');

  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.8, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(0, SKY_Y + 0.04, 0);
  scene.add(plazaRing);

  [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, SKY_Y, 8), pillarMat);
    p.position.set(px, SKY_Y / 2, pz);
    scene.add(p);
  });

  // 2. Four Neon Skywalk Bridges along Main Roads
  addDeck(0, -11.5, 3.4, 15, 'cyan'); // North
  addDeck(0, 11.5, 3.4, 15, 'cyan');  // South
  addDeck(-11.5, 0, 15, 3.4, 'cyan'); // West
  addDeck(11.5, 0, 15, 3.4, 'cyan');  // East

  // Bridge End Landings (Connects to Ramps)
  addDeck(2.6, -17.5, 5.2, 3.2, 'pink');
  addDeck(-2.6, 17.5, 5.2, 3.2, 'pink');
  addDeck(-17.5, -2.6, 3.2, 5.2, 'pink');
  addDeck(17.5, 2.6, 3.2, 5.2, 'pink');

  // 3. Four Sloped Neon Ramps (Ground y=0 -> Skywalk y=5.5)
  function addRamp(x1, z1, x2, z2, width, axis) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const run = Math.hypot(dx, dz);
    const len = Math.hypot(run, SKY_Y);
    const pitch = Math.atan2(SKY_Y, run);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'z' ? width : len, 0.28, axis === 'z' ? len : width),
      deckMat
    );
    mesh.position.set((x1 + x2) / 2, SKY_Y / 2 - 0.1, (z1 + z2) / 2);

    if (axis === 'z') {
      mesh.rotation.x = z2 > z1 ? -pitch : pitch;
    } else {
      mesh.rotation.z = x2 > x1 ? pitch : -pitch;
    }
    scene.add(mesh);

    // Glowing guide stripe on ramp
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'z' ? 0.28 : len, 0.06, axis === 'z' ? len : 0.28),
      neonCyan
    );
    stripe.position.copy(mesh.position);
    stripe.position.y += 0.16;
    stripe.rotation.copy(mesh.rotation);
    scene.add(stripe);

    ramps.push({
      minX: Math.min(x1, x2) - (axis === 'z' ? width / 2 : 0.4),
      maxX: Math.max(x1, x2) + (axis === 'z' ? width / 2 : 0.4),
      minZ: Math.min(z1, z2) - (axis === 'x' ? width / 2 : 0.4),
      maxZ: Math.max(z1, z2) + (axis === 'x' ? width / 2 : 0.4),
      axis,
      lowVal: axis === 'z' ? z1 : x1,
      highVal: axis === 'z' ? z2 : x2,
      topY: SKY_Y
    });
  }

  // Ramps placed cleanly on road shoulders (clear of buildings & jump pads)
  addRamp(3.8, -30, 3.8, -19, 2.6, 'z');   // North ramp
  addRamp(-3.8, 30, -3.8, 19, 2.6, 'z');   // South ramp
  addRamp(-30, -3.8, -19, -3.8, 2.6, 'x'); // West ramp
  addRamp(30, 3.8, 19, 3.8, 2.6, 'x');     // East ramp

  // 4. High-Value Sky Crystals (+25 Coins) on the Skywalk
  const crystals = [];
  const crystalGeo = new THREE.OctahedronGeometry(0.48, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2
  });

  [[0, -16], [0, 16], [-16, 0], [16, 0]].forEach(([cx, cz]) => {
    const m = new THREE.Mesh(crystalGeo, crystalMat);
    m.position.set(cx, SKY_Y + 1.2, cz);
    scene.add(m);
    crystals.push({ mesh: m, active: true, respawn: 0 });
  });

  function playCrystalFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
      g.gain.setValueAtTime(0.15, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.26);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.28);
    } catch (_) {}
  }

  // 5. Compute Surface Height for Skywalk & Ramps
  function getElevatedHeight(x, z, curY) {
    let best = 0;

    for (const r of ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const v = r.axis === 'z' ? z : x;
        const t = Math.max(0, Math.min(1, (v - r.lowVal) / (r.highVal - r.lowVal)));
        const h = t * r.topY;
        if (curY >= h - 1.35 && h > best) best = h;
      }
    }

    for (const p of platforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
        if (curY >= p.y - 1.35 && p.y > best) best = p.y;
      }
    }

    return best;
  }

  // Smooth elevation & crystal pickup loop
  let virtualY = 0;
  function stepSkywalk() {
    requestAnimationFrame(stepSkywalk);
    if (window.GAME.blocked || !me || !me.alive || !me.rig || !me.rig.root) return;

    const pos = me.rig.root.position;
    const refY = Math.max(pos.y, virtualY);
    const targetH = getElevatedHeight(pos.x, pos.z, refY);

    if (targetH > 0) {
      if (pos.y < targetH) {
        pos.y = targetH;
      }
      virtualY = pos.y;
    } else if (virtualY > 0.1) {
      // Smoothly fall back to ground when stepping off skywalk
      virtualY = Math.max(0, virtualY - 0.24);
      if (pos.y < virtualY) pos.y = virtualY;
    } else {
      virtualY = pos.y;
    }
  }
  requestAnimationFrame(stepSkywalk);

  setInterval(() => {
    if (window.GAME.blocked) return;
    plazaRing.rotation.z += 0.04;

    crystals.forEach(c => {
      if (!c.active) {
        c.respawn--;
        if (c.respawn <= 0) { c.active = true; c.mesh.visible = true; }
        return;
      }
      c.mesh.rotation.y += 0.1;
      if (me && me.alive && me.rig && me.rig.root) {
        const p = me.rig.root.position;
        const d = Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z);
        if (d < 1.9 && Math.abs(p.y - SKY_Y) < 2.2) {
          c.active = false;
          c.mesh.visible = false;
          c.respawn = 260;
          playCrystalFX();
          if (window.GAME.profile) {
            window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 25;
            if (window.GAME.saveProfile) window.GAME.saveProfile();
            if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
          }
          const subEl = document.getElementById('sub');
          if (subEl) {
            subEl.textContent = 'SKY CRYSTAL! +25 COINS';
            subEl.style.opacity = '1';
            setTimeout(() => { subEl.style.opacity = '0'; }, 1600);
          }
        }
      }
    });
  }, 60);

  // 6. Next-part loader hook (Part 31: Prop Disguise System for True Prop Hunt)
  const nextScript = document.createElement('script');
  nextScript.src = 'part31.js';
  document.body.appendChild(nextScript);
})();
