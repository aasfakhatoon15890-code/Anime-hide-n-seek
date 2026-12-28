window.GAME = window.GAME || {};

(function () {
  const profile = window.GAME.profile;
  const saveProfile = window.GAME.saveProfile;
  const updateLobbyUI = window.GAME.updateLobbyUI;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!profile || !extraArea) return;

  // 1. Initialize Daily & Mission Progress in Profile
  if (!profile.stats) {
    profile.stats = { totalKO: 0, totalCoinsFound: 0 };
  }
  if (!Array.isArray(profile.claimedMissions)) {
    profile.claimedMissions = [];
  }
  if (typeof profile.lastDailyClaim !== 'number') {
    profile.lastDailyClaim = 0;
  }

  const MISSIONS = [
    { id: 'ko3', title: '3 दुश्मनों को KO करो', key: 'totalKO', target: 3, reward: 100 },
    { id: 'coins50', title: 'मैप से 50 कॉइन इकट्ठा करो', key: 'totalCoinsFound', target: 50, reward: 80 },
    { id: 'ko10', title: '10 दुश्मनों को KO करो', key: 'totalKO', target: 10, reward: 250 },
    { id: 'coins150', title: 'मैप से 150 कॉइन इकट्ठा करो', key: 'totalCoinsFound', target: 150, reward: 200 }
  ];

  // 2. Track Live KO & Coin pickups from HUD
  let lastKO = 0;
  let lastCoin = 0;
  setInterval(() => {
    const scoreHud = document.getElementById('scoreHud');
    if (scoreHud) {
      const m = scoreHud.textContent.match(/\d+/);
      if (m) {
        const cur = parseInt(m[0], 10);
        if (cur > lastKO) {
          profile.stats.totalKO += (cur - lastKO);
          saveProfile();
        }
        lastKO = cur;
      }
    }

    const coinHud = document.getElementById('coinHud');
    if (coinHud) {
      const m = coinHud.textContent.match(/\d+/);
      if (m) {
        const cur = parseInt(m[0], 10);
        if (cur > lastCoin) {
          profile.stats.totalCoinsFound += (cur - lastCoin);
          saveProfile();
        }
        lastCoin = cur;
      }
    }
  }, 800);

  // 3. REWARDS Button inside Main Lobby
  const openRewBtn = document.createElement('button');
  openRewBtn.id = 'openRewardsBtn';
  openRewBtn.textContent = 'REWARDS';
  openRewBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #facc15;' +
    'background:rgba(15,23,42,0.9);color:#fef08a;font-weight:900;font-size:13px;';
  extraArea.appendChild(openRewBtn);

  // 4. Rewards & Missions Modal
  const modal = document.createElement('div');
  modal.id = 'rewardsModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:255;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:430px;background:#0f172a;border:2px solid #facc15;border-radius:18px;padding:16px;max-height:86vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="font-size:18px;color:#facc15;">REWARDS & MISSIONS</h2>
        <div style="font-size:13px;font-weight:900;color:#facc15;">COINS: <span id="rewCoins">0</span></div>
      </div>

      <div style="background:linear-gradient(135deg,#1e1b4b,#312e81);border:1px solid #818cf8;border-radius:12px;padding:12px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div style="text-align:left;">
          <div style="font-size:13px;font-weight:900;color:#fde047;">DAILY BONUS</div>
          <div style="font-size:11px;opacity:0.9;">हर 24 घंटे में +150 कॉइन फ़्री</div>
        </div>
        <button id="claimDailyBtn" style="padding:8px 14px;border-radius:10px;border:none;font-weight:900;font-size:11px;background:#facc15;color:#0f172a;">CLAIM +150</button>
      </div>

      <div id="missionsList" style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;"></div>

      <button id="closeRewBtn" style="width:100%;padding:10px;border-radius:12px;border:none;background:#334155;color:#fff;font-weight:900;font-size:13px;">CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  const rewCoins = document.getElementById('rewCoins');
  const claimDailyBtn = document.getElementById('claimDailyBtn');
  const missionsList = document.getElementById('missionsList');
  const ONE_DAY = 24 * 60 * 60 * 1000;

  function renderRewards() {
    rewCoins.textContent = profile.coins;

    const now = Date.now();
    const canDaily = (now - profile.lastDailyClaim) >= ONE_DAY;
    claimDailyBtn.textContent = canDaily ? 'CLAIM +150' : 'CLAIMED';
    claimDailyBtn.style.background = canDaily ? '#facc15' : '#475569';
    claimDailyBtn.style.color = canDaily ? '#0f172a' : '#cbd5e1';

    missionsList.innerHTML = '';
    MISSIONS.forEach(ms => {
      const val = Math.min(ms.target, profile.stats[ms.key] || 0);
      const done = val >= ms.target;
      const claimed = profile.claimedMissions.includes(ms.id);

      const row = document.createElement('div');
      row.style.cssText =
        'background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;' +
        'display:flex;justify-content:space-between;align-items:center;gap:10px;';

      row.innerHTML = `
        <div style="text-align:left;">
          <div style="font-size:12px;font-weight:900;color:#e2e8f0;">${ms.title}</div>
          <div style="font-size:10px;color:#38bdf8;margin-top:2px;">Progress: ${val} / ${ms.target} • Reward: +${ms.reward}</div>
        </div>
        <button style="padding:7px 12px;border-radius:10px;border:none;font-weight:900;font-size:11px;background:${
          claimed ? '#334155' : done ? '#22c55e' : '#475569'
        };color:${claimed || !done ? '#cbd5e1' : '#0f172a'};white-space:nowrap;">
          ${claimed ? 'DONE' : done ? 'CLAIM' : 'LOCKED'}
        </button>
      `;

      row.querySelector('button').addEventListener('click', () => {
        if (!done || claimed) return;
        profile.coins += ms.reward;
        profile.claimedMissions.push(ms.id);
        saveProfile();
        if (updateLobbyUI) updateLobbyUI();
        renderRewards();
      });

      missionsList.appendChild(row);
    });
  }

  claimDailyBtn.addEventListener('click', () => {
    const now = Date.now();
    if ((now - profile.lastDailyClaim) < ONE_DAY) return;
    profile.lastDailyClaim = now;
    profile.coins += 150;
    saveProfile();
    if (updateLobbyUI) updateLobbyUI();
    renderRewards();
  });

  openRewBtn.addEventListener('click', () => {
    renderRewards();
    modal.style.display = 'flex';
  });
  document.getElementById('closeRewBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // 5. Next-part loader hook (Part 20: Rank System & Profile Card)
  const nextScript = document.createElement('script');
  nextScript.src = 'part20.js';
  document.body.appendChild(nextScript);
})();
