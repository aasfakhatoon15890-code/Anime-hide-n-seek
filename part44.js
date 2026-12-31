window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  if (!me || !me.rig || !me.rig.root) return;

  let canDoubleJump = true;
  let wasAirborne = false;
  let airDashTicks = 0;
  let dashDirX = 0;
  let dashDirZ = 0;
  const airRings = [];

  // 1. Anime Double-Jump Audio FX
  function playAirJumpFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(960, t + 0.16);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.21);
    } catch (_) {}
  }

  // 2. Spawn Glowing 3D Air-Ring under Feet
  function spawnAirRing(x, y, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 22), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.15, z);
    scene.add(ring);
    airRings.push({ mesh: ring, mat, life: 16 });
  }

  // 3. Trigger Double Jump + Forward Air Dash
  function tryDoubleJump() {
    if (window.GAME.blocked || !me.alive || !me.rig || !me.rig.root) return;
    const pos = me.rig.root.position;

    // Only trigger when already mid-air and double jump is available
    if (pos.y > 0.35 && canDoubleJump) {
      canDoubleJump = false;
      me.leapVy = 0.56;
      playAirJumpFX();
      spawnAirRing(pos.x, pos.y, pos.z);

      // Subtle forward Air Dash if joystick is being pushed
      const joyMag = Math.hypot(state.joyX || 0, state.joyY || 0);
      if (joyMag > 0.1) {
        const yaw = state.yaw || 0;
        const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
        const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
        dashDirX = (rightX * state.joyX - fwdX * state.joyY) / joyMag;
        dashDirZ = (rightZ * state.joyX - fwdZ * state.joyY) / joyMag;
        airDashTicks = 7;
      }
    }
  }

  // Hook existing Jump Button & Spacebar (Zero new buttons)
  const jumpBtn = document.getElementById('jumpBtn');
  if (jumpBtn) {
    jumpBtn.addEventListener('pointerdown', tryDoubleJump);
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) tryDoubleJump();
  });

  // 4. Update Ground Reset, Air Dash & Ring Animation
  setInterval(() => {
    if (window.GAME.blocked) return;

    if (me.alive && me.rig && me.rig.root) {
      const pos = me.rig.root.position;
      const onGround = pos.y <= 0.18 || (Math.abs(pos.y - 5.5) < 0.22);

      if (onGround && wasAirborne) {
        canDoubleJump = true;
        wasAirborne = false;
      } else if (!onGround) {
        wasAirborne = true;
      }

      // Apply short smooth Air Dash impulse
      if (airDashTicks > 0) {
        airDashTicks--;
        const step = 0.32;
        if (!hitsBuilding || !hitsBuilding(pos.x + dashDirX * step, pos.z)) {
          pos.x += dashDirX * step;
        }
        if (!hitsBuilding || !hitsBuilding(pos.x, pos.z + dashDirZ * step)) {
          pos.z += dashDirZ * step;
        }
      }
    }

    // Animate & clean up Air Rings
    for (let i = airRings.length - 1; i >= 0; i--) {
      const r = airRings[i];
      r.life--;
      r.mesh.scale.multiplyScalar(1.1);
      r.mat.opacity = Math.max(0, (r.life / 16) * 0.92);
      if (r.life <= 0) {
        scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mat.dispose();
        airRings.splice(i, 1);
      }
    }
  }, 40);

  // 5. Next-part loader hook (Part 45: Anime Graphics Polish - Neon Sky Rings & Starfield)
  const nextScript = document.createElement('script');
  nextScript.src = 'part45.js';
  document.body.appendChild(nextScript);
})();
