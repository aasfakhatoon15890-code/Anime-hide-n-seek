window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const profile = window.GAME.profile;
  const saveProfile = window.GAME.saveProfile;
  const updateLobbyUI = window.GAME.updateLobbyUI;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!state || typeof THREE === 'undefined') return;

  // 1. Upgrade 3D Characters: Flowing Anime Cape + Glowing Eyes
  const players = state.players || [];
  const capeRigs = [];

  players.forEach((p, idx) => {
    if (!p.rig || !p.rig.root) return;

    // Flowing Anime Cape / Scarf behind back
    const capeColor = p.isSeeker ? 0xdc2626 : (idx % 2 === 0 ? 0x38bdf8 : 0xa855f7);
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.65, -0.32);

    const capeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.15, 0.06),
      new THREE.MeshStandardMaterial({
        color: capeColor,
        roughness: 0.55,
        side: THREE.DoubleSide
      })
    );
    capeMesh.position.y = -0.55;
    capePivot.add(capeMesh);
    p.rig.root.add(capePivot);

    // Glowing Anime Eyes on Head
    if (p.rig.headPivot) {
      const eyeMat = new THREE.MeshBasicMaterial({
        color: p.isSeeker ? 0xfef08a : 0x38bdf8
      });
      const eyeGeo = new THREE.BoxGeometry(0.11, 0.055, 0.05);
      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.14, 0.05, 0.39);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.14, 0.05, 0.39);
      p.rig.headPivot.add(eyeL, eyeR);
    }

    capeRigs.push({
      player: p,
      pivot: capePivot,
      lastX: p.rig.root.position.x,
      lastZ: p.rig.root.position.z,
      phase: idx * 0.8
    });
  });

  // Animate capes fluttering when running or standing
  let animTick = 0;
  setInterval(() => {
    if (window.GAME.blocked) return;
    animTick += 0.18;

    capeRigs.forEach(c => {
      if (!c.player.alive || !c.player.rig || !c.player.rig.root) {
        c.pivot.visible = false;
        return;
      }
      c.pivot.visible = true;
      const pos = c.player.rig.root.position;
      const speed = Math.hypot(pos.x - c.lastX, pos.z - c.lastZ);
      c.lastX = pos.x;
      c.lastZ = pos.z;

      const moving = speed > 0.04;
      const baseTilt = moving ? 0.55 : 0.12;
      const wave = Math.sin(animTick * (moving ? 2.4 : 1.0) + c.phase) * (moving ? 0.18 : 0.05);
      c.pivot.rotation.x = baseTilt + wave;
    });
  }, 50);

  // 2. Optional Account Login / Data Save (Inside Main Lobby Only)
  if (profile && extraArea) {
    const ACC_PREFIX = 'anime_prophunt_acc_';

    const accBtn = document.createElement('button');
    accBtn.id = 'openAccountBtn';
    accBtn.textContent = 'ACCOUNT SAVE';
    accBtn.style.cssText =
      'padding:10px 20px;border-radius:999px;border:2px solid #22d3ee;' +
      'background:rgba(15,23,42,0.9);color:#cffafe;font-weight:900;font-size:13px;';
    extraArea.appendChild(accBtn);

    const modal = document.createElement('div');
    modal.id = 'accountModal';
    modal.style.cssText =
      'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
      'flex-direction:column;align-items:center;justify-content:center;z-index:265;' +
      'padding:16px;font-family:system-ui,sans-serif;';

    modal.innerHTML = `
      <div style="width:100%;max-width:400px;background:#0f172a;border:2px solid #22d3ee;border-radius:18px;padding:18px;text-align:center;">
        <h2 style="font-size:18px;color:#22d3ee;margin-bottom:6px;">OPTIONAL LOGIN & SAVE</h2>
        <p style="font-size:11px;color:#94a3b8;margin-bottom:14px;">
          बिना लॉगिन के भी खेल सकते हो। डेटा सेव या वापस लोड करने के लिए Username और 4-अंक का PIN डालो।
        </p>

        <input id="accUser" type="text" maxlength="14" placeholder="Username (जैसे: Hamza)"
          style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:13px;margin-bottom:10px;box-sizing:border-box;">
        <input id="accPin" type="password" maxlength="4" placeholder="4-Digit PIN (जैसे: 1234)"
          style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:700;font-size:13px;margin-bottom:12px;box-sizing:border-box;">

        <div id="accMsg" style="font-size:11px;font-weight:800;min-height:16px;margin-bottom:10px;color:#facc15;"></div>

        <div style="display:flex;gap:10px;margin-bottom:12px;">
          <button id="accSaveBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#22c55e;color:#0f172a;font-weight:900;font-size:12px;">SAVE DATA</button>
          <button id="accLoadBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#38bdf8;color:#0f172a;font-weight:900;font-size:12px;">LOGIN / LOAD</button>
        </div>

        <button id="closeAccBtn" style="width:100%;padding:9px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:900;font-size:12px;">CLOSE</button>
      </div>
    `;
    document.body.appendChild(modal);

    const accUser = document.getElementById('accUser');
    const accPin = document.getElementById('accPin');
    const accMsg = document.getElementById('accMsg');

    accBtn.addEventListener('click', () => {
      accUser.value = profile.name || '';
      accPin.value = '';
      accMsg.textContent = '';
      modal.style.display = 'flex';
    });

    document.getElementById('closeAccBtn').addEventListener('click', () => {
      modal.style.display = 'none';
    });

    document.getElementById('accSaveBtn').addEventListener('click', () => {
      const u = (accUser.value || '').trim().toLowerCase();
      const pin = (accPin.value || '').trim();
      if (!u || pin.length < 4) {
        accMsg.textContent = 'Username और 4-अंक का PIN डालो!';
        return;
      }
      profile.name = (accUser.value || '').trim();
      try {
        localStorage.setItem(ACC_PREFIX + u + '_' + pin, JSON.stringify(profile));
        if (saveProfile) saveProfile();
        if (updateLobbyUI) updateLobbyUI();
        accMsg.style.color = '#4ade80';
        accMsg.textContent = 'डेटा सेव हो गया! अब कभी भी इस PIN से लोड कर सकते हो।';
      } catch (_) {
        accMsg.textContent = 'सेव करने में दिक्कत आई।';
      }
    });

    document.getElementById('accLoadBtn').addEventListener('click', () => {
      const u = (accUser.value || '').trim().toLowerCase();
      const pin = (accPin.value || '').trim();
      if (!u || pin.length < 4) {
        accMsg.textContent = 'सही Username और 4-अंक का PIN डालो!';
        return;
      }
      try {
        const raw = localStorage.getItem(ACC_PREFIX + u + '_' + pin);
        if (!raw) {
          accMsg.style.color = '#f87171';
          accMsg.textContent = 'कोई सेव अकाउंट नहीं मिला।';
          return;
        }
        const loaded = JSON.parse(raw);
        Object.assign(profile, loaded);
        if (saveProfile) saveProfile();
        if (updateLobbyUI) updateLobbyUI();
        if (window.GAME.applySkin) window.GAME.applySkin(profile.skin);
        if (window.GAME.applyWeapon) window.GAME.applyWeapon(profile.weapon);
        if (window.GAME.applyUpgrades) window.GAME.applyUpgrades();
        accMsg.style.color = '#4ade80';
        accMsg.textContent = 'लॉगिन सफल! कॉइन, स्किन और रैंक लोड हो गए।';
      } catch (_) {
        accMsg.textContent = 'डेटा लोड नहीं हो सका।';
      }
    });
  }

  // 3. Next-part loader hook (Part 24: Online Live Chat & Quick Emotes)
  const nextScript = document.createElement('script');
  nextScript.src = 'part24.js';
  document.body.appendChild(nextScript);
})();
