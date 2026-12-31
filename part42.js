window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Tokyo-Style Neon Anime Billboards (Canvas Textures, Zero Lag)
  const billboards = [];

  function createNeonBillboard(x, y, z, rotY, title, sub, borderHex, glowHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');

    // Dark cyber background
    const grad = ctx.createLinearGradient(0, 0, 512, 192);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 192);

    // Glowing border
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);

    // Main title
    ctx.fillStyle = glowHex;
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = borderHex;
    ctx.shadowBlur = 18;
    ctx.fillText(title, 256, 78);

    // Subtitle
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(sub, 256, 138);

    const tex = new THREE.CanvasTexture(c);
    const screenMat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.6
    });

    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.1, 0.28), frameMat);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 2.85), screenMat);
    front.position.z = 0.16;
    const back = front.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.16;

    // Support poles down to ground
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const poleH = Math.max(2, y - 1.5);
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, poleH, 8), poleMat);
    poleL.position.set(-3.4, -poleH / 2 - 1.4, 0);
    const poleR = poleL.clone();
    poleR.position.x = 3.4;

    g.add(board, front, back, poleL, poleR);
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    scene.add(g);

    billboards.push({ mat: screenMat, phase: Math.random() * Math.PI * 2 });
  }

  createNeonBillboard(-14, 11.5, -14, Math.PI / 4, 'ANIME HUNT', 'LIVE MULTIPLAYER', '#38bdf8', '#e0f2fe');
  createNeonBillboard(14, 11.5, -14, -Math.PI / 4, 'CYBER DOJO', 'TOKYO NIGHTS', '#f43f5e', '#fecdd3');
  createNeonBillboard(-14, 11.5, 14, (3 * Math.PI) / 4, 'RAMEN 24H', 'OPEN ALL NIGHT', '#facc15', '#fef08a');
  createNeonBillboard(14, 11.5, 14, -(3 * Math.PI) / 4, 'PROP ZONE', 'HIDE OR FIGHT', '#c084fc', '#f3e8ff');
  createNeonBillboard(0, 12.5, -44, 0, 'SHIBUYA X', 'SKY ARENA', '#22d3ee', '#cffafe');
  createNeonBillboard(0, 12.5, 44, Math.PI, 'NEON CITY', 'SEASON 1', '#fb7185', '#ffe4e6');

  // 2. Iconic Glowing Japanese Torii Gate on Main Road
  function createToriiGate(x, z, rotY) {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.45,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const neonTrim = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 10), redMat);
    pillarL.position.set(-4.2, 3.8, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 4.2;

    const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 0.45), redMat);
    lowerBar.position.y = 6.2;

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 0.75), redMat);
    topBar.position.y = 7.7;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.28, 0.9), darkMat);
    cap.position.y = 8.15;

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.22), darkMat);
    plaque.position.set(0, 6.95, 0);
    const plaqueGlow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.26), neonTrim);
    plaqueGlow.position.set(0, 6.95, 0);

    g.add(pillarL, pillarR, lowerBar, topBar, cap, plaque, plaqueGlow);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  }
  createToriiGate(0, -33, 0);
  createToriiGate(0, 33, Math.PI);

  // 3. Drifting Sakura Cherry Blossom Petals (Mobile-Optimized Points)
  const PETAL_COUNT = 160;
  const petalGeo = new THREE.BufferGeometry();
  const petalPos = new Float32Array(PETAL_COUNT * 3);
  const petalDrift = new Float32Array(PETAL_COUNT);

  for (let i = 0; i < PETAL_COUNT; i++) {
    petalPos[i * 3] = (Math.random() - 0.5) * 80;
    petalPos[i * 3 + 1] = Math.random() * 18 + 1;
    petalPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
    petalDrift[i] = Math.random() * Math.PI * 2;
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));

  const petalMat = new THREE.PointsMaterial({
    color: 0xf9a8d4,
    size: 0.32,
    transparent: true,
    opacity: 0.85
  });
  const sakuraSystem = new THREE.Points(petalGeo, petalMat);
  scene.add(sakuraSystem);

  // 4. Animate Sakura Petals & Billboard Subtle Shimmer
  let t = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    t += 0.08;

    const me = state.players && state.players[0];
    const px = (me && me.rig && me.rig.root) ? me.rig.root.position.x : 0;
    const pz = (me && me.rig && me.rig.root) ? me.rig.root.position.z : 0;

    const arr = petalGeo.attributes.position.array;
    for (let i = 0; i < PETAL_COUNT; i++) {
      arr[i * 3] += Math.sin(t + petalDrift[i]) * 0.09 + 0.04;
      arr[i * 3 + 1] -= 0.075;
      arr[i * 3 + 2] += Math.cos(t + petalDrift[i]) * 0.07;

      if (arr[i * 3 + 1] < 0.2) {
        arr[i * 3] = px + (Math.random() - 0.5) * 76;
        arr[i * 3 + 1] = 16 + Math.random() * 6;
        arr[i * 3 + 2] = pz + (Math.random() - 0.5) * 76;
      }
    }
    petalGeo.attributes.position.needsUpdate = true;
  }, 55);

  // 5. Next-part loader hook (Part 43: Daily Missions & Coin Milestones in Lobby)
  const nextScript = document.createElement('script');
  nextScript.src = 'part43.js';
  document.body.appendChild(nextScript);
})();
