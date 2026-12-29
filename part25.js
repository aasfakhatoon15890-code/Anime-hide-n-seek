window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Anime Glowing Fireflies (Graphics Polish)
  const fireflies = [];
  const ffGeo = new THREE.SphereGeometry(0.11, 6, 6);
  for (let i = 0; i < 28; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xfef08a : 0x38bdf8,
      transparent: true,
      opacity: 0.85
    });
    const m = new THREE.Mesh(ffGeo, mat);
    const bx = (Math.random() - 0.5) * 85;
    const bz = (Math.random() - 0.5) * 85;
    m.position.set(bx, 1.2 + Math.random() * 4.5, bz);
    scene.add(m);
    fireflies.push({
      mesh: m,
      bx,
      bz,
      by: m.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.04 + Math.random() * 0.05
    });
  }

  // 2. Compact Live Online Leaderboard (Top Right)
  const board = document.createElement('div');
  board.id = 'onlineLeaderboard';
  board.style.cssText =
    'position:fixed;top:116px;right:12px;width:138px;background:rgba(2,6,23,0.72);' +
    'border:1px solid rgba(56,189,248,0.55);border-radius:10px;padding:6px 8px;' +
    'color:#fff;font-family:system-ui,sans-serif;font-size:10px;z-index:30;pointer-events:none;';
  board.innerHTML =
    '<div style="font-weight:900;color:#facc15;margin-bottom:4px;letter-spacing:0.5px;">LIVE RANKINGS</div>' +
    '<div id="lbRows" style="display:flex;flex-direction:column;gap:2px;"></div>';
  document.body.appendChild(board);
  const lbRows = document.getElementById('lbRows');

  // 3. Real-Time Online PvP & Leaderboard Sync (MQTT)
  const myPvpId = 'pvp_' + Math.random().toString(36).slice(2, 9);
  const PVP_TOPIC = 'hamza_anime_prophunt_global_v1/pvp';
  const BOARD_TOPIC = 'hamza_anime_prophunt_global_v1/board';
  const scoreMap = new Map();
  let pvpClient = null;
  let myOnlineKO = 0;

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 2000);
  }

  function renderBoard() {
    if (!lbRows) return;
    const now = Date.now();
    const list = [];
    for (const [id, info] of scoreMap.entries()) {
      if (now - info.ts > 9000) {
        scoreMap.delete(id);
        continue;
      }
      list.push(info);
    }
    list.sort((a, b) => b.ko - a.ko);
    lbRows.innerHTML = list.slice(0, 5).map((p, i) =>
      `<div style="display:flex;justify-content:space-between;">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:85px;">${i + 1}. ${p.name}</span>
        <span style="color:#38bdf8;font-weight:900;">${p.ko} KO</span>
      </div>`
    ).join('');
  }

  function initPvpMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initPvpMQTT, 1200);
      return;
    }
    pvpClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myPvpId,
      clean: true
    });

    pvpClient.on('connect', () => {
      pvpClient.subscribe([PVP_TOPIC, BOARD_TOPIC]);
    });

    pvpClient.on('message', (topic, payload) => {
      try {
        const data = JSON.parse(payload.toString());
        if (!data) return;

        if (topic === BOARD_TOPIC && data.id) {
          scoreMap.set(data.id, { name: data.name || 'Player', ko: data.ko || 0, ts: Date.now() });
          renderBoard();
          return;
        }

        if (topic === PVP_TOPIC && data.from !== myPvpId) {
          if (data.type === 'attack' && me && me.alive && me.rig && me.rig.root) {
            const d = Math.hypot(
              me.rig.root.position.x - data.x,
              me.rig.root.position.z - data.z
            );
            if (d <= (data.range || 5.5)) {
              me.hp = Math.max(0, me.hp - (data.dmg || 30));
              me.leapVy = 0.3;
              showSub(`${data.name} ने तुम्हें हिट किया!`);

              if (me.hp <= 0) {
                me.alive = false;
                pvpClient.publish(PVP_TOPIC, JSON.stringify({
                  type: 'ko',
                  from: myPvpId,
                  killer: data.from,
                  victimName: (window.GAME.profile && window.GAME.profile.name) || 'Player'
                }));
                setTimeout(() => {
                  me.hp = me.maxHp || 100;
                  me.alive = true;
                  me.rig.root.position.set((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60);
                }, 2500);
              }
            }
          } else if (data.type === 'ko' && data.killer === myPvpId) {
            myOnlineKO++;
            if (window.GAME.profile) {
              window.GAME.profile.coins = (window.GAME.profile.coins || 0) + 25;
              if (window.GAME.saveProfile) window.GAME.saveProfile();
              if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
            }
            showSub(`ONLINE KO: ${data.victimName}! +25 COINS`);
          }
        }
      } catch (_) {}
    });

    // Broadcast own leaderboard status every 2.5s
    setInterval(() => {
      const myName = (window.GAME.profile && window.GAME.profile.name) || 'Player';
      scoreMap.set(myPvpId, { name: myName, ko: myOnlineKO, ts: Date.now() });
      renderBoard();
      if (pvpClient && pvpClient.connected) {
        pvpClient.publish(BOARD_TOPIC, JSON.stringify({ id: myPvpId, name: myName, ko: myOnlineKO }));
      }
    }, 2500);
  }
  initPvpMQTT();

  // Hook existing SLASH / SHOOT button to broadcast online attack
  const slashBtn = document.getElementById('slashBtn');
  if (slashBtn) {
    slashBtn.addEventListener('pointerdown', () => {
      if (!pvpClient || !pvpClient.connected || !me || !me.alive || window.GAME.blocked || state.reloading) return;
      const isGun = window.GAME.profile && (window.GAME.profile.weapon === 'pistol' || window.GAME.profile.weapon === 'railgun');
      const range = isGun ? 18 : 5.5;
      const dmg = isGun ? 40 : 35;

      pvpClient.publish(PVP_TOPIC, JSON.stringify({
        type: 'attack',
        from: myPvpId,
        name: (window.GAME.profile && window.GAME.profile.name) || 'Player',
        x: me.rig.root.position.x + Math.sin(state.yaw) * (isGun ? 6 : 2),
        z: me.rig.root.position.z + Math.cos(state.yaw) * (isGun ? 6 : 2),
        range,
        dmg
      }));
    });
  }

  // 4. Animate Fireflies
  let t = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    t += 0.1;
    for (const f of fireflies) {
      f.mesh.position.x = f.bx + Math.sin(t * f.speed * 12 + f.phase) * 1.8;
      f.mesh.position.y = f.by + Math.cos(t * f.speed * 10 + f.phase) * 0.65;
      f.mesh.position.z = f.bz + Math.cos(t * f.speed * 12 + f.phase) * 1.8;
    }
  }, 60);

  // 5. Next-part loader hook (Part 26: Dynamic Weather - Rain & Lightning)
  const nextScript = document.createElement('script');
  nextScript.src = 'part26.js';
  document.body.appendChild(nextScript);
})();
