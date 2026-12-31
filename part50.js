window.GAME = window.GAME || {};
window.GAME.version = '1.0 FINAL (50/50)';
window.GAME.completed = true;

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  const BOSS_KILLS_KEY = 'anime_prophunt_boss_kills_v1';
  let bossKills = parseInt(localStorage.getItem(BOSS_KILLS_KEY) || '0', 10) || 0;

  // 1. Top-Center Boss HP Bar (Visible only during Boss Event)
  const bossHud = document.createElement('div');
  bossHud.id = 'bossHpHud';
  bossHud.style.cssText =
    'position:fixed;top:12px;left:50%;transform:translateX(-50%);width:240px;max-width:62vw;' +
    'background:rgba(2,6,23,0.9);border:2px solid #ef4444;border-radius:12px;padding:6px 10px;' +
    'z-index:120;display:none;pointer-events:none;font-family:system-ui,sans-serif;' +
    'box-shadow:0 0 18px rgba(239,68,68,0.45);';
  bossHud.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <span style="font-size:10px;font-weight:900;color:#fca5a5;letter-spacing:1px;">👹 CYBER-ONI BOSS</span>
      <span id="bossHpText" style="font-size:10px;font-weight:900;color:#fde047;">500 / 500</span>
    </div>
    <div style="width:100%;height:7px;background:#1e293b;border-radius:999px;overflow:hidden;">
      <div id="bossHpFill" style="width:100%;height:100%;background:linear-gradient(90deg,#ef4444,#facc15);transition:width 0.15s;"></div>
    </div>
  `;
  document.body.appendChild(bossHud);

  const bossHpText = document.getElementById('bossHpText');
  const bossHpFill = document.getElementById('bossHpFill');

  // 2. Build 3D Giant Cyber-Oni Boss Model
  const bossGroup = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.65
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.55,
    roughness: 0.3
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  // Torso & Core
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 1.5), armorMat);
  torso.position.y = 3.2;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
  chestCore.position.set(0, 3.3, 0.85);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.8, 1.9, 0.85);
  const legL = new THREE.Mesh(legGeo, armorMat);
  legL.position.set(-0.68, 0.95, 0);
  const legR = legL.clone();
  legR.position.x = 0.68;

  // Shoulders & Arms
  const armGeo = new THREE.BoxGeometry(0.75, 2.3, 0.75);
  const armL = new THREE.Mesh(armGeo, crimsonMat);
  armL.position.set(-1.7, 3.1, 0);
  const armR = armL.clone();
  armR.position.x = 1.7;

  // Horned Oni Head & Glowing Eyes
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), crimsonMat);
  head.position.y = 5.35;

  const hornGeo = new THREE.ConeGeometry(0.22, 1.1, 6);
  const hornL = new THREE.Mesh(hornGeo, glowMat);
  hornL.position.set(-0.55, 6.25, 0.15);
  hornL.rotation.z = 0.35;
  const hornR = hornL.clone();
  hornR.position.x = 0.55;
  hornR.rotation.z = -0.35;

  const eyeGeo = new THREE.BoxGeometry(0.32, 0.14, 0.12);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.3, 5.42, 0.7);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.3;

  // Boss Ground Aura Ring
  const bossAura = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.55, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  bossAura.rotation.x = -Math.PI / 2;
  bossAura.position.y = 0.12;

  bossGroup.add(torso, chestCore, legL, legR, armL, armR, head, hornL, hornR, eyeL, eyeR, bossAura);
  bossGroup.visible = false;
  scene.add(bossGroup);

  const boss = {
    active: false,
    hp: 500,
    maxHp: 500,
    attackTick: 0
  };

  const bossWaves = [];
  const fireworks = [];
  const fwGeo = new THREE.SphereGeometry(0.24, 6, 6);

  // 3. Audio FX (Boss Roar & Victory Fireworks)
  function playBossAudio(kind) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;

      if (kind === 'spawn') {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(52, t + 0.55);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.62);
      } else if (kind === 'victory') {
        const notes = [523.2, 659.2, 784, 1046.5, 1318.5];
        notes.forEach((f, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const st = t + idx * 0.09;
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.15, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.42);
          o.connect(g); g.connect(ctx.destination);
          o.start(st); o.stop(st + 0.45);
        });
      } else if (kind === 'pop') {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(420 + Math.random() * 480, t);
        o.frequency.exponentialRampToValueAtTime(110, t + 0.16);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.2);
      }
    } catch (_) {}
  }

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 2400);
  }

  function updateBossHud() {
    if (!boss.active) {
      bossHud.style.display = 'none';
      return;
    }
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    bossHud.style.display = inLobby ? 'none' : 'block';
    const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
    if (bossHpText) bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
    if (bossHpFill) bossHpFill.style.width = pct + '%';
  }

  // 4. Grand 3D Anime Sky Fireworks Celebration
  const FW_COLORS = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x4ade80, 0xc084fc, 0xfb923c];

  function launchFireworkBurst(cx, cy, cz) {
    const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    playBossAudio('pop');
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
        fog: false
      });
      const m = new THREE.Mesh(fwGeo, mat);
      m.position.set(cx, cy, cz);
      scene.add(m);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 0.25 + Math.random() * 0.38;
      fireworks.push({
        mesh: m,
        mat,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 0.14,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        life: 32
      });
    }
  }

  function triggerVictoryFireworks(x, z) {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const fx = x + (Math.random() - 0.5) * 24;
        const fy = 15 + Math.random() * 12;
        const fz = z + (Math.random() - 0.5) * 24;
        launchFireworkBurst(fx, fy, fz);
      }, i * 360);
    }
  }
  window.GAME.launchFireworks = () => {
    const p = (me && me.rig && me.rig.root) ? me.rig.root.position : { x: 0, z: 0 };
    triggerVictoryFireworks(p.x, p.z);
  };

  // 5. Spawn & Damage Cyber-Oni Boss
  function spawnBoss() {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby || boss.active) return;

    const spots = [[0, -18], [0, 18], [18, 0], [-18, 0]];
    const [bx, bz] = spots[Math.floor(Math.random() * spots.length)];

    boss.active = true;
    boss.hp = boss.maxHp;
    boss.attackTick = 0;
    bossGroup.position.set(bx, 0, bz);
    bossGroup.visible = true;

    updateBossHud();
    playBossAudio('spawn');
    showSub('⚠ CYBER-ONI BOSS SPAWNED! हराकर +250 COINS जीतो');
  }

  function damageBoss(amount, isCrit) {
    if (!boss.active) return;
    boss.hp -= amount;

    if (window.GAME.spawnHitFX) {
      window.GAME.spawnHitFX(
        bossGroup.position.x,
        bossGroup.position.y + 3.4,
        bossGroup.position.z,
        amount,
        !!isCrit
      );
    }

    if (boss.hp <= 0) {
      boss.active = false;
      bossGroup.visible = false;
      bossKills++;
      try { localStorage.setItem(BOSS_KILLS_KEY, String(bossKills)); } catch (_) {}

      updateBossHud();
      playBossAudio('victory');
      triggerVictoryFireworks(bossGroup.position.x, bossGroup.position.z);

      if (window.GAME.profile) {
        window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 250;
        if (window.GAME.saveProfile) window.GAME.saveProfile();
        if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
      }
      if (window.GAME.addXP) window.GAME.addXP(150);

      showSub('🏆 BOSS DEFEATED! +250 COINS & +150 XP!');
    } else {
      updateBossHud();
    }
  }

  // Hook Existing SLASH / SHOOT Button to Damage Boss
  const slashBtn = document.getElementById('slashBtn');
  if (slashBtn) {
    slashBtn.addEventListener('pointerdown', () => {
      if (!boss.active || !me || !me.alive || window.GAME.blocked || state.reloading) return;
      const weapon = (window.GAME.profile && window.GAME.profile.weapon) || 'katana';
      const isGun = weapon === 'pistol' || weapon === 'railgun';
      const range = isGun ? 22 : 8.5;
      const baseDmg = weapon === 'railgun' ? 85 : weapon === 'plasma' ? 70 : weapon === 'crimson' ? 58 : 45;

      const d = Math.hypot(
        bossGroup.position.x - me.rig.root.position.x,
        bossGroup.position.z - me.rig.root.position.z
      );
      if (d <= range) {
        const isCrit = Math.random() < 0.3;
        damageBoss(isCrit ? Math.round(baseDmg * 1.4) : baseDmg, isCrit);
      }
    });
  }

  // Hook DOMAIN NOVA (Part 48 Ultimate) in Capture Phase for Heavy Boss Hit (-160 CRIT)
  function checkUltBossHit() {
    const ultBtn = document.getElementById('ultNovaBtn');
    if (!boss.active || !ultBtn || !ultBtn.textContent.includes('NOVA')) return;
    if (!me || !me.alive || window.GAME.blocked) return;
    const d = Math.hypot(
      bossGroup.position.x - me.rig.root.position.x,
      bossGroup.position.z - me.rig.root.position.z
    );
    if (d <= 18) damageBoss(160, true);
  }
  const ultBtnEl = document.getElementById('ultNovaBtn');
  if (ultBtnEl) ultBtnEl.addEventListener('pointerdown', checkUltBossHit, true);
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'q' || e.key === 'Q') && !e.repeat) checkUltBossHit();
  }, true);

  // First Boss after 20s, then check every 75s
  setTimeout(() => {
    spawnBoss();
    setInterval(spawnBoss, 75000);
  }, 20000);

  // 6. Boss AI Chase, Shockwave Attack & Fireworks Animation Loop
  let animTick = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    animTick++;

    // Update Boss AI
    if (boss.active) {
      updateBossHud();
      chestCore.rotation.y += 0.12;
      bossAura.rotation.z -= 0.08;

      if (me && me.alive && me.rig && me.rig.root) {
        const dx = me.rig.root.position.x - bossGroup.position.x;
        const dz = me.rig.root.position.z - bossGroup.position.z;
        const dist = Math.hypot(dx, dz);

        bossGroup.rotation.y = Math.atan2(dx, dz);

        if (dist > 3.6) {
          const step = 0.11;
          const nx = bossGroup.position.x + (dx / dist) * step;
          const nz = bossGroup.position.z + (dz / dist) * step;
          if (!hitsBuilding || !hitsBuilding(nx, bossGroup.position.z)) bossGroup.position.x = nx;
          if (!hitsBuilding || !hitsBuilding(bossGroup.position.x, nz)) bossGroup.position.z = nz;
        }

        // Walking arm swing
        armL.rotation.x = Math.sin(animTick * 0.25) * 0.45;
        armR.rotation.x = -Math.sin(animTick * 0.25) * 0.45;

        // Every ~4.5s Boss unleashes a ground shockwave ring (Jump to dodge!)
        boss.attackTick++;
        if (boss.attackTick >= 90) {
          boss.attackTick = 0;
          const wGeo = new THREE.RingGeometry(1.0, 1.55, 24);
          const wMat = new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
          });
          const ring = new THREE.Mesh(wGeo, wMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(bossGroup.position.x, 0.2, bossGroup.position.z);
          scene.add(ring);
          bossWaves.push({ mesh: ring, geo: wGeo, mat: wMat, radius: 1.5, hitPlayer: false, life: 24 });
        }
      }
    }

    // Animate Boss Shockwave Rings & Check Jump Dodge
    for (let i = bossWaves.length - 1; i >= 0; i--) {
      const w = bossWaves[i];
      w.life--;
      w.radius += 0.48;
      w.mesh.scale.set(w.radius / 1.5, w.radius / 1.5, 1);
      w.mat.opacity = Math.max(0, (w.life / 24) * 0.9);

      if (!w.hitPlayer && me && me.alive && me.rig && me.rig.root) {
        const p = me.rig.root.position;
        const d = Math.hypot(p.x - w.mesh.position.x, p.z - w.mesh.position.z);
        // Hits player only if on ground near ring edge (Jumping avoids it!)
        if (Math.abs(d - w.radius) < 1.1 && p.y < 1.0) {
          w.hitPlayer = true;
          if (typeof me.hp === 'number') me.hp = Math.max(5, me.hp - 14);
        }
      }

      if (w.life <= 0) {
        scene.remove(w.mesh);
        w.geo.dispose();
        w.mat.dispose();
        bossWaves.splice(i, 1);
      }
    }

    // Animate Victory Sky Fireworks
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.life--;
      f.mesh.position.x += f.vx;
      f.mesh.position.y += f.vy;
      f.mesh.position.z += f.vz;
      f.vy -= 0.015;
      f.mat.opacity = Math.max(0, f.life / 32);
      if (f.life <= 0) {
        scene.remove(f.mesh);
        f.mat.dispose();
        fireworks.splice(i, 1);
      }
    }
  }, 50);

  // 7. Official v1.0 FINAL Stats, Credits & Share Button inside Main Lobby
  const extraArea = document.getElementById('lobbyExtraArea');
  if (extraArea) {
    const finalBtn = document.createElement('button');
    finalBtn.id = 'openFinalStatsBtn';
    finalBtn.textContent = '★ v1.0 FINAL';
    finalBtn.style.cssText =
      'padding:10px 20px;border-radius:999px;border:2px solid #facc15;' +
      'background:linear-gradient(135deg,#0f172a,#312e81);color:#fef08a;' +
      'font-weight:900;font-size:13px;box-shadow:0 0 12px rgba(250,204,21,0.35);';
    extraArea.appendChild(finalBtn);

    const modal = document.createElement('div');
    modal.id = 'finalEditionModal';
    modal.style.cssText =
      'position:fixed;inset:0;background:rgba(2,6,23,0.95);color:#fff;display:none;' +
      'flex-direction:column;align-items:center;justify-content:center;z-index:280;' +
      'padding:16px;font-family:system-ui,sans-serif;';

    modal.innerHTML = `
      <div style="width:100%;max-width:410px;background:linear-gradient(160deg,#0f172a,#1e1b4b);border:2px solid #facc15;border-radius:20px;padding:20px;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,0.65);">
        <div style="font-size:10px;letter-spacing:2.5px;color:#38bdf8;font-weight:900;">OFFICIAL COMPLETE EDITION</div>
        <h2 style="font-size:22px;color:#facc15;margin:4px 0 4px;">ANIME PROP HUNT v1.0</h2>
        <div style="font-size:11px;color:#94a3b8;font-weight:800;margin-bottom:14px;">ALL 50 / 50 PARTS LOADED • LIVE MULTIPLAYER</div>

        <div id="finalStatsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;text-align:left;"></div>

        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button id="shareGameLinkBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#38bdf8;color:#0f172a;font-weight:900;font-size:12px;">SHARE GAME LINK</button>
          <button id="testFireworksBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#facc15;color:#0f172a;font-weight:900;font-size:12px;">FIREWORKS!</button>
        </div>

        <div id="finalShareMsg" style="font-size:11px;color:#4ade80;font-weight:800;min-height:16px;margin-bottom:8px;"></div>
        <button id="closeFinalModalBtn" style="width:100%;padding:10px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:900;font-size:12px;">CLOSE</button>
      </div>
    `;
    document.body.appendChild(modal);

    const grid = document.getElementById('finalStatsGrid');
    const shareMsg = document.getElementById('finalShareMsg');

    function renderFinalStats() {
      const p = window.GAME.profile || {};
      const stats = [
        ['PLAYER', (p.name || 'Player').slice(0, 12), '#38bdf8'],
        ['RANK', `LV.${p.level || 1} • ${p.rank || 'ROOKIE'}`, '#facc15'],
        ['TOTAL COINS', String(p.coins || 0), '#4ade80'],
        ['BOSS KILLS', String(bossKills), '#f43f5e']
      ];
      grid.innerHTML = stats.map(([k, v, col]) =>
        `<div style="background:rgba(15,23,42,0.85);border:1px solid #334155;border-radius:10px;padding:9px 10px;">
          <div style="font-size:9px;color:#94a3b8;font-weight:800;">${k}</div>
          <div style="font-size:13px;color:${col};font-weight:900;margin-top:2px;">${v}</div>
        </div>`
      ).join('');
    }

    finalBtn.addEventListener('click', () => {
      renderFinalStats();
      shareMsg.textContent = '';
      modal.style.display = 'flex';
    });

    document.getElementById('closeFinalModalBtn').addEventListener('click', () => {
      modal.style.display = 'none';
    });

    document.getElementById('testFireworksBtn').addEventListener('click', () => {
      modal.style.display = 'none';
      if (window.GAME.launchFireworks) window.GAME.launchFireworks();
      showSub('🎆 ANIME PROP HUNT v1.0 — 50/50 COMPLETE!');
    });

    document.getElementById('shareGameLinkBtn').addEventListener('click', () => {
      const url = window.location.origin + window.location.pathname;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          shareMsg.textContent = 'गेम का लिंक कॉपी हो गया! दोस्तों को भेजकर साथ खेलो।';
        }).catch(() => {
          shareMsg.textContent = url;
        });
      } else {
        shareMsg.textContent = url;
      }
    });
  }

  console.log('%c ANIME PROP HUNT v1.0 FINAL — ALL 50 PARTS LOADED! ', 'background:#facc15;color:#0f172a;font-weight:900;padding:4px 8px;border-radius:4px;');

  // 8. Final Branding & Splash Screen Hook (Part 51)
  const nextScript = document.createElement('script');
  nextScript.src = 'part51.js';
  document.body.appendChild(nextScript);
})();
