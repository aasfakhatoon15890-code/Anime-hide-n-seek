window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Warp Flash Overlay (Zero clicks blocked)
  const warpFlash = document.createElement('div');
  warpFlash.id = 'warpFlashOverlay';
  warpFlash.style.cssText =
    'position:fixed;inset:0;background:#38bdf8;opacity:0;pointer-events:none;' +
    'z-index:28;transition:opacity 0.14s ease-out;';
  document.body.appendChild(warpFlash);

  function playWarpFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(240, t);
      o.frequency.exponentialRampToValueAtTime(1320, t + 0.18);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.32);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.36);
    } catch (_) {}
  }

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 1400);
  }

  // 2. Build 3D Anime Warp Portals
  const portals = [];

  function findClearSpot(x, z) {
    if (!hitsBuilding || !hitsBuilding(x, z)) return [x, z];
    const offsets = [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 4], [-4, -4]];
    for (const [ox, oz] of offsets) {
      if (!hitsBuilding(x + ox, z + oz)) return [x + ox, z + oz];
    }
    return [x, z];
  }

  function createPortal(x, z, colorHex, pairId, label) {
    const [cx, cz] = findClearSpot(x, z);
    const g = new THREE.Group();

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.14, 10, 24),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    outerRing.position.y = 1.65;

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    innerRing.position.y = 1.65;

    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 20),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide
      })
    );
    core.position.y = 1.65;

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.7, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    );
    pad.position.y = 0.09;

    g.add(outerRing, innerRing, core, pad);
    g.position.set(cx, 0, cz);
    scene.add(g);

    portals.push({
      group: g,
      outerRing,
      innerRing,
      x: cx,
      z: cz,
      colorHex,
      pairId,
      label
    });
  }

  // Pair 1 (Cyan): North-East <-> South-West
  createPortal(34, -34, 0x22d3ee, 'cyan', 'CYAN WARP');
  createPortal(-34, 34, 0x22d3ee, 'cyan', 'CYAN WARP');

  // Pair 2 (Purple): North-West <-> South-East
  createPortal(-26, -12, 0xc084fc, 'purple', 'VOID WARP');
  createPortal(34, 34, 0xc084fc, 'purple', 'VOID WARP');

  // 3. Portal Spin Animation & Teleport Logic
  let warpCooldown = 0; // 70 ticks * 50ms = 3.5 seconds

  setInterval(() => {
    if (window.GAME.blocked) return;
    if (warpCooldown > 0) warpCooldown--;

    const hasMe = me && me.alive && me.rig && me.rig.root;
    const px = hasMe ? me.rig.root.position.x : 0;
    const pz = hasMe ? me.rig.root.position.z : 0;

    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      p.outerRing.rotation.z += 0.06;
      p.innerRing.rotation.z -= 0.11;
      p.innerRing.rotation.y += 0.07;

      if (hasMe && warpCooldown <= 0 && me.rig.root.position.y < 2.2) {
        const d = Math.hypot(px - p.x, pz - p.z);
        if (d < 1.75) {
          const target = portals.find(other => other !== p && other.pairId === p.pairId);
          if (target) {
            warpCooldown = 70;
            me.rig.root.position.set(target.x, 0.2, target.z);

            warpFlash.style.background = '#' + p.colorHex.toString(16).padStart(6, '0');
            warpFlash.style.opacity = '0.45';
            setTimeout(() => { warpFlash.style.opacity = '0'; }, 160);

            playWarpFX();
            showSub(`${p.label} TELEPORT!`);
            break;
          }
        }
      }
    }
  }, 50);

  // 4. Next-part loader hook (Part 40: Anime Emotes & Victory Dance)
  const nextScript = document.createElement('script');
  nextScript.src = 'part40.js';
  document.body.appendChild(nextScript);
})();
