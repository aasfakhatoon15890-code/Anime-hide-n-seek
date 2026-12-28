window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Mini Kill / Event Feed (Top Right below HUD)
  const feed = document.createElement('div');
  feed.id = 'animeFeed';
  feed.style.cssText =
    'position:fixed;top:48px;right:12px;padding:5px 12px;border-radius:999px;' +
    'background:rgba(15,23,42,0.85);border:1px solid #38bdf8;color:#e0f2fe;' +
    'font-weight:800;font-size:11px;z-index:30;opacity:0;transition:opacity 0.2s;pointer-events:none;';
  document.body.appendChild(feed);

  let feedTimer = null;
  function showFeed(msg, color = '#38bdf8') {
    feed.textContent = msg;
    feed.style.borderColor = color;
    feed.style.opacity = '1';
    clearTimeout(feedTimer);
    feedTimer = setTimeout(() => { feed.style.opacity = '0'; }, 1800);
  }

  // 2. Glowing Speed Boost Pads on Main Roads
  const pads = [];
  const padCoords = [[0, -16], [0, 16], [-16, 0], [16, 0], [-28, -28], [28, 28]];
  padCoords.forEach(([x, z]) => {
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.5, 16),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.08, z);
    scene.add(pad);
    pads.push({ mesh: pad, x, z, cd: 0 });
  });

  // 3. KUNAI Throw Button (Right above ULT button)
  const kunaiBtn = document.createElement('button');
  kunaiBtn.id = 'kunaiBtn';
  kunaiBtn.textContent = 'KUNAI';
  kunaiBtn.style.cssText =
    'position:fixed;bottom:112px;right:132px;width:68px;height:40px;border-radius:999px;' +
    'border:2px solid #e2e8f0;background:rgba(15,23,42,0.92);color:#f8fafc;' +
    'font-weight:900;font-size:11px;z-index:30;';
  document.body.appendChild(kunaiBtn);

  let kunaiReady = true;
  const kunais = [];

  function playWhoosh() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(920, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.14);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.17);
    } catch (_) {}
  }

  kunaiBtn.addEventListener('pointerdown', () => {
    if (!me || !me.alive || !kunaiReady || window.GAME.blocked) return;

    kunaiReady = false;
    kunaiBtn.style.opacity = '0.5';
    playWhoosh();

    const g = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.9, 4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 })
    );
    blade.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.03, 6, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    ring.position.z = -0.55;
    g.add(blade, ring);

    g.position.set(me.rig.root.position.x, me.rig.root.position.y + 1.45, me.rig.root.position.z);
    g.rotation.y = state.yaw;
    scene.add(g);

    const vx = Math.sin(state.yaw) * 1.15;
    const vz = Math.cos(state.yaw) * 1.15;
    kunais.push({ mesh: g, vx, vz, life: 45 });

    setTimeout(() => {
      kunaiReady = true;
      kunaiBtn.style.opacity = '1';
    }, 2200);
  });

  // 4. Update Kunais & Speed Pads
  setInterval(() => {
    if (window.GAME.blocked) return;

    // Speed pads pulse & boost
    pads.forEach(p => {
      p.mesh.rotation.z += 0.08;
      if (p.cd > 0) p.cd--;
      if (me && me.alive && p.cd <= 0 && me.rig && me.rig.root) {
        const d = Math.hypot(me.rig.root.position.x - p.x, me.rig.root.position.z - p.z);
        if (d < 1.8) {
          p.cd = 45;
          const fx = Math.sin(state.yaw), fz = Math.cos(state.yaw);
          for (let s = 0; s < 8; s++) {
            const nx = me.rig.root.position.x + fx * 0.7;
            const nz = me.rig.root.position.z + fz * 0.7;
            if (hitsBuilding && hitsBuilding(nx, nz)) break;
            me.rig.root.position.x = nx;
            me.rig.root.position.z = nz;
          }
          me.leapVy = 0.25;
          showFeed('SPEED BOOST!', '#22d3ee');
          playWhoosh();
        }
      }
    });

    // Move Kunais & check hits
    for (let i = kunais.length - 1; i >= 0; i--) {
      const k = kunais[i];
      k.mesh.position.x += k.vx;
      k.mesh.position.z += k.vz;
      k.mesh.rotation.z += 0.35;
      k.life--;

      let hit = false;
      if (hitsBuilding && hitsBuilding(k.mesh.position.x, k.mesh.position.z)) {
        hit = true;
      } else {
        for (let j = 1; j < players.length; j++) {
          const p = players[j];
          if (!p.alive || !p.rig || !p.rig.root) continue;
          const d = Math.hypot(
            p.rig.root.position.x - k.mesh.position.x,
            p.rig.root.position.z - k.mesh.position.z
          );
          if (d < 1.35) {
            p.hp = Math.max(5, p.hp - 30);
            p.fleeTimer = 180;
            showFeed('KUNAI HIT! -30 HP', '#facc15');
            hit = true;
            break;
          }
        }
      }

      if (hit || k.life <= 0) {
        scene.remove(k.mesh);
        kunais.splice(i, 1);
      }
    }
  }, 45);

  // 5. Next-part loader hook (future part12.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part12.js';
  document.body.appendChild(nextScript);
})();
