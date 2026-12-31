window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const XP_KEY = 'anime_prophunt_rank_v1';

  // 1. Load & Sync Persistent XP / Level Data
  let rankData = { level: 1, xp: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(XP_KEY) || 'null');
    if (saved && typeof saved.level === 'number' && typeof saved.xp === 'number') {
      rankData = { level: Math.max(1, saved.level), xp: Math.max(0, saved.xp) };
    }
  } catch (_) {}

  if (window.GAME.profile && typeof window.GAME.profile.level === 'number') {
    if (window.GAME.profile.level > rankData.level) {
      rankData.level = window.GAME.profile.level;
      rankData.xp = window.GAME.profile.xp || 0;
    }
  }

  function xpNeeded(lv) {
    return lv * 100;
  }

  function getRankInfo(lv) {
    if (lv >= 15) return { title: 'LEGEND', color: '#facc15' };
    if (lv >= 10) return { title: 'KAGE', color: '#f43f5e' };
    if (lv >= 6) return { title: 'SHADOW', color: '#c084fc' };
    if (lv >= 3) return { title: 'SHINOBI', color: '#38bdf8' };
    return { title: 'ROOKIE', color: '#94a3b8' };
  }

  function saveRankData() {
    try { localStorage.setItem(XP_KEY, JSON.stringify(rankData)); } catch (_) {}
    if (window.GAME.profile) {
      window.GAME.profile.level = rankData.level;
      window.GAME.profile.xp = rankData.xp;
      window.GAME.profile.rank = getRankInfo(rankData.level).title;
      if (window.GAME.saveProfile) window.GAME.saveProfile();
    }
  }

  // 2. Compact Rank + XP Bar Tag inside Existing HUD
  const rankTag = document.createElement('div');
  rankTag.className = 'tag';
  rankTag.id = 'rankHud';
  rankTag.style.cssText =
    'display:inline-flex;flex-direction:column;gap:3px;min-width:112px;vertical-align:middle;';
  rankTag.innerHTML = `
    <div id="rankHudText" style="font-size:10px;font-weight:900;letter-spacing:0.5px;">LV.1 • ROOKIE</div>
    <div style="width:100%;height:4px;background:rgba(15,23,42,0.9);border-radius:999px;overflow:hidden;">
      <div id="rankXpFill" style="width:0%;height:100%;background:#facc15;transition:width 0.25s;"></div>
    </div>
  `;
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(rankTag);

  const rankTextEl = document.getElementById('rankHudText');
  const rankFillEl = document.getElementById('rankXpFill');

  function updateRankUI() {
    const info = getRankInfo(rankData.level);
    const pct = Math.min(100, Math.round((rankData.xp / xpNeeded(rankData.level)) * 100));
    rankTag.style.borderColor = info.color;
    if (rankTextEl) {
      rankTextEl.textContent = `LV.${rankData.level} • ${info.title}`;
      rankTextEl.style.color = info.color;
    }
    if (rankFillEl) {
      rankFillEl.style.width = pct + '%';
      rankFillEl.style.background = info.color;
    }
  }

  // 3. Level-Up Golden Banner Overlay (Non-blocking)
  const lvBanner = document.createElement('div');
  lvBanner.id = 'levelUpBanner';
  lvBanner.style.cssText =
    'position:fixed;top:24%;left:50%;transform:translate(-50%,-50%) scale(0.8);' +
    'padding:10px 24px;border-radius:16px;background:linear-gradient(135deg,#0f172a,#312e81);' +
    'border:2px solid #facc15;color:#fff;font-family:system-ui,sans-serif;text-align:center;' +
    'box-shadow:0 10px 30px rgba(250,204,21,0.45);z-index:165;opacity:0;' +
    'pointer-events:none;transition:opacity 0.22s,transform 0.22s;';
  document.body.appendChild(lvBanner);

  let bannerTimeout = null;
  function showLevelUpBanner(lv, rankInfo) {
    lvBanner.innerHTML =
      `<div style="font-size:10px;letter-spacing:2px;color:#fde047;font-weight:900;">LEVEL UP!</div>` +
      `<div style="font-size:20px;font-weight:900;color:${rankInfo.color};margin:2px 0;">LV.${lv} ${rankInfo.title}</div>` +
      `<div style="font-size:11px;font-weight:800;color:#4ade80;">+100 BONUS COINS</div>`;
    lvBanner.style.opacity = '1';
    lvBanner.style.transform = 'translate(-50%,-50%) scale(1.04)';
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      lvBanner.style.opacity = '0';
      lvBanner.style.transform = 'translate(-50%,-50%) scale(0.85)';
    }, 2600);
  }

  // 4. 3D Golden Level-Up Pillar & Shockwave Rings + Fanfare Audio
  const burstItems = [];

  function playLevelUpFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [523.2, 659.2, 783.9, 1046.5];
      notes.forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const t = ctx.currentTime + idx * 0.08;
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.15, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.38);
      });
    } catch (_) {}
  }

  function spawnLevelUpBurst() {
    const me = state.players && state.players[0];
    if (!me || !me.rig || !me.rig.root) return;
    const p = me.rig.root.position;

    // Tall Golden Light Pillar
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 18, 16, 1, true), pMat);
    pillar.position.set(p.x, p.y + 9, p.z);
    scene.add(pillar);
    burstItems.push({ mesh: pillar, mat: pMat, kind: 'pillar', life: 32 });

    // Expanding Halo Rings
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0x38bdf8 : 0xfef08a,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 22), rMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.5 + i * 0.9, p.z);
      scene.add(ring);
      burstItems.push({ mesh: ring, mat: rMat, kind: 'ring', life: 28 });
    }
  }

  // 5. Public XP Function (Reusable by Part 48-50 too)
  function addXP(amount) {
    if (!amount || amount <= 0) return;
    rankData.xp += amount;

    let leveledUp = false;
    while (rankData.xp >= xpNeeded(rankData.level)) {
      rankData.xp -= xpNeeded(rankData.level);
      rankData.level++;
      leveledUp = true;

      if (window.GAME.profile) {
        window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 100;
        if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
      }
    }

    saveRankData();
    updateRankUI();

    if (leveledUp) {
      const info = getRankInfo(rankData.level);
      showLevelUpBanner(rankData.level, info);
      playLevelUpFX();
      spawnLevelUpBurst();
    }
  }
  window.GAME.addXP = addXP;

  // 6. Track KOs & Active Playtime for XP + Animate Level-Up Burst
  function getScoreKO() {
    const scoreHud = document.getElementById('scoreHud');
    if (!scoreHud) return 0;
    const m = scoreHud.textContent.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  let lastKO = getScoreKO();
  let secCounter = 0;

  setInterval(() => {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby) return;

    const me = state.players && state.players[0];
    if (!me || !me.alive) return;

    // XP on KO (+45 XP per KO)
    const curKO = getScoreKO();
    if (curKO > lastKO) {
      addXP((curKO - lastKO) * 45);
      lastKO = curKO;
    }

    // Passive XP every 10s (+15 XP if hiding as Prop, +10 XP otherwise)
    secCounter++;
    if (secCounter >= 10) {
      secCounter = 0;
      const isProp = window.GAME.currentProp && window.GAME.currentProp !== 'human';
      addXP(isProp ? 15 : 10);
    }
  }, 1000);

  setInterval(() => {
    if (window.GAME.blocked || burstItems.length === 0) return;

    for (let i = burstItems.length - 1; i >= 0; i--) {
      const b = burstItems[i];
      b.life--;
      if (b.kind === 'pillar') {
        b.mesh.rotation.y += 0.14;
        b.mesh.scale.x *= 1.03;
        b.mesh.scale.z *= 1.03;
        b.mat.opacity = Math.max(0, (b.life / 32) * 0.55);
      } else {
        b.mesh.scale.multiplyScalar(1.08);
        b.mesh.position.y += 0.14;
        b.mat.opacity = Math.max(0, (b.life / 28) * 0.9);
      }

      if (b.life <= 0) {
        scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        burstItems.splice(i, 1);
      }
    }
  }, 45);

  saveRankData();
  updateRankUI();

  // 7. Next-part loader hook (Part 48: Anime Ultimate Ability - Domain Nova)
  const nextScript = document.createElement('script');
  nextScript.src = 'part48.js';
  document.body.appendChild(nextScript);
})();
