
window.GAME = window.GAME || {};

(function () {
  const profile = window.GAME.profile;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!profile || !extraArea) return;

  if (!profile.stats) {
    profile.stats = { totalKO: 0, totalCoinsFound: 0 };
  }

  const RANKS = [
    { name: 'GENIN', minKO: 0, color: '#94a3b8', bg: '#334155' },
    { name: 'CHUNIN', minKO: 5, color: '#38bdf8', bg: '#0c4a6e' },
    { name: 'JONIN', minKO: 15, color: '#facc15', bg: '#713f12' },
    { name: 'HASHIRA', minKO: 30, color: '#c084fc', bg: '#4c1d95' },
    { name: 'ANIME LEGEND', minKO: 60, color: '#f43f5e', bg: '#881337' }
  ];

  function getRankInfo(ko) {
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (ko >= RANKS[i].minKO) idx = i;
    }
    const current = RANKS[idx];
    const next = RANKS[idx + 1] || null;
    let pct = 100;
    if (next) {
      pct = Math.min(100, Math.round(((ko - current.minKO) / (next.minKO - current.minKO)) * 100));
    }
    return { current, next, pct };
  }

  // 1. PROFILE Button inside Main Lobby
  const openProfBtn = document.createElement('button');
  openProfBtn.id = 'openProfileBtn';
  openProfBtn.textContent = 'PROFILE';
  openProfBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #c084fc;' +
    'background:rgba(15,23,42,0.9);color:#f3e8ff;font-weight:900;font-size:13px;';
  extraArea.appendChild(openProfBtn);

  // 2. Profile & Rank Card Modal
  const modal = document.createElement('div');
  modal.id = 'profileRankModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:260;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:410px;background:#0f172a;border:2px solid #c084fc;border-radius:18px;padding:18px;text-align:center;">
      <div style="font-size:11px;letter-spacing:1.5px;color:#c084fc;font-weight:800;">PLAYER PROFILE CARD</div>
      <h2 id="profName" style="font-size:22px;margin:4px 0 10px;color:#fff;"></h2>

      <div id="profRankBadge" style="display:inline-block;padding:6px 18px;border-radius:999px;font-weight:900;font-size:13px;margin-bottom:10px;border:2px solid #fff;"></div>

      <div style="margin-bottom:14px;">
        <div style="height:10px;background:#1e293b;border-radius:999px;overflow:hidden;border:1px solid #334155;">
          <div id="profRankBar" style="height:100%;width:0%;background:linear-gradient(90deg,#38bdf8,#c084fc);transition:width 0.3s;"></div>
        </div>
        <div id="profNextText" style="font-size:11px;color:#94a3b8;margin-top:5px;"></div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:16px;text-align:center;">
        <div style="background:#1e293b;border-radius:12px;padding:10px;">
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">TOTAL KO</div>
          <div id="profKO" style="font-size:18px;font-weight:900;color:#f43f5e;">0</div>
        </div>
        <div style="background:#1e293b;border-radius:12px;padding:10px;">
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">COINS BALANCE</div>
          <div id="profCoins" style="font-size:18px;font-weight:900;color:#facc15;">0</div>
        </div>
        <div style="background:#1e293b;border-radius:12px;padding:10px;">
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">SKINS OWNED</div>
          <div id="profSkins" style="font-size:18px;font-weight:900;color:#38bdf8;">1</div>
        </div>
        <div style="background:#1e293b;border-radius:12px;padding:10px;">
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">WEAPONS OWNED</div>
          <div id="profWeapons" style="font-size:18px;font-weight:900;color:#f59e0b;">1</div>
        </div>
      </div>

      <button id="closeProfBtn" style="width:100%;padding:10px;border-radius:12px;border:none;background:#334155;color:#fff;font-weight:900;font-size:13px;">CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  function renderProfileCard() {
    const ko = profile.stats.totalKO || 0;
    const { current, next, pct } = getRankInfo(ko);

    document.getElementById('profName').textContent = profile.name || 'Player';
    const badge = document.getElementById('profRankBadge');
    badge.textContent = 'RANK: ' + current.name;
    badge.style.color = current.color;
    badge.style.background = current.bg;
    badge.style.borderColor = current.color;

    document.getElementById('profRankBar').style.width = pct + '%';
    document.getElementById('profNextText').textContent = next
      ? `अगली रैंक (${next.name}) के लिए ${next.minKO - ko} KO और चाहिए`
      : 'MAX RANK UNLOCKED!';

    document.getElementById('profKO').textContent = ko;
    document.getElementById('profCoins').textContent = profile.coins || 0;
    document.getElementById('profSkins').textContent = (profile.unlockedSkins || ['default']).length;
    document.getElementById('profWeapons').textContent = (profile.unlockedWeapons || ['katana']).length;
  }

  openProfBtn.addEventListener('click', () => {
    renderProfileCard();
    modal.style.display = 'flex';
  });
  document.getElementById('closeProfBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // 3. Next-part loader hook (Part 21: Lobby Settings & Controls)
  const nextScript = document.createElement('script');
  nextScript.src = 'part21.js';
  document.body.appendChild(nextScript);
})();
