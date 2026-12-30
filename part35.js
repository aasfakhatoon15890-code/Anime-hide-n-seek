window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  if (!state) return;

  // 1. Live Kill Feed Container (Top-Left, Below Controls — Zero Click Block)
  const feedBox = document.createElement('div');
  feedBox.id = 'animeKillFeed';
  feedBox.style.cssText =
    'position:fixed;top:92px;left:12px;width:210px;display:flex;flex-direction:column;' +
    'gap:5px;z-index:34;pointer-events:none;font-family:system-ui,sans-serif;';
  document.body.appendChild(feedBox);

  // 2. Center Anime Kill Streak Banner
  const streakBanner = document.createElement('div');
  streakBanner.id = 'killStreakBanner';
  streakBanner.style.cssText =
    'position:fixed;top:18%;left:50%;transform:translate(-50%,-50%) scale(0.8);' +
    'padding:8px 22px;border-radius:999px;background:linear-gradient(135deg,#dc2626,#7c3aed);' +
    'border:2px solid #facc15;color:#fff;font-family:system-ui,sans-serif;font-weight:900;' +
    'font-size:18px;letter-spacing:1.5px;text-shadow:0 2px 10px rgba(0,0,0,0.6);' +
    'box-shadow:0 8px 28px rgba(220,38,38,0.55);z-index:150;opacity:0;' +
    'pointer-events:none;transition:opacity 0.2s,transform 0.2s;white-space:nowrap;';
  document.body.appendChild(streakBanner);

  function addFeedItem(killer, victim, badgeText) {
    const row = document.createElement('div');
    row.style.cssText =
      'background:rgba(2,6,23,0.78);border-left:3px solid #f43f5e;border-radius:6px;' +
      'padding:4px 8px;font-size:10px;color:#f8fafc;font-weight:800;' +
      'box-shadow:0 2px 8px rgba(0,0,0,0.35);transition:opacity 0.3s;';
    row.innerHTML =
      `<span style="color:#38bdf8;">${killer}</span> ` +
      `<span style="color:#f43f5e;">[${badgeText || 'KO'}]</span> ` +
      `<span style="color:#fde047;">${victim}</span>`;

    feedBox.appendChild(row);
    while (feedBox.children.length > 4) feedBox.removeChild(feedBox.firstChild);

    setTimeout(() => { row.style.opacity = '0'; }, 3600);
    setTimeout(() => { if (row.parentNode) row.parentNode.removeChild(row); }, 4000);
  }

  function playStreakFX(level) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sawtooth';
      const base = 360 + level * 90;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.85, t + 0.22);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.28);
    } catch (_) {}
  }

  let bannerTimer = null;
  function showStreakBanner(title, bonusCoins) {
    streakBanner.innerHTML = `${title} <span style="color:#fde047;font-size:13px;">+${bonusCoins} COINS</span>`;
    streakBanner.style.opacity = '1';
    streakBanner.style.transform = 'translate(-50%,-50%) scale(1.06)';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      streakBanner.style.opacity = '0';
      streakBanner.style.transform = 'translate(-50%,-50%) scale(0.85)';
    }, 2000);
  }

  // 3. Streak Logic (Resets if 15s pass without a KO or if Player dies)
  const STREAKS = [
    null,
    null,
    { title: 'DOUBLE KO!', bonus: 20, badge: '2x' },
    { title: 'TRIPLE KO!', bonus: 40, badge: '3x' },
    { title: 'RAMPAGE!', bonus: 60, badge: '4x' },
    { title: 'GODLIKE!', bonus: 100, badge: 'MAX' }
  ];

  let currentStreak = 0;
  let lastKOTime = 0;
  let lastKnownKO = 0;

  // 4. Online Kill Feed Sync (MQTT)
  const myFeedId = 'kf_' + Math.random().toString(36).slice(2, 9);
  const FEED_TOPIC = 'hamza_anime_prophunt_global_v1/killfeed';
  let feedClient = null;

  function initFeedMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initFeedMQTT, 1500);
      return;
    }
    feedClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myFeedId,
      clean: true
    });
    feedClient.on('connect', () => {
      feedClient.subscribe(FEED_TOPIC);
    });
    feedClient.on('message', (_t, payload) => {
      try {
        const d = JSON.parse(payload.toString());
        if (!d || d.id === myFeedId) return;
        addFeedItem(d.killer || 'Player', d.victim || 'Target', d.badge || 'KO');
      } catch (_) {}
    });
  }
  initFeedMQTT();

  // 5. Monitor Live KO Score & Player Alive Status
  function getScoreKO() {
    const scoreHud = document.getElementById('scoreHud');
    if (!scoreHud) return 0;
    const m = scoreHud.textContent.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }
  lastKnownKO = getScoreKO();

  setInterval(() => {
    if (window.GAME.blocked) return;

    const me = state.players && state.players[0];
    if (me && !me.alive) {
      currentStreak = 0;
    }

    const now = Date.now();
    if (currentStreak > 0 && now - lastKOTime > 15000) {
      currentStreak = 0;
    }

    const curKO = getScoreKO();
    if (curKO > lastKnownKO) {
      const gained = curKO - lastKnownKO;
      lastKnownKO = curKO;
      currentStreak += gained;
      lastKOTime = now;

      const myName = (window.GAME.profile && window.GAME.profile.name) || 'Player';
      const weapon = (window.GAME.profile && window.GAME.profile.weapon) || 'KATANA';
      const tier = STREAKS[Math.min(currentStreak, STREAKS.length - 1)];
      const badge = tier ? tier.badge : weapon.toUpperCase().slice(0, 6);

      addFeedItem(myName, 'Rival', badge);
      if (feedClient && feedClient.connected) {
        feedClient.publish(FEED_TOPIC, JSON.stringify({
          id: myFeedId,
          killer: myName,
          victim: 'Rival',
          badge
        }));
      }

      if (tier) {
        showStreakBanner(tier.title, tier.bonus);
        playStreakFX(currentStreak);
        if (window.GAME.profile) {
          window.GAME.profile.coins = (window.GAME.profile.coins || 0) + tier.bonus;
          if (window.GAME.saveProfile) window.GAME.saveProfile();
          if (window.GAME.updateLobbyUI) window.GAME.updateLobbyUI();
        }
      }
    }
  }, 300);

  // 6. Next-part loader hook (Part 36: Anime Speed Boost Pads & Nitro Trails)
  const nextScript = document.createElement('script');
  nextScript.src = 'part36.js';
  document.body.appendChild(nextScript);
})();
