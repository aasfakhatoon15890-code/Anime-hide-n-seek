window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  const profile = window.GAME.profile;
  const saveProfile = window.GAME.saveProfile;
  const updateLobbyUI = window.GAME.updateLobbyUI;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!state || !profile || !extraArea) return;

  // 1. Initialize Upgrades & Optimization settings in Profile
  if (!profile.upgrades) {
    profile.upgrades = { speed: 1, hp: 1, katana: 1 };
  }
  if (typeof profile.fastMode !== 'boolean') {
    profile.fastMode = false;
  }

  const MAX_LVL = 5;
  const COSTS = [0, 60, 120, 220, 350];

  function applyUpgrades() {
    const me = state.players && state.players[0];
    if (me) {
      const maxHp = 100 + (profile.upgrades.hp - 1) * 25;
      me.maxHp = maxHp;
      if (me.hp < maxHp) me.hp = maxHp;
    }

    // Apply Katana bonus ammo
    const maxSlash = 10 + (profile.upgrades.katana - 1) * 2;
    state.maxSlashes = maxSlash;
    if (state.slashesLeft < maxSlash && !state.reloading) {
      state.slashesLeft = maxSlash;
      const slashHud = document.getElementById('slashHud');
      if (slashHud) slashHud.textContent = `KATANA: ${state.slashesLeft} / ${maxSlash}`;
    }

    // Apply Performance Optimization Mode
    if (scene && scene.fog) {
      scene.fog.near = profile.fastMode ? 20 : 36;
      scene.fog.far = profile.fastMode ? 65 : 120;
    }
  }

  window.GAME.applyUpgrades = applyUpgrades;
  applyUpgrades();

  // 2. Smooth Extra Speed Loop based on Speed Upgrade Level
  setInterval(() => {
    if (window.GAME.blocked) return;
    const me = state.players && state.players[0];
    if (!me || !me.alive || !me.rig || !me.rig.root) return;

    const bonusLevel = (profile.upgrades.speed || 1) - 1;
    if (bonusLevel <= 0) return;
    if (Math.hypot(state.joyX, state.joyY) < 0.08) return;

    const extraSpeed = bonusLevel * 0.045;
    const fwdX = Math.sin(state.yaw), fwdZ = Math.cos(state.yaw);
    const rightX = Math.cos(state.yaw), rightZ = -Math.sin(state.yaw);
    const mx = (rightX * state.joyX - fwdX * state.joyY) * extraSpeed;
    const mz = (rightZ * state.joyX - fwdZ * state.joyY) * extraSpeed;

    if (!hitsBuilding || !hitsBuilding(me.rig.root.position.x + mx, me.rig.root.position.z)) {
      me.rig.root.position.x += mx;
    }
    if (!hitsBuilding || !hitsBuilding(me.rig.root.position.x, me.rig.root.position.z + mz)) {
      me.rig.root.position.z += mz;
    }
  }, 35);

  // 3. UPGRADES Button inside Main Lobby
  const openUpgBtn = document.createElement('button');
  openUpgBtn.id = 'openUpgradesBtn';
  openUpgBtn.textContent = 'UPGRADES';
  openUpgBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #4ade80;' +
    'background:rgba(15,23,42,0.9);color:#bbf7d0;font-weight:900;font-size:13px;';
  extraArea.appendChild(openUpgBtn);

  // 4. Upgrades & Optimization Modal
  const modal = document.createElement('div');
  modal.id = 'upgradesModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:250;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:420px;background:#0f172a;border:2px solid #4ade80;border-radius:18px;padding:16px;max-height:86vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="font-size:18px;color:#4ade80;">PLAYER UPGRADES</h2>
        <div style="font-size:13px;font-weight:900;color:#facc15;">COINS: <span id="upgCoins">0</span></div>
      </div>

      <div id="upgList" style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;"></div>

      <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div style="text-align:left;">
          <div style="font-size:12px;font-weight:900;color:#38bdf8;">PERFORMANCE MODE</div>
          <div style="font-size:10px;opacity:0.8;">लैग कम करने के लिए FAST मोड ऑन करें</div>
        </div>
        <button id="fastModeToggle" style="padding:7px 14px;border-radius:999px;border:none;font-weight:900;font-size:11px;background:#334155;color:#fff;">HIGH</button>
      </div>

      <button id="closeUpgBtn" style="width:100%;padding:10px;border-radius:12px;border:none;background:#334155;color:#fff;font-weight:900;font-size:13px;">CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  const upgList = document.getElementById('upgList');
  const upgCoins = document.getElementById('upgCoins');
  const fastBtn = document.getElementById('fastModeToggle');

  const ITEMS = [
    { key: 'speed', title: 'RUNNING SPEED', desc: 'दौड़ने की रफ़्तार बढ़ाएँ', color: '#38bdf8' },
    { key: 'hp', title: 'MAX HEALTH (HP)', desc: 'हर लेवल पर +25 HP', color: '#4ade80' },
    { key: 'katana', title: 'KATANA AMMO', desc: 'हर लेवल पर +2 स्लैश', color: '#facc15' }
  ];

  function renderUpgrades() {
    upgCoins.textContent = profile.coins;
    fastBtn.textContent = profile.fastMode ? 'FAST (FPS+)' : 'HIGH';
    fastBtn.style.background = profile.fastMode ? '#22c55e' : '#334155';
    fastBtn.style.color = profile.fastMode ? '#0f172a' : '#fff';

    upgList.innerHTML = '';
    ITEMS.forEach(item => {
      const lvl = profile.upgrades[item.key] || 1;
      const isMax = lvl >= MAX_LVL;
      const price = isMax ? 0 : COSTS[lvl];

      const row = document.createElement('div');
      row.style.cssText =
        'background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;' +
        'display:flex;justify-content:space-between;align-items:center;gap:10px;';

      row.innerHTML = `
        <div style="text-align:left;">
          <div style="font-size:12px;font-weight:900;color:${item.color};">${item.title} • LV ${lvl}/${MAX_LVL}</div>
          <div style="font-size:10px;opacity:0.8;">${item.desc}</div>
        </div>
        <button style="padding:7px 14px;border-radius:10px;border:none;font-weight:900;font-size:11px;background:${
          isMax ? '#22c55e' : '#f59e0b'
        };color:#0f172a;white-space:nowrap;">
          ${isMax ? 'MAXED' : price + ' COINS'}
        </button>
      `;

      row.querySelector('button').addEventListener('click', () => {
        if (isMax) return;
        if (profile.coins >= price) {
          profile.coins -= price;
          profile.upgrades[item.key] = lvl + 1;
          saveProfile();
          applyUpgrades();
          if (updateLobbyUI) updateLobbyUI();
          renderUpgrades();
        } else {
          alert('कॉइन कम हैं! मैप से और कॉइन इकट्ठा करो।');
        }
      });

      upgList.appendChild(row);
    });
  }

  fastBtn.addEventListener('click', () => {
    profile.fastMode = !profile.fastMode;
    saveProfile();
    applyUpgrades();
    renderUpgrades();
  });

  openUpgBtn.addEventListener('click', () => {
    renderUpgrades();
    modal.style.display = 'flex';
  });
  document.getElementById('closeUpgBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // 5. Next-part loader hook (Part 19: Daily Rewards & Missions)
  const nextScript = document.createElement('script');
  nextScript.src = 'part19.js';
  document.body.appendChild(nextScript);
})();
