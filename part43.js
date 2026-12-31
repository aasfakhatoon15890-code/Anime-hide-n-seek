window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!state || !extraArea) return;

  const TODAY = new Date().toISOString().slice(0, 10);
  const STORAGE_KEY = 'anime_prophunt_missions_' + TODAY;

  const DEFAULT_MISSIONS = [
    { id: 'ko', title: 'Combat Hunter (3 KO करो)', target: 3, progress: 0, reward: 75, claimed: false, notified: false },
    { id: 'prop', title: 'Prop Master (20s Prop बनकर छुपो)', target: 20, progress: 0, reward: 60, claimed: false, notified: false },
    { id: 'play', title: 'City Survivor (60s गेम खेलो)', target: 60, progress: 0, reward: 50, claimed: false, notified: false }
  ];

  let missions = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    missions = Array.isArray(saved) && saved.length === 3 ? saved : JSON.parse(JSON.stringify(DEFAULT_MISSIONS));
  } catch (_) {
    missions = JSON.parse(JSON.stringify(DEFAULT_MISSIONS));
  }

  function saveMissions() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(missions)); } catch (_) {}
  }

  function playClaimFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'triangle';
      o.frequency.setValueAtTime(587, t);
      o.frequency.setValueAtTime(880, t + 0.08);
      o.frequency.setValueAtTime(1174, t + 0.16);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.36);
    } catch (_) {}
  }

  function showSub(text) {
    const subEl = document.getElementById('sub');
    if (!subEl) return;
    subEl.textContent = text;
    subEl.style.opacity = '1';
    setTimeout(() => { subEl.style.opacity = '0'; }, 2000);
  }

  // 1. MISSIONS Button inside Main Lobby
  const missionBtn = document.createElement('button');
  missionBtn.id = 'openMissionsBtn';
  missionBtn.textContent = 'MISSIONS';
  missionBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #4ade80;' +
    'background:rgba(15,23,42,0.9);color:#bbf7d0;font-weight:900;font-size:13px;';
  extraArea.appendChild(missionBtn);

  // 2. Daily Missions Modal
  const modal = document.createElement('div');
  modal.id = 'missionsModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:272;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:410px;background:#0f172a;border:2px solid #4ade80;border-radius:18px;padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h2 style="font-size:18px;color:#4ade80;margin:0;">DAILY MISSIONS</h2>
        <span style="font-size:10px;color:#94a3b8;font-weight:800;">${TODAY}</span>
      </div>
      <div id="missionsList" style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;"></div>
      <button id="closeMissionsBtn" style="width:100%;padding:10px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:900;font-size:12px;">CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  const listEl = document.getElementById('missionsList');

  function updateBtnBadge() {
    const ready = missions.filter(m => m.progress >= m.target && !m.claimed).length;
    missionBtn.textContent = ready > 0 ? `MISSIONS (${ready}!)` : 'MISSIONS';
    missionBtn.style.borderColor = ready > 0 ? '#facc15' : '#4ade80';
  }

  function renderMissions() {
    if (!listEl) return;
    listEl.innerHTML = '';

    missions.forEach((m, idx) => {
      const done = m.progress >= m.target;
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));

      const card = document.createElement('div');
      card.style.cssText =
        'background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;';

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <div style="font-size:12px;font-weight:800;color:#f8fafc;">${m.title}</div>
          <div style="font-size:11px;font-weight:900;color:#facc15;">+${m.reward} COINS</div>
        </div>
        <div style="height:7px;background:#0f172a;border-radius:999px;overflow:hidden;margin-bottom:8px;">
          <div style="height:100%;width:${pct}%;background:${done ? '#4ade80' : '#38bdf8'};transition:width 0.2s;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:10px;color:#94a3b8;font-weight:800;">${Math.min(m.progress, m.target)} / ${m.target}</span>
          <button data-idx="${idx}" ${(!done || m.claimed) ? 'disabled' : ''}
            style="padding:5px 12px;border-radius:8px;border:none;font-weight:900;font-size:11px;
            background:${m.claimed ? '#334155' : done ? '#4ade80' : '#0f172a'};
            color:${m.claimed ? '#94a3b8' : done ? '#0f172a' : '#64748b'};">
            ${m.claimed ? 'CLAIMED' : done ? 'CLAIM' : 'IN PROGRESS'}
          </button>
        </div>
      `;
      listEl.appendChild(card);
    });

    listEl.querySelectorAll('button[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = missions[Number(btn.dataset.idx)];
        if (!m || m.claimed || m.progress < m.target) return;
        m.claimed = true;
        saveMissions();
        playClaimFX();

        if (window.GAME.profile) {
          window.GAME.profile.coins = (window.GAME.profile.coins || 0) + m.reward;
          if (window.GAME.saveProfile) window.GAME.saveProfile();
          if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
        }
        renderMissions();
        updateBtnBadge();
      });
    });
  }

  missionBtn.addEventListener('click', () => {
    renderMissions();
    modal.style.display = 'flex';
  });

  document.getElementById('closeMissionsBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // 3. Background Progress Tracker (1s loop, pauses in Lobby)
  function getScoreKO() {
    const scoreHud = document.getElementById('scoreHud');
    if (!scoreHud) return 0;
    const match = scoreHud.textContent.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }

  let lastKO = getScoreKO();

  setInterval(() => {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby) return;

    const me = state.players && state.players[0];
    if (!me || !me.alive) return;

    let changed = false;

    // Track KOs
    const curKO = getScoreKO();
    if (curKO > lastKO) {
      const mKo = missions.find(m => m.id === 'ko');
      if (mKo && !mKo.claimed) {
        mKo.progress += (curKO - lastKO);
        changed = true;
      }
      lastKO = curKO;
    }

    // Track Prop Hide Time
    if (window.GAME.currentProp && window.GAME.currentProp !== 'human') {
      const mProp = missions.find(m => m.id === 'prop');
      if (mProp && mProp.progress < mProp.target) {
        mProp.progress++;
        changed = true;
      }
    }

    // Track Survival Playtime
    const mPlay = missions.find(m => m.id === 'play');
    if (mPlay && mPlay.progress < mPlay.target) {
      mPlay.progress++;
      changed = true;
    }

    if (changed) {
      missions.forEach(m => {
        if (m.progress >= m.target && !m.notified && !m.claimed) {
          m.notified = true;
          showSub(`MISSION READY! LOBBY में +${m.reward} COINS क्लेम करो`);
        }
      });
      saveMissions();
      updateBtnBadge();
    }
  }, 1000);

  updateBtnBadge();

  // 4. Next-part loader hook (Part 44: Anime Double Jump & Air Dash)
  const nextScript = document.createElement('script');
  nextScript.src = 'part44.js';
  document.body.appendChild(nextScript);
})();
