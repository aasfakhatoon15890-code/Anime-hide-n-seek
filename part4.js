window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const camera = window.GAME.camera;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || !camera || typeof THREE === 'undefined') return;

  // 1. Screen Flash overlay for heavy katana KOs
  const flash = document.createElement('div');
  flash.id = 'animeFlash';
  flash.style.cssText =
    'position:fixed;inset:0;background:rgba(255,255,255,0.65);' +
    'pointer-events:none;z-index:80;opacity:0;transition:opacity 0.16s ease-out;';
  document.body.appendChild(flash);

  // 2. DASH Button (Seeker sprint burst)
  const dashBtn = document.createElement('button');
  dashBtn.id = 'dashBtn';
  dashBtn.textContent = 'DASH';
  dashBtn.style.cssText =
    'position:fixed;bottom:228px;right:28px;padding:9px 15px;border-radius:999px;' +
    'border:2px solid #f97316;background:rgba(124,45,18,0.92);color:#ffedd5;' +
    'font-weight:900;font-size:12px;z-index:30;';
  document.body.appendChild(dashBtn);

  // 3. DECOY Button (Drop a fake prop to bait Seekers)
  const decoyBtn = document.createElement('button');
  decoyBtn.id = 'decoyBtn';
  decoyBtn.textContent = 'DECOY';
  decoyBtn.style.cssText =
    'position:fixed;bottom:272px;right:28px;padding:9px 14px;border-radius:999px;' +
    'border:2px solid #a855f7;background:rgba(59,7,100,0.92);color:#f3e8ff;' +
    'font-weight:900;font-size:12px;z-index:30;';
  document.body.appendChild(decoyBtn);

  let dashReady = true;
  let decoyReady = true;
  let shakeTime = 0;
  const decoys = [];

  function triggerFlash(color = 'rgba(255,255,255,0.65)') {
    flash.style.background = color;
    flash.style.opacity = '1';
    setTimeout(() => { flash.style.opacity = '0'; }, 140);
  }

  dashBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || !me.alive || !dashReady || window.GAME.blocked) return;

    dashReady = false;
    dashBtn.textContent = 'DASH CD';
    shakeTime = 8;
    triggerFlash('rgba(250,204,21,0.35)');

    const fx = Math.sin(state.yaw), fz = Math.cos(state.yaw);
    for (let step = 0; step < 10; step++) {
      const nx = me.rig.root.position.x + fx * 0.65;
      const nz = me.rig.root.position.z + fz * 0.65;
      if (hitsBuilding && hitsBuilding(nx, nz)) break;
      me.rig.root.position.x = nx;
      me.rig.root.position.z = nz;
    }

    setTimeout(() => {
      dashReady = true;
      dashBtn.textContent = 'DASH';
    }, 3200);
  });

  decoyBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || !me.alive || !decoyReady || window.GAME.blocked) return;

    decoyReady = false;
    decoyBtn.textContent = 'DECOY CD';

    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.4, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
    );
    box.position.y = 0.7;
    g.add(box);
    g.position.set(
      me.rig.root.position.x - Math.sin(state.yaw) * 2.2,
      0,
      me.rig.root.position.z - Math.cos(state.yaw) * 2.2
    );
    scene.add(g);
    decoys.push({ mesh: g, ttl: 140 });

    setTimeout(() => {
      decoyReady = true;
      decoyBtn.textContent = 'DECOY';
    }, 6000);
  });

  // 4. Hook KO burst into camera shake + flash & update decoys
  const deadTrack = new Map();
  (state.players || []).forEach((p, i) => deadTrack.set(i, p.alive));

  setInterval(() => {
    if (window.GAME.blocked) return;

    (state.players || []).forEach((p, i) => {
      const prev = deadTrack.get(i);
      if (prev === true && p.alive === false) {
        shakeTime = 16;
        triggerFlash('rgba(220,38,38,0.45)');
      }
      deadTrack.set(i, p.alive);
    });

    for (let i = decoys.length - 1; i >= 0; i--) {
      decoys[i].ttl--;
      decoys[i].mesh.rotation.y += 0.04;
      if (decoys[i].ttl <= 0) {
        scene.remove(decoys[i].mesh);
        decoys.splice(i, 1);
      }
    }

    if (shakeTime > 0) {
      shakeTime--;
      camera.position.x += (Math.random() - 0.5) * 0.45;
      camera.position.y += (Math.random() - 0.5) * 0.35;
    }
  }, 60);

  // 5. Next-part loader hook (future part5.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part5.js';
  document.body.appendChild(nextScript);
})();
