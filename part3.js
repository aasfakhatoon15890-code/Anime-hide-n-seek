window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Timer & Score HUD
  const timerTag = document.createElement('div');
  timerTag.className = 'tag';
  timerTag.id = 'timerHud';
  timerTag.textContent = 'TIME: 03:00';

  const scoreTag = document.createElement('div');
  scoreTag.className = 'tag';
  scoreTag.id = 'scoreHud';
  scoreTag.textContent = 'KO: 0';

  const hud = document.getElementById('hud');
  if (hud) {
    hud.insertBefore(timerTag, hud.firstChild);
    hud.appendChild(scoreTag);
  }

  // 2. Round End Overlay
  const endBox = document.createElement('div');
  endBox.id = 'roundEndBox';
  endBox.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.86);color:#fff;' +
    'display:none;flex-direction:column;align-items:center;justify-content:center;' +
    'z-index:120;text-align:center;padding:24px;font-family:system-ui,sans-serif;';
  endBox.innerHTML =
    '<h2 id="endTitle" style="font-size:28px;color:#facc15;margin-bottom:8px;">ROUND OVER</h2>' +
    '<p id="endDetail" style="font-size:14px;opacity:0.9;margin-bottom:18px;"></p>' +
    '<button id="restartBtn" style="padding:12px 24px;border-radius:999px;border:2px solid #facc15;' +
    'background:#dc2626;color:#fff;font-weight:900;font-size:14px;">PLAY AGAIN</button>';
  document.body.appendChild(endBox);

  let timeLeft = 180;
  let koCount = 0;
  let roundEnded = false;
  const lastAlive = new Map();

  function resetRound() {
    timeLeft = 180;
    koCount = 0;
    roundEnded = false;
    state.slashesLeft = 10;
    state.reloading = false;

    const slashHud = document.getElementById('slashHud');
    if (slashHud) slashHud.textContent = 'KATANA: 10 / 10';
    if (scoreTag) scoreTag.textContent = 'KO: 0';

    (state.players || []).forEach((p, idx) => {
      p.hp = 100;
      p.alive = true;
      p.fleeTimer = 0;
      p.leapY = 0;
      p.leapVy = 0;
      if (p.rig && p.rig.root) {
        p.rig.root.position.set((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60);
      }
      lastAlive.set(idx, true);
    });
    endBox.style.display = 'none';
  }

  document.getElementById('restartBtn').addEventListener('click', resetRound);

  (state.players || []).forEach((p, idx) => lastAlive.set(idx, p.alive));

  // 3. 1-second Round Loop
  setInterval(() => {
    if (window.GAME.blocked || roundEnded) return;

    // Track KOs
    (state.players || []).forEach((p, idx) => {
      const prev = lastAlive.get(idx);
      if (prev === true && p.alive === false) {
        koCount++;
        if (scoreTag) scoreTag.textContent = `KO: ${koCount}`;
      }
      lastAlive.set(idx, p.alive);
    });

    timeLeft = Math.max(0, timeLeft - 1);
    const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const s = String(timeLeft % 60).padStart(2, '0');
    if (timerTag) timerTag.textContent = `TIME: ${m}:${s}`;

    const aliveHiders = (state.players || []).filter(p => !p.isSeeker && p.alive).length;
    if (timeLeft === 0 || aliveHiders === 0) {
      roundEnded = true;
      const title = document.getElementById('endTitle');
      const detail = document.getElementById('endDetail');
      if (aliveHiders === 0) {
        title.textContent = 'SEEKERS WIN!';
        detail.textContent = `सभी Hiders पकड़े गए • Total KO: ${koCount}`;
      } else {
        title.textContent = 'HIDERS WIN!';
        detail.textContent = `${aliveHiders} Hiders बच गए • Total KO: ${koCount}`;
      }
      endBox.style.display = 'flex';
    }
  }, 1000);

  // 4. Next-part loader hook (future part4.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part4.js';
  document.body.appendChild(nextScript);
})();
