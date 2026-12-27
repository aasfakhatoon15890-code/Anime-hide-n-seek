window.GAME = window.GAME || {};

(function () {
  const scene = window.GAME.scene;
  const state = window.GAME.state;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!scene || !state || !hitsBuilding || typeof THREE === 'undefined') return;

  // 1. Map Props (Chair, Barrel, Box)
  const extraProps = [];

  function makeProp(type) {
    const g = new THREE.Group();
    if (type === 'chair') {
      const m = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), m); seat.position.y = 0.7;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.2), m); back.position.set(0, 1.2, -0.45);
      g.add(seat, back);
    } else if (type === 'barrel') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.6, 14), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
      b.position.y = 0.8; g.add(b);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.7 }));
      box.position.y = 0.7; g.add(box);
    }
    return g;
  }

  const types = ['chair', 'barrel', 'box'];
  for (let i = 0; i < 30; i++) {
    const t = types[i % types.length];
    let x = 0, z = 0, ok = false;
    for (let k = 0; k < 25; k++) {
      x = (Math.random() - 0.5) * 120;
      z = (Math.random() - 0.5) * 120;
      if (!hitsBuilding(x, z)) { ok = true; break; }
    }
    if (!ok) continue;
    const mesh = makeProp(t);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    scene.add(mesh);
    extraProps.push({ type: t, mesh });
  }

  // 2. Whistle Button
  const whistleBtn = document.createElement('button');
  whistleBtn.textContent = 'WHISTLE';
  whistleBtn.style.cssText =
    'position:fixed;bottom:136px;right:28px;padding:9px 14px;border-radius:999px;' +
    'border:2px solid #facc15;background:rgba(120,53,15,0.92);color:#fde047;' +
    'font-weight:900;font-size:12px;z-index:30;';
  document.body.appendChild(whistleBtn);

  function playWhistle() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(2400, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(3150, ctx.currentTime + 0.16);
      o.frequency.exponentialRampToValueAtTime(2200, ctx.currentTime + 0.45);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.5);
    } catch (_) {}
  }

  whistleBtn.addEventListener('pointerdown', () => {
    if (window.GAME.blocked) return;
    playWhistle();
    whistleBtn.textContent = 'WHISTLING!';
    setTimeout(() => { whistleBtn.textContent = 'WHISTLE'; }, 600);
  });

  // 3. Become Prop Morph Button
  const morphBtn = document.createElement('button');
  morphBtn.textContent = 'BECOME PROP';
  morphBtn.style.cssText =
    'position:fixed;bottom:182px;right:28px;padding:9px 14px;border-radius:999px;' +
    'border:2px solid #38bdf8;background:rgba(15,23,42,0.92);color:#fff;' +
    'font-weight:900;font-size:12px;z-index:30;display:none;';
  document.body.appendChild(morphBtn);

  let nearby = null;
  let disguise = null;

  morphBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || !nearby || window.GAME.blocked) return;

    if (disguise) {
      me.rig.root.remove(disguise);
      disguise = null;
    }
    const m = makeProp(nearby.type);
    me.rig.root.children.forEach(c => { if (c !== me.rig.aura) c.visible = false; });
    me.rig.root.add(m);
    disguise = m;
    morphBtn.textContent = 'AS ' + nearby.type.toUpperCase();
  });

  // 4. Nearby check + Aura pulse
  let tick = 0;
  setInterval(() => {
    const me = state.players && state.players[0];
    if (!me || window.GAME.blocked) return;

    nearby = null;
    for (const p of extraProps) {
      const d = Math.hypot(
        p.mesh.position.x - me.rig.root.position.x,
        p.mesh.position.z - me.rig.root.position.z
      );
      if (d < 4.5) { nearby = p; break; }
    }

    if (nearby) {
      morphBtn.style.display = 'block';
      morphBtn.textContent = 'Become ' + nearby.type;
    } else if (!disguise) {
      morphBtn.style.display = 'none';
    }

    tick += 0.25;
    state.players.forEach(p => {
      if (p.rig && p.rig.aura) {
        const s = 1 + Math.sin(tick + p.id) * 0.08;
        p.rig.aura.scale.set(s, s, 1);
      }
    });
  }, 140);
})();
