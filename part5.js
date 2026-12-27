window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Combo HUD Badge
  const comboBadge = document.createElement('div');
  comboBadge.id = 'comboHud';
  comboBadge.style.cssText =
    'position:fixed;top:86px;right:14px;padding:6px 12px;border-radius:999px;' +
    'background:rgba(127,29,29,0.88);border:2px solid #facc15;color:#fde047;' +
    'font-weight:900;font-size:12px;z-index:25;opacity:0;transition:opacity 0.2s;pointer-events:none;';
  document.body.appendChild(comboBadge);

  const subEl = document.getElementById('sub');
  let subTimer = null;
  let combo = 0;
  let comboDecay = null;

  function speakAnime(jp, romaji) {
    if (subEl) {
      subEl.textContent = `${jp} (${romaji})`;
      subEl.style.opacity = '1';
      clearTimeout(subTimer);
      subTimer = setTimeout(() => { subEl.style.opacity = '0'; }, 2200);
    }
    try {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(jp);
        u.lang = 'ja-JP';
        u.rate = 1.12;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  // 2. Hit Sparks in 3D
  const sparks = [];
  function spawnSparks(pos, color = 0xfacc15) {
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 ? color : 0x38bdf8 })
      );
      m.position.copy(pos);
      m.position.y += 1.4;
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        Math.random() * 0.35 + 0.1,
        (Math.random() - 0.5) * 0.5
      );
      scene.add(m);
      sparks.push({ m, vel, life: 22 });
    }
  }

  // 3. Watch HP drops & KOs for combo + anime voice lines
  const hpTrack = new Map();
  const aliveTrack = new Map();
  (state.players || []).forEach((p, i) => {
    hpTrack.set(i, p.hp);
    aliveTrack.set(i, p.alive);
  });

  const hitQuotes = [
    ['くらえ！', 'Kurae!'],
    ['速すぎる！', 'Hayasugiru!'],
    ['黒閃！', 'Kokusen!']
  ];
  const koQuotes = [
    ['限界突破だ！', 'Genkai Toppa da!'],
    ['任務完了！', 'Ninmu Kanryo!'],
    ['領域展開！', 'Ryoiki Tenkai!']
  ];

  setInterval(() => {
    if (window.GAME.blocked) return;

    (state.players || []).forEach((p, i) => {
      if (i === 0) return;
      const prevHp = hpTrack.get(i);
      const prevAlive = aliveTrack.get(i);

      if (typeof prevHp === 'number' && p.hp < prevHp && p.alive) {
        combo++;
        clearTimeout(comboDecay);
        comboDecay = setTimeout(() => {
          combo = 0;
          comboBadge.style.opacity = '0';
        }, 4000);
        comboBadge.textContent = `COMBO x${combo}`;
        comboBadge.style.opacity = '1';
        spawnSparks(p.rig.root.position, 0xfacc15);
        const q = hitQuotes[combo % hitQuotes.length];
        speakAnime(q[0], q[1]);
      }

      if (prevAlive === true && p.alive === false) {
        spawnSparks(p.rig.root.position, 0xef4444);
        const kq = koQuotes[combo % koQuotes.length];
        speakAnime(kq[0], kq[1]);
      }

      hpTrack.set(i, p.hp);
      aliveTrack.set(i, p.alive);
    });

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.m.position.add(s.vel);
      s.vel.y -= 0.02;
      s.m.rotation.x += 0.25;
      s.m.rotation.y += 0.25;
      s.life--;
      if (s.life <= 0) {
        scene.remove(s.m);
        sparks.splice(i, 1);
      }
    }
  }, 70);

  // 4. Next-part loader hook (future part6.js)
  const nextScript = document.createElement('script');
  nextScript.src = 'part6.js';
  document.body.appendChild(nextScript);
})();
