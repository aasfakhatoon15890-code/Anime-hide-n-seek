window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  if (!state) return;

  // 1. Saved Player Profile (localStorage)
  const PROFILE_KEY = 'anime_prophunt_profile_v1';
  let profile = {
    name: 'Hamza',
    coins: 100,
    skin: 'default',
    weapon: 'katana',
    unlockedSkins: ['default'],
    unlockedWeapons: ['katana']
  };

  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (saved && typeof saved === 'object') {
      profile = Object.assign(profile, saved);
    }
  } catch (_) {}

  function saveProfile() {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  window.GAME.profile = profile;
  window.GAME.saveProfile = saveProfile;

  // 2. Sync Coins with Part 12 Coin HUD
  let lastHudCoins = 0;
  setInterval(() => {
    const coinHud = document.getElementById('coinHud');
    if (!coinHud) return;
    const match = coinHud.textContent.match(/\d+/);
    if (match) {
      const current = parseInt(match[0], 10);
      if (current > lastHudCoins) {
        profile.coins += (current - lastHudCoins);
        saveProfile();
        updateLobbyUI();
      }
      lastHudCoins = current;
    }
  }, 500);

  // 3. Clean Lobby Overlay (No gameplay button clutter!)
  const lobby = document.createElement('div');
  lobby.id = 'animeLobby';
  lobby.style.cssText =
    'position:fixed;inset:0;background:radial-gradient(circle at top,#1e1b4b,#020617 75%);' +
    'color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
    'z-index:200;font-family:system-ui,sans-serif;padding:20px;text-align:center;';

  lobby.innerHTML = `
    <div style="font-size:11px;letter-spacing:2px;color:#38bdf8;font-weight:800;">3D ANIME PROP HUNT</div>
    <h1 style="font-size:28px;margin:4px 0 14px;color:#facc15;text-shadow:0 4px 16px rgba(250,204,21,0.35);">MAIN LOBBY</h1>

    <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(56,189,248,0.4);border-radius:16px;padding:14px 18px;width:100%;max-width:340px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:13px;font-weight:800;">
        <span>PLAYER: <span id="lobbyNameShow" style="color:#38bdf8;"></span></span>
        <span style="color:#facc15;">COINS: <span id="lobbyCoinsShow">0</span></span>
      </div>
      <div style="display:flex;gap:8px;">
        <input id="usernameInput" type="text" maxlength="14" placeholder="अपना Username लिखो..."
          style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff;font-weight:700;font-size:13px;outline:none;">
        <button id="saveNameBtn"
          style="padding:8px 14px;border-radius:10px;border:none;background:#38bdf8;color:#0f172a;font-weight:900;font-size:12px;">SAVE</button>
      </div>
    </div>

    <div id="lobbyMenuRow" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
      <button id="playMatchBtn"
        style="padding:12px 32px;border-radius:999px;border:2px solid #facc15;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font-weight:900;font-size:15px;box-shadow:0 6px 20px rgba(239,68,68,0.45);">
        PLAY MATCH
      </button>
    </div>

    <div id="lobbyExtraArea" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;"></div>
  `;
  document.body.appendChild(lobby);

  // Small Lobby Return Button in HUD (Top Center)
  const backLobbyBtn = document.createElement('button');
  backLobbyBtn.id = 'backLobbyBtn';
  backLobbyBtn.textContent = 'LOBBY';
  backLobbyBtn.style.cssText =
    'position:fixed;top:10px;left:50%;transform:translateX(-50%);padding:5px 14px;border-radius:999px;' +
    'border:1px solid #facc15;background:rgba(15,23,42,0.88);color:#fde047;' +
    'font-weight:900;font-size:11px;z-index:40;';
  document.body.appendChild(backLobbyBtn);

  const nameShow = document.getElementById('lobbyNameShow');
  const coinsShow = document.getElementById('lobbyCoinsShow');
  const nameInput = document.getElementById('usernameInput');

  function updateLobbyUI() {
    if (nameShow) nameShow.textContent = profile.name;
    if (coinsShow) coinsShow.textContent = profile.coins;
    if (nameInput && document.activeElement !== nameInput) nameInput.value = profile.name;
    const roleHud = document.getElementById('roleHud');
    if (roleHud) roleHud.textContent = `${profile.name} • SEEKER`;
  }
  window.GAME.updateLobbyUI = updateLobbyUI;
  updateLobbyUI();

  document.getElementById('saveNameBtn').addEventListener('click', () => {
    const val = (nameInput.value || '').trim();
    if (!val) return;
    profile.name = val;
    saveProfile();
    updateLobbyUI();
  });

  document.getElementById('playMatchBtn').addEventListener('click', () => {
    lobby.style.display = 'none';
  });

  backLobbyBtn.addEventListener('pointerdown', () => {
    updateLobbyUI();
    lobby.style.display = 'flex';
  });

  // 4. Next-part loader hook (Part 16: Skins Shop inside Lobby)
  const nextScript = document.createElement('script');
  nextScript.src = 'part16.js';
  document.body.appendChild(nextScript);
})();
