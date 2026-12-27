window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Japanese Street Lanterns along main roads
  const lanternLights = [];
  const lanternCoords = [
    [-8, -8], [8, -8], [-8, 8], [8, 8],
    [-22, -8], [22, -8], [-22, 8], [22, 8],
    [-8, -22], [8, -22], [-8, 22], [8, 22]
  ];

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });

  lanternCoords.forEach(([x, z]) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.2, 8), poleMat);
    pole.position.y = 2.1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), poleMat);
    arm.position.set(0.4, 4.0, 0);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.65, 10), glowMat.clone());
    lantern.position.set(0.8, 3.6, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 10), capMat);
    cap.position.set(0.8, 4.0, 0);

    g.add(pole, arm, lantern, cap);
    g.position.set(x, 0, z);
    scene.add(g);
    lanternLights.push(lantern);
  });

  // 2. JUMP Button (left side above joystick)
  const jumpBtn = document.createElement('button');
  jumpBtn.id = 'jumpBtn';
  jumpBtn.textContent = 'JUMP';
  jumpBtn.style.cssText =
    'position:fixed;bottom:146px;left:34px;width:72px;height:44px;border-radius:999px;' +
    'border:2px solid #4ade80;background:rgba(20,83,45,0.9);color:#dcfce7;' +
    'font-weight:900;font-size:12px;z-index:30;';
  document.body.appendChild(jumpBtn);

  jumpBtn.addEventListener('pointerdown', () => {
    const me = state.players && state.players[0];
    if (!me || !me.alive || window.GAME.blocked) return;
    if (me.leapY <= 0.05) {
      me.leapVy = 0.42;
    }
  });

  // 3. SKY Mode Button (Day / Sunset / Night)
  const skyBtn = document.createElement('button');
  skyBtn.id = 'skyBtn';
  skyBtn.textContent = 'SKY: DAY';
  skyBtn.style.cssText =
    'position:fixed;top:48px;left:12px;padding:6px 12px;border-radius:999px;' +
    'border:1px solid rgba(255,255,255,0.35);background:rgba(15,23,42,0.85);color:#fff;' +
    'font-weight:800;font-size:11px;z-index:30;';
  document.body.appendChild(skyBtn);

  const skyModes = [
    { name: 'DAY', bg: 0x93c5fd, fog: 0x93c5fd, lantern: 0xfef08a },
    { name: 'SUNSET', bg: 0xfb923c, fog: 0xf97316, lantern: 0xfde047 },
    { name: 'NIGHT', bg: 0x0f172a, fog: 0x0f172a, lantern: 0xfef9c3 }
  ];
  let skyIdx = 0;

  skyBtn.addEventListener('pointerdown', () => {
    if (window.GAME.blocked) return;
    skyIdx = (skyIdx + 1) % skyModes.length;
    const m = skyModes[skyIdx];
    scene.background = new THREE.Color(m.bg);
    if (scene.fog) scene.fog.color.setHex(m.fog);
    lanternLights.forEach(l => l.material.color.setHex(m.lantern));
    skyBtn.textContent = 'SKY: ' + m.name;
  });

  // 4. Next-part loader hook (future part8.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part8.js';
  document.body.appendChild(nextScript);
})();
