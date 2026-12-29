window.GAME = window.GAME || {};

(function () {
  const scene = window.GAME.scene;
  if (!scene || typeof THREE === 'undefined') return;

  // 1. Anime Hemisphere & Rim Lighting (Makes characters & buildings pop)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xfde047, 0.65);
  rimLight.position.set(-45, 55, -35);
  scene.add(rimLight);

  // 2. Glowing Anime Sun + Halo in the Sky
  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(8.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.25 })
  );
  sunGroup.add(sunCore, sunHalo);
  sunGroup.position.set(-55, 68, -75);
  scene.add(sunGroup);

  // 3. 3D Drifting Anime Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82
  });

  function makeCloud(x, y, z) {
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), cloudMat);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), cloudMat);
    p2.position.set(2.6, -0.4, 0.4);
    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), cloudMat);
    p3.position.set(-2.5, -0.5, -0.3);
    g.add(p1, p2, p3);
    g.position.set(x, y, z);
    scene.add(g);
    clouds.push({ mesh: g, speed: 0.04 + Math.random() * 0.04 });
  }

  for (let i = 0; i < 12; i++) {
    makeCloud(
      (Math.random() - 0.5) * 180,
      36 + Math.random() * 14,
      (Math.random() - 0.5) * 180
    );
  }

  // 4. Crisp Road Centerline Markings
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 });
  for (let d = -56; d <= 56; d += 8) {
    if (Math.abs(d) < 8) continue;
    const dashZ = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 3.6), lineMat);
    dashZ.rotation.x = -Math.PI / 2;
    dashZ.position.set(0, 0.05, d);
    scene.add(dashZ);

    const dashX = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.45), lineMat);
    dashX.rotation.x = -Math.PI / 2;
    dashX.position.set(d, 0.05, 0);
    scene.add(dashX);
  }

  // 5. Animate Clouds
  setInterval(() => {
    if (window.GAME.blocked) return;
    for (const c of clouds) {
      c.mesh.position.x += c.speed;
      if (c.mesh.position.x > 100) c.mesh.position.x = -100;
    }
  }, 60);

  // 6. Next-part loader hook (Part 22: Character Visuals & Capes/Animations)
  const nextScript = document.createElement('script');
  nextScript.src = 'part22.js';
  document.body.appendChild(nextScript);
})();
