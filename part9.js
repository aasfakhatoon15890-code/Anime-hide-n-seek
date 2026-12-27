window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. 3D Sakura Trees around the map
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.6 });

  function createSakuraTree(x, z) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 8), trunkMat);
    trunk.position.y = 1.8;
    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), leafMat1);
    crown1.position.set(0, 4.3, 0);
    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), leafMat2);
    crown2.position.set(1.1, 3.8, 0.7);
    const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), leafMat2);
    crown3.position.set(-1.0, 3.9, -0.6);

    tree.add(trunk, crown1, crown2, crown3);
    tree.position.set(x, 0, z);
    scene.add(tree);
  }

  const treeSpots = [
    [-18, -18], [18, -18], [-18, 18], [18, 18],
    [-34, -22], [34, -22], [-34, 22], [34, 22],
    [-22, -34], [22, -34], [-22, 34], [22, 34]
  ];
  treeSpots.forEach(([x, z]) => {
    if (!hitsBuilding || !hitsBuilding(x, z)) createSakuraTree(x, z);
  });

  // 2. Live Circular Mini-Map Radar (Left side below ROLE button)
  const radar = document.createElement('canvas');
  radar.id = 'miniRadar';
  radar.width = 92;
  radar.height = 92;
  radar.style.cssText =
    'position:fixed;top:116px;left:12px;width:92px;height:92px;border-radius:50%;' +
    'background:rgba(2,6,23,0.78);border:2px solid rgba(56,189,248,0.75);' +
    'z-index:30;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.45);';
  document.body.appendChild(radar);
  const rctx = radar.getContext('2d');

  // 3. STEALTH Button (4s semi-invisible escape power)
  const stealthBtn = document.createElement('button');
  stealthBtn.id = 'stealthBtn';
  stealthBtn.textContent = 'STEALTH';
  stealthBtn.style.cssText =
    'position:fixed;bottom:198px;left:34px;width:72px;height:38px;border-radius:999px;' +
    'border:2px solid #818cf8;background:rgba(30,27,75,0.92);color:#e0e7ff;' +
    'font-weight:900;font-size:11px;z-index:30;';
  document.body.appendChild(stealthBtn);

  let stealthReady = true;
  function setPlayerOpacity(root, op) {
    root.traverse(obj => {
      if (obj.isMesh && obj.material) {
        obj.material.transparent = op < 1;
        obj.material.opacity = op;
      }
    });
  }

  stealthBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || !me.alive || !stealthReady || window.GAME.blocked) return;

    stealthReady = false;
    stealthBtn.textContent = 'HIDDEN';
    setPlayerOpacity(me.rig.root, 0.22);

    setTimeout(() => {
      setPlayerOpacity(me.rig.root, 1.0);
      stealthBtn.textContent = 'CD...';
    }, 4000);

    setTimeout(() => {
      stealthReady = true;
      stealthBtn.textContent = 'STEALTH';
    }, 10000);
  });

  // 4. Update Mini-Map Radar
  setInterval(() => {
    if (window.GAME.blocked || !rctx) return;
    const players = state.players || [];
    const me = players[0];
    if (!me || !me.rig || !me.rig.root) return;

    const cx = 46, cy = 46, scale = 0.55;
    rctx.clearRect(0, 0, 92, 92);

    // Crosshair lines
    rctx.strokeStyle = 'rgba(148,163,184,0.28)';
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.moveTo(cx, 4); rctx.lineTo(cx, 88);
    rctx.moveTo(4, cy); rctx.lineTo(88, cy);
    rctx.stroke();

    // Center Torii marker
    const tx = cx + (0 - me.rig.root.position.x) * scale;
    const tz = cy + (0 - me.rig.root.position.z) * scale;
    if (Math.hypot(tx - cx, tz - cy) < 40) {
      rctx.fillStyle = '#f87171';
      rctx.fillRect(tx - 3, tz - 3, 6, 6);
    }

    // Other players
    players.forEach((p, idx) => {
      if (idx === 0 || !p.alive || !p.rig || !p.rig.root) return;
      const dx = (p.rig.root.position.x - me.rig.root.position.x) * scale;
      const dz = (p.rig.root.position.z - me.rig.root.position.z) * scale;
      if (Math.hypot(dx, dz) > 40) return;
      rctx.fillStyle = p.isSeeker ? '#ef4444' : '#38bdf8';
      rctx.beginPath();
      rctx.arc(cx + dx, cy + dz, 3.2, 0, Math.PI * 2);
      rctx.fill();
    });

    // Player (You) at center
    rctx.fillStyle = '#facc15';
    rctx.beginPath();
    rctx.arc(cx, cy, 4, 0, Math.PI * 2);
    rctx.fill();
  }, 110);

  // 5. Next-part loader hook (future part10.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part10.js';
  document.body.appendChild(nextScript);
})();
