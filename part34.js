window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  if (!state) return;

  const ROUND_DURATION = 120; // 2 minutes per round
  let timeLeft = ROUND_DURATION;
  let roundNum = 1;
  let roundStartKO = 0;
  let inIntermission = false;

  // 1. Round Timer Tag in HUD (No extra buttons)
  const timerTag = document.createElement('div');
  timerTag.className = 'tag';
  timerTag.id = 'roundTimerHud';
  timerTag.textContent = 'R1 • 02:00';
  timerTag.style.borderColor = '#facc15';
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(timerTag);

  // 2. Round Complete Banner Overlay
  const banner = document.createElement('div');
  banner.id = 'roundSummaryBanner';
  banner.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.78);display:none;' +
    'align-items:center;justify-content:center;z-index:160;pointer-events:none;' +
    'font-family:system-ui,sans-serif;color:#fff;padding:16px;';

  banner.innerHTML = `
    <div style="width:100%;max-width:340px;background:linear-gradient(145deg,#0f172a,#1e1b4b);border:2px solid #facc15;border-radius:18px;padding:18px;text-align:center;box-shadow:0 12px 35px rgba(0,0,0,0.6);">
      <div id="rsTitle" style="font-size:11px;letter-spacing:2px;color:#38bdf8;font-weight:900;">ROUND 1 COMPLETE</div>
      <h2 style="font-size:24px;margin:4px 0 12px;color:#facc15;">VICTORY REWARD!</h2>
      <div style="display:flex;justify-content:space-around;background:rgba(15,23,42,0.85);border-radius:12px;padding:10px;margin-bottom:12px;">
        <div>
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">ROUND KO</div>
          <div id="rsKO" style="font-size:20px;font-weight:900;color:#f43f5e;">0</div>
        </div>
        <div>
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">COINS WON</div>
          <div id="rsCoins" style="font-size:20px;font-weight:900;color:#4ade80;">+50</div>
        </div>
      </div>
      <div style="font-size:11px;color:#cbd5e1;font-weight:700;">अगला राउंड शुरू हो रहा है...</div>
    </div>
  `;
  document.body.appendChild(banner);

  function getCurrentTotalKO() {
    const scoreHud = document.getElementById('scoreHud');
    if (!scoreHud) return 0;
    const m = scoreHud.textContent.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function playRoundSound(isWin) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;

      if (isWin) {
        o.type = 'triangle';
        o.frequency.setValueAtTime(523, t);
        o.frequency.setValueAtTime(659, t + 0.1);
        o.frequency.setValueAtTime(784, t + 0.2);
        o.frequency.setValueAtTime(1046, t + 0.3);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.58);
      } else {
        // Countdown tick
        o.type = 'sine';
        o.frequency.setValueAtTime(880, t);
        g.gain.setValueAtTime(0.07, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.09);
      }
    } catch (_) {}
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function finishRound() {
    inIntermission = true;
    const totalKO = getCurrentTotalKO();
    const roundKO = Math.max(0, totalKO - roundStartKO);
    const reward = 50 + roundKO * 15;

    if (window.GAME.profile) {
      window.GAME.profile.coins = (window.GAME.profile.coins || 0) + reward;
      if (window.GAME.saveProfile) window.GAME.saveProfile();
      if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
    }

    document.getElementById('rsTitle').textContent = `ROUND ${roundNum} COMPLETE`;
    document.getElementById('rsKO').textContent = roundKO;
    document.getElementById('rsCoins').textContent = `+${reward}`;
    banner.style.display = 'flex';
    playRoundSound(true);

    setTimeout(() => {
      banner.style.display = 'none';
      roundNum++;
      timeLeft = ROUND_DURATION;
      roundStartKO = getCurrentTotalKO();
      inIntermission = false;

      // Restore Player HP for the new round
      const me = state.players && state.players[0];
      if (me) {
        me.hp = me.maxHp || 100;
        me.alive = true;
      }

      timerTag.style.borderColor = '#facc15';
      timerTag.style.color = '#fff';
      timerTag.textContent = `R${roundNum} • ${formatTime(timeLeft)}`;
    }, 4000);
  }

  // 3. 1-Second Round Countdown Loop (Pauses automatically in Lobby)
  setInterval(() => {
    const lobby = document.getElementById('animeLobby');
    const inLobby = lobby && lobby.style.display !== 'none';
    if (window.GAME.blocked || inLobby || inIntermission) return;

    timeLeft--;
    timerTag.textContent = `R${roundNum} • ${formatTime(Math.max(0, timeLeft))}`;

    if (timeLeft <= 10 && timeLeft > 0) {
      timerTag.style.borderColor = '#ef4444';
      timerTag.style.color = '#fca5a5';
      playRoundSound(false);
    }

    if (timeLeft <= 0) {
      finishRound();
    }
  }, 1000);

  // 4. Next-part loader hook (Part 35: Anime Kill Streak & Live Kill Feed)
  const nextScript = document.createElement('script');
  nextScript.src = 'part35.js';
  document.body.appendChild(nextScript);
})();
