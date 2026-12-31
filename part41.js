window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  if (!me || !me.rig || !me.rig.root) return;

  // 1. Build 3D Anime Spirit Pet Companion
  const petGroup = new THREE.Group();

  const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), coreMat);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    side: THREE.DoubleSide
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 18), haloMat);
  halo.rotation.x = Math.PI / 2;

  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide
  });
  const wingGeo = new THREE.PlaneGeometry(0.45, 0.24);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.42, 0.04, 0);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.42, 0.04, 0);

  // Cute glowing eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
  const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.1, 0.05, 0.28);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.1, 0.05, 0.28);

  petGroup.add(core, halo, wingL, wingR, eyeL, eyeR);
  petGroup.position.set(
    me.rig.root.position.x + 1.2,
    me.rig.root.position.y + 2.3,
    me.rig.root.position.z
  );
  scene.add(petGroup);

  // Sparkle Trail behind Spirit Pet
  const sparkles = [];
  const sparkleGeo = new THREE.SphereGeometry(0.07, 5, 5);

  function spawnPetSparkle(x, y, z, colorHex) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85
    });
    const m = new THREE.Mesh(sparkleGeo, mat);
    m.position.set(x, y, z);
    scene.add(m);
    sparkles.push({ mesh: m, mat, life: 12 });
  }

  function playSpiritChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(784, t);
      o.frequency.setValueAtTime(1174, t + 0.09);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.24);
    } catch (_) {}
  }

  // 2. Smooth Follow, Danger Color Sensor & Stealth Hide Loop
  const targetPos = new THREE.Vector3();
  let tick = 0;

  setInterval(() => {
    if (window.GAME.blocked) return;
    tick++;

    const isDisguised = window.GAME.currentProp && window.GAME.currentProp !== 'human';
    if (!me.alive || isDisguised) {
      petGroup.visible = false;
      return;
    }
    petGroup.visible = true;

    const p = me.rig.root.position;
    const yaw = state.yaw || 0;

    // Hover cleanly behind player's right shoulder
    const sideX = Math.cos(yaw) * 1.15 - Math.sin(yaw) * 0.75;
    const sideZ = -Math.sin(yaw) * 1.15 - Math.cos(yaw) * 0.75;
    targetPos.set(
      p.x + sideX,
      p.y + 2.35 + Math.sin(tick * 0.16) * 0.24,
      p.z + sideZ
    );

    petGroup.position.lerp(targetPos, 0.22);
    petGroup.rotation.y = yaw;

    // Flap wings & spin halo
    const flap = Math.sin(tick * 0.55) * 0.55;
    wingL.rotation.y = flap;
    wingR.rotation.y = -flap;
    halo.rotation.z += 0.14;

    // Check nearest enemy for Danger Sensor color
    let danger = false;
    for (let i = 1; i < players.length; i++) {
      const e = players[i];
      if (!e.alive || !e.rig || !e.rig.root) continue;
      if (Math.hypot(e.rig.root.position.x - p.x, e.rig.root.position.z - p.z) < 14) {
        danger = true;
        break;
      }
    }

    const activeColor = danger ? 0xf43f5e : 0x38bdf8;
    coreMat.color.setHex(activeColor);
    wingMat.color.setHex(danger ? 0xfda4af : 0xbae6fd);

    if (tick % 4 === 0) {
      spawnPetSparkle(petGroup.position.x, petGroup.position.y, petGroup.position.z, activeColor);
    }

    // Update & clean up sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life--;
      s.mesh.scale.multiplyScalar(0.9);
      s.mat.opacity = Math.max(0, (s.life / 12) * 0.85);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        s.mat.dispose();
        sparkles.splice(i, 1);
      }
    }
  }, 45);

  // 3. Passive Spirit Pet Coin Gift (+15 Coins every 18s while active)
  setInterval(() => {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby || !me.alive) return;

    if (window.GAME.profile) {
      window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 15;
      if (window.GAME.saveProfile) window.GAME.saveProfile();
      if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
    }
    coreMat.color.setHex(0xfacc15);
    playSpiritChime();

    const subEl = document.getElementById('sub');
    if (subEl) {
      subEl.textContent = 'SPIRIT PET FOUND +15 COINS!';
      subEl.style.opacity = '1';
      setTimeout(() => { subEl.style.opacity = '0'; }, 1500);
    }
  }, 18000);

  // 4. Next-part loader hook (Part 42: Ultra Anime Graphics - Neon Billboards & Sakura Petals)
  const nextScript = document.createElement('script');
  nextScript.src = 'part42.js';
  document.body.appendChild(nextScript);
})();
