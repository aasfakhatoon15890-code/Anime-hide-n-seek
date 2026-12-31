window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Multi-Color Anime Starfield Dome (Single Draw Call, Fog-Proof)
  const STAR_COUNT = 240;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starCols = new Float32Array(STAR_COUNT * 3);

  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef08a),
    new THREE.Color(0xfbcfe8)
  ];

  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const radius = 75 + Math.random() * 65;
    starPos[i * 3] = Math.cos(theta) * radius;
    starPos[i * 3 + 1] = 28 + Math.random() * 58;
    starPos[i * 3 + 2] = Math.sin(theta) * radius;

    const c = palette[i % palette.length];
    starCols[i * 3] = c.r;
    starCols[i * 3 + 1] = c.g;
    starCols[i * 3 + 2] = c.b;
  }

  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));

  const starMat = new THREE.PointsMaterial({
    size: 1.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    fog: false
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // 2. Giant Glowing Anime Moon + Soft Halo
  const moonGroup = new THREE.Group();
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3, fog: false })
  );
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(10.2, 18, 18),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      fog: false
    })
  );
  moonGroup.add(moonCore, moonHalo);
  moonGroup.position.set(58, 56, -88);
  scene.add(moonGroup);

  // 3. Floating Cyber-Anime Sky Rings above Central Plaza
  const skyRingsGroup = new THREE.Group();
  skyRingsGroup.position.set(0, 27, 0);

  const outerSkyRing = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.22, 8, 42),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.68,
      fog: false
    })
  );
  outerSkyRing.rotation.x = Math.PI / 2.25;

  const innerSkyRing = new THREE.Mesh(
    new THREE.TorusGeometry(9.2, 0.16, 8, 36),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.72,
      fog: false
    })
  );
  innerSkyRing.rotation.x = Math.PI / 1.85;
  innerSkyRing.position.y = 2.6;

  skyRingsGroup.add(outerSkyRing, innerSkyRing);
  scene.add(skyRingsGroup);

  // 4. Reusable Anime Shooting Star (Zero Memory Leak)
  const meteorGroup = new THREE.Group();
  const meteorHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
  );
  const meteorTailMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.85,
    fog: false
  });
  const meteorTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 6.5, 6),
    meteorTailMat
  );
  meteorTail.rotation.x = Math.PI / 2;
  meteorTail.position.z = -3.25;

  meteorGroup.add(meteorHead, meteorTail);
  meteorGroup.visible = false;
  scene.add(meteorGroup);

  const meteor = {
    active: false,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    waitTicks: 70
  };

  function launchShootingStar() {
    const startX = (Math.random() - 0.5) * 110;
    const startY = 48 + Math.random() * 24;
    const startZ = (Math.random() - 0.5) * 110;

    const endX = startX + (Math.random() < 0.5 ? 1 : -1) * (45 + Math.random() * 35);
    const endY = startY - (14 + Math.random() * 14);
    const endZ = startZ + (Math.random() < 0.5 ? 1 : -1) * (45 + Math.random() * 35);

    meteor.active = true;
    meteor.life = 36;
    meteor.vx = (endX - startX) / 36;
    meteor.vy = (endY - startY) / 36;
    meteor.vz = (endZ - startZ) / 36;

    meteorGroup.position.set(startX, startY, startZ);
    meteorGroup.lookAt(endX, endY, endZ);
    meteorTailMat.opacity = 0.9;
    meteorGroup.visible = true;
  }

  // 5. Sky Animation Loop
  let skyTick = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    skyTick++;

    starField.rotation.y += 0.0008;
    outerSkyRing.rotation.z += 0.012;
    innerSkyRing.rotation.z -= 0.018;
    skyRingsGroup.position.y = 27 + Math.sin(skyTick * 0.05) * 0.7;

    if (meteor.active) {
      meteor.life--;
      meteorGroup.position.x += meteor.vx;
      meteorGroup.position.y += meteor.vy;
      meteorGroup.position.z += meteor.vz;
      meteorTailMat.opacity = Math.max(0, (meteor.life / 36) * 0.9);
      if (meteor.life <= 0) {
        meteor.active = false;
        meteorGroup.visible = false;
        meteor.waitTicks = 90 + Math.floor(Math.random() * 90);
      }
    } else {
      meteor.waitTicks--;
      if (meteor.waitTicks <= 0) launchShootingStar();
    }
  }, 50);

  // 6. Next-part loader hook (Part 46: Anime Cyber-Synth Background Music & Audio Toggle)
  const nextScript = document.createElement('script');
  nextScript.src = 'part46.js';
  document.body.appendChild(nextScript);
})();
