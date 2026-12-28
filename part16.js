window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const profile = window.GAME.profile;
  const saveProfile = window.GAME.saveProfile;
  const updateLobbyUI = window.GAME.updateLobbyUI;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!state || !profile || !extraArea || typeof THREE === 'undefined') return;

  const SKINS = [
    { id: 'default', name: 'Classic Seeker', price: 0, suit: 0x1e1b4b, hair: 0xfacc15, aura: 0xef4444, badge: '#64748b' },
    { id: 'goku', name: 'Super Saiyan', price: 50, suit: 0xf97316, hair: 0xfde047, aura: 0xfacc15, badge: '#f97316' },
    { id: 'naruto', name: 'Sage Ninja', price: 100, suit: 0xea580c, hair: 0xfbbf24, aura: 0xfb923c, badge: '#f59e0b' },
    { id: 'gojo', name: 'Limitless Gojo', price: 200, suit: 0x0f172a, hair: 0xf8fafc, aura: 0x38bdf8, badge: '#38bdf8' },
    { id: 'sukuna', name: 'King of Curses', price: 350, suit: 0xf1f5f9, hair: 0xf43f5e, aura: 0xdc2626, badge: '#dc2626' }
  ];

  // Apply chosen skin colors to Player 3D Rig
  function applySkin(skinId) {
    const me = state.players && state.players[0];
    const skin = SKINS.find(s => s.id === skinId) || SKINS[0];
    if (!me || !me.rig) return;

    const { root, headPivot, aura } = me.rig;
    if (root) {
      root.traverse(obj => {
        if (!obj.isMesh || !obj.material || !obj.material.color) return;
        if (obj === aura) return;
        // Head hair cones & cap inside headPivot
        if (headPivot && obj.parent === headPivot) {
          if (obj.geometry && (obj.geometry.type === 'ConeGeometry' || (obj.geometry.type === 'SphereGeometry' && obj.position.y > 0.04))) {
            obj.material.color.setHex(skin.hair);
          }
        } else if (obj.geometry && obj.geometry.type === 'CylinderGeometry') {
          obj.material.color.setHex(skin.suit);
        }
      });
    }
    if (aura && aura.material && aura.material.color) {
      aura.material.color.setHex(skin.aura);
    }
  }
  window.GAME.applySkin = applySkin;
  applySkin(profile.skin || 'default');

  // 1. SKINS SHOP Button inside Main Lobby
  const openShopBtn = document.createElement('button');
  openShopBtn.id = 'openSkinsShopBtn';
  openShopBtn.textContent = 'SKINS SHOP';
  openShopBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #38bdf8;' +
    'background:rgba(15,23,42,0.9);color:#bae6fd;font-weight:900;font-size:13px;';
  extraArea.appendChild(openShopBtn);

  // 2. Skins Shop Modal Overlay
  const modal = document.createElement('div');
  modal.id = 'skinsShopModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:240;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:440px;background:#0f172a;border:2px solid #38bdf8;border-radius:18px;padding:16px;max-height:86vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="font-size:18px;color:#38bdf8;">CHARACTER SKINS</h2>
        <div style="font-size:13px;font-weight:900;color:#facc15;">COINS: <span id="shopCoinsText">0</span></div>
      </div>
      <div id="skinsGrid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px;"></div>
      <button id="closeSkinsBtn" style="width:100%;padding:10px;border-radius:12px;border:none;background:#334155;color:#fff;font-weight:900;font-size:13px;">CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  const grid = document.getElementById('skinsGrid');
  const shopCoinsText = document.getElementById('shopCoinsText');

  function renderSkins() {
    if (!grid) return;
    shopCoinsText.textContent = profile.coins;
    grid.innerHTML = '';

    SKINS.forEach(s => {
      const unlocked = (profile.unlockedSkins || ['default']).includes(s.id);
      const equipped = profile.skin === s.id;

      const card = document.createElement('div');
      card.style.cssText =
        `background:#1e293b;border:2px solid ${equipped ? '#facc15' : '#334155'};` +
        'border-radius:12px;padding:10px;text-align:center;';

      card.innerHTML = `
        <div style="width:32px;height:32px;border-radius:50%;background:${s.badge};margin:0 auto 6px;border:2px solid #fff;"></div>
        <div style="font-size:12px;font-weight:900;margin-bottom:4px;">${s.name}</div>
        <div style="font-size:11px;color:#facc15;margin-bottom:8px;">${unlocked ? 'UNLOCKED' : s.price + ' COINS'}</div>
        <button style="width:100%;padding:6px;border-radius:8px;border:none;font-weight:900;font-size:11px;background:${
          equipped ? '#22c55e' : unlocked ? '#38bdf8' : '#f59e0b'
        };color:#0f172a;">
          ${equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'BUY'}
        </button>
      `;

      card.querySelector('button').addEventListener('click', () => {
        if (unlocked) {
          profile.skin = s.id;
          applySkin(s.id);
          saveProfile();
          renderSkins();
        } else if (profile.coins >= s.price) {
          profile.coins -= s.price;
          profile.unlockedSkins.push(s.id);
          profile.skin = s.id;
          applySkin(s.id);
          saveProfile();
          if (updateLobbyUI) updateLobbyUI();
          renderSkins();
        } else {
          alert('कॉइन कम हैं! मैप से और कॉइन इकट्ठा करो।');
        }
      });

      grid.appendChild(card);
    });
  }

  openShopBtn.addEventListener('click', () => {
    renderSkins();
    modal.style.display = 'flex';
  });
  document.getElementById('closeSkinsBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // 3. Next-part loader hook (Part 17: Weapons & Guns Shop)
  const nextScript = document.createElement('script');
  nextScript.src = 'part17.js';
  document.body.appendChild(nextScript);
})();
