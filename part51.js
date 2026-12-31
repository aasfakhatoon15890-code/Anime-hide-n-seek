window.GAME = window.GAME || {};

(function () {
  // Prevent running twice even if loaded from both index.html and part50.js
  if (window.__PART51_BRANDING_LOADED__) return;
  window.__PART51_BRANDING_LOADED__ = true;

  // 1. High-Impact Inline Anime-Style Poster Artworks (Zero Broken Links, Instant Load)
  const ANIME_CARDS = [
    {
      tag: 'CURSED ENERGY • JUJUTSU STYLE',
      accent: '#38bdf8',
      glow: 'rgba(56,189,248,0.45)',
      svg: `
        <svg viewBox="0 0 360 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="jjkBg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stop-color="#1d4ed8"/>
              <stop offset="55%" stop-color="#1e1b4b"/>
              <stop offset="100%" stop-color="#020617"/>
            </radialGradient>
            <radialGradient id="orbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#e0f2fe"/>
              <stop offset="45%" stop-color="#38bdf8"/>
              <stop offset="100%" stop-color="rgba(168,85,247,0)"/>
            </radialGradient>
          </defs>
          <rect width="360" height="200" fill="url(#jjkBg)"/>
          <circle cx="180" cy="98" r="74" fill="url(#orbGlow)" opacity="0.5"/>
          <circle cx="180" cy="98" r="56" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="10 6" opacity="0.85"/>
          <!-- Spiky Anime Hair Silhouette -->
          <path d="M126 116 L112 74 L138 82 L144 40 L166 64 L182 28 L198 64 L220 42 L224 82 L248 74 L234 116 Z" fill="#f8fafc"/>
          <!-- Head & Blindfold -->
          <path d="M138 106 Q180 156 222 106 L218 88 L142 88 Z" fill="#0f172a"/>
          <rect x="136" y="88" width="88" height="26" rx="4" fill="#020617" stroke="#38bdf8" stroke-width="2"/>
          <!-- Glowing Six-Eyes -->
          <ellipse cx="162" cy="101" rx="11" ry="4.5" fill="#7dd3fc"/>
          <circle cx="162" cy="101" r="2.6" fill="#ffffff"/>
          <ellipse cx="198" cy="101" rx="11" ry="4.5" fill="#7dd3fc"/>
          <circle cx="198" cy="101" r="2.6" fill="#ffffff"/>
          <!-- Jacket Collar -->
          <path d="M116 200 L142 134 L180 148 L218 134 L244 200 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
          <!-- Cursed Energy Sparks -->
          <circle cx="72" cy="54" r="14" fill="url(#orbGlow)"/>
          <circle cx="292" cy="64" r="18" fill="url(#orbGlow)"/>
          <text x="180" y="186" text-anchor="middle" fill="#bae6fd" font-family="system-ui,sans-serif" font-weight="900" font-size="14" letter-spacing="3">INFINITY DOMAIN</text>
        </svg>`
    },
    {
      tag: 'SHINOBI CHAKRA • NARUTO STYLE',
      accent: '#f97316',
      glow: 'rgba(249,115,22,0.48)',
      svg: `
        <svg viewBox="0 0 360 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="narBg" cx="50%" cy="48%" r="65%">
              <stop offset="0%" stop-color="#ea580c"/>
              <stop offset="55%" stop-color="#7c2d12"/>
              <stop offset="100%" stop-color="#09090b"/>
            </radialGradient>
            <radialGradient id="rasengan" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="50%" stop-color="#38bdf8"/>
              <stop offset="100%" stop-color="rgba(56,189,248,0)"/>
            </radialGradient>
          </defs>
          <rect width="360" height="200" fill="url(#narBg)"/>
          <circle cx="180" cy="95" r="76" fill="none" stroke="#facc15" stroke-width="3" opacity="0.35"/>
          <!-- Golden Spiky Shinobi Hair -->
          <path d="M126 98 L108 66 L136 70 L146 36 L168 58 L182 28 L196 58 L216 36 L224 70 L252 66 L234 98 Z" fill="#facc15"/>
          <!-- Headband & Metal Plate -->
          <rect x="134" y="78" width="92" height="18" rx="3" fill="#1e293b"/>
          <rect x="156" y="80" width="48" height="14" rx="2" fill="#cbd5e1"/>
          <path d="M170 87 Q180 81 186 87 Q182 92 175 89" fill="none" stroke="#0f172a" stroke-width="2"/>
          <!-- Face & Whisker Marks -->
          <path d="M142 96 L218 96 L208 134 Q180 152 152 134 Z" fill="#fde68a"/>
          <ellipse cx="164" cy="108" rx="7" ry="4" fill="#0284c7"/>
          <ellipse cx="196" cy="108" rx="7" ry="4" fill="#0284c7"/>
          <path d="M147 116 L158 118 M146 122 L158 123 M213 116 L202 118 M214 122 L202 123" stroke="#9a3412" stroke-width="2"/>
          <!-- Orange Ninja Jacket -->
          <path d="M114 200 L142 138 L180 154 L218 138 L246 200 Z" fill="#f97316" stroke="#0f172a" stroke-width="3"/>
          <!-- Rasengan Energy Sphere -->
          <circle cx="282" cy="118" r="34" fill="url(#rasengan)"/>
          <circle cx="282" cy="118" r="18" fill="none" stroke="#e0f2fe" stroke-width="2"/>
          <text x="180" y="186" text-anchor="middle" fill="#fef08a" font-family="system-ui,sans-serif" font-weight="900" font-size="14" letter-spacing="3">HIDDEN SHINOBI</text>
        </svg>`
    },
    {
      tag: 'DEMON SLASH • KATANA STYLE',
      accent: '#f43f5e',
      glow: 'rgba(244,63,94,0.48)',
      svg: `
        <svg viewBox="0 0 360 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="dsBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#064e3b"/>
              <stop offset="50%" stop-color="#0f172a"/>
              <stop offset="100%" stop-color="#881337"/>
            </linearGradient>
          </defs>
          <rect width="360" height="200" fill="url(#dsBg)"/>
          <!-- Glowing Water & Flame Slash Arcs -->
          <path d="M30 155 Q180 15 330 145" fill="none" stroke="#38bdf8" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
          <path d="M40 165 Q180 35 320 155" fill="none" stroke="#f43f5e" stroke-width="5" stroke-linecap="round"/>
          <!-- Crossed Neon Katanas -->
          <line x1="92" y1="36" x2="268" y2="162" stroke="#f8fafc" stroke-width="6" stroke-linecap="round"/>
          <line x1="268" y1="36" x2="92" y2="162" stroke="#facc15" stroke-width="6" stroke-linecap="round"/>
          <circle cx="180" cy="99" r="32" fill="#020617" stroke="#f43f5e" stroke-width="3"/>
          <text x="180" y="106" text-anchor="middle" fill="#fecdd3" font-family="system-ui,sans-serif" font-weight="900" font-size="22">刃</text>
          <text x="180" y="186" text-anchor="middle" fill="#fda4af" font-family="system-ui,sans-serif" font-weight="900" font-size="14" letter-spacing="3">BREATH OF FLAME</text>
        </svg>`
    },
    {
      tag: 'CYBER TOKYO • PROP HUNT ARENA',
      accent: '#c084fc',
      glow: 'rgba(192,132,252,0.48)',
      svg: `
        <svg viewBox="0 0 360 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="ctBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#312e81"/>
              <stop offset="65%" stop-color="#0f172a"/>
              <stop offset="100%" stop-color="#020617"/>
            </linearGradient>
          </defs>
          <rect width="360" height="200" fill="url(#ctBg)"/>
          <circle cx="180" cy="76" r="46" fill="#facc15" opacity="0.88"/>
          <!-- Tokyo Skyline Silhouette -->
          <rect x="20" y="96" width="38" height="104" fill="#020617" stroke="#38bdf8" stroke-width="1.5"/>
          <rect x="66" y="72" width="44" height="128" fill="#020617" stroke="#f43f5e" stroke-width="1.5"/>
          <rect x="118" y="108" width="36" height="92" fill="#020617" stroke="#c084fc" stroke-width="1.5"/>
          <rect x="208" y="102" width="40" height="98" fill="#020617" stroke="#38bdf8" stroke-width="1.5"/>
          <rect x="256" y="68" width="46" height="132" fill="#020617" stroke="#facc15" stroke-width="1.5"/>
          <rect x="310" y="94" width="34" height="106" fill="#020617" stroke="#f43f5e" stroke-width="1.5"/>
          <!-- Torii Gate Center -->
          <rect x="150" y="114" width="60" height="7" fill="#ef4444"/>
          <rect x="156" y="128" width="48" height="5" fill="#ef4444"/>
          <rect x="160" y="118" width="6" height="54" fill="#dc2626"/>
          <rect x="194" y="118" width="6" height="54" fill="#dc2626"/>
          <text x="180" y="186" text-anchor="middle" fill="#e9d5ff" font-family="system-ui,sans-serif" font-weight="900" font-size="14" letter-spacing="3">ANIME PROP HUNT v1.0</text>
        </svg>`
    }
  ];

  // 2. Inject Keyframe Animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes dnPulseGlow {
      0%, 100% { box-shadow: 0 0 18px rgba(250,204,21,0.45), inset 0 0 10px rgba(56,189,248,0.25); transform: scale(1); }
      50% { box-shadow: 0 0 30px rgba(250,204,21,0.85), inset 0 0 14px rgba(244,63,94,0.4); transform: scale(1.03); }
    }
    @keyframes dnCardPop {
      0% { opacity: 0; transform: scale(0.92) translateY(8px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }
  `;
  document.head.appendChild(style);

  // 3. Fullscreen Splash & Loading Overlay (Prevents Blank Screen Panic)
  const splash = document.createElement('div');
  splash.id = 'danishBrandingSplash';
  splash.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#1e1b4b 0%,#020617 75%);' +
    'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;' +
    'font-family:system-ui,-apple-system,sans-serif;color:#fff;transition:opacity 0.45s ease;';

  splash.innerHTML = `
    <div style="width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:14px;">
      <!-- Top Game Title -->
      <div style="text-align:center;">
        <div style="font-size:10px;font-weight:900;letter-spacing:3px;color:#38bdf8;margin-bottom:3px;">ONLINE 3D MULTIPLAYER</div>
        <h1 style="margin:0;font-size:28px;font-weight:900;letter-spacing:1.5px;background:linear-gradient(90deg,#38bdf8,#facc15,#f43f5e);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">
          ANIME PROP HUNT
        </h1>
      </div>

      <!-- Rotating Anime Art Showcase Frame -->
      <div id="dnAnimeFrame" style="width:100%;aspect-ratio:16/9;border-radius:18px;overflow:hidden;border:2px solid #38bdf8;background:#020617;position:relative;box-shadow:0 12px 36px rgba(56,189,248,0.35);">
        <div id="dnCardSlot" style="width:100%;height:100%;animation:dnCardPop 0.35s ease;"></div>
        <div id="dnCardTag" style="position:absolute;top:10px;left:10px;padding:4px 10px;border-radius:999px;background:rgba(2,6,23,0.82);border:1px solid #38bdf8;font-size:10px;font-weight:900;letter-spacing:1px;color:#e0f2fe;"></div>
      </div>

      <!-- Mini Anime Thumbnail Strip (Shows All 4 Cards Together) -->
      <div id="dnThumbStrip" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:100%;"></div>

      <!-- Creator Official Branding Badge -->
      <div style="padding:9px 22px;border-radius:999px;background:linear-gradient(135deg,#0f172a,#1e1b4b);border:2px solid #facc15;animation:dnPulseGlow 1.8s infinite;text-align:center;">
        <span style="font-size:13px;font-weight:900;letter-spacing:1.5px;color:#fef08a;">
          Made by - MOHD DANISH
        </span>
      </div>

      <!-- Loading Progress & Live Percentage (0% -> 97% -> 98% -> 99% -> 100%) -->
      <div style="width:100%;background:rgba(15,23,42,0.85);border:1px solid #334155;border-radius:14px;padding:12px 14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
          <span id="dnLoadStatus" style="font-size:11px;font-weight:800;color:#cbd5e1;">LOADING ANIME WORLD...</span>
          <span id="dnLoadPct" style="font-size:14px;font-weight:900;color:#facc15;">0%</span>
        </div>
        <div style="width:100%;height:9px;background:#020617;border-radius:999px;overflow:hidden;border:1px solid #1e293b;">
          <div id="dnLoadBar" style="width:0%;height:100%;background:linear-gradient(90deg,#38bdf8,#c084fc,#f43f5e,#facc15);transition:width 0.14s linear;"></div>
        </div>
        <div style="font-size:10px;color:#94a3b8;text-align:center;margin-top:7px;font-weight:700;">
          कृपया थोड़ा इंतज़ार करें, गेम लोड हो रहा है...
        </div>
      </div>
    </div>
  `;

  (document.body || document.documentElement).appendChild(splash);

  const frameEl = document.getElementById('dnAnimeFrame');
  const slotEl = document.getElementById('dnCardSlot');
  const tagEl = document.getElementById('dnCardTag');
  const thumbStrip = document.getElementById('dnThumbStrip');
  const statusEl = document.getElementById('dnLoadStatus');
  const pctEl = document.getElementById('dnLoadPct');
  const barEl = document.getElementById('dnLoadBar');

  // Build 4 mini preview cards so all anime visuals are visible at once
  const thumbEls = ANIME_CARDS.map((card, i) => {
    const t = document.createElement('div');
    t.style.cssText =
      'aspect-ratio:16/9;border-radius:8px;overflow:hidden;border:2px solid #334155;' +
      'background:#020617;opacity:0.65;transition:all 0.2s;';
    t.innerHTML = card.svg;
    thumbStrip.appendChild(t);
    return t;
  });

  let cardIdx = 0;
  function showAnimeCard(index) {
    const c = ANIME_CARDS[index % ANIME_CARDS.length];
    slotEl.style.animation = 'none';
    void slotEl.offsetWidth;
    slotEl.style.animation = 'dnCardPop 0.35s ease';
    slotEl.innerHTML = c.svg;
    tagEl.textContent = c.tag;
    tagEl.style.borderColor = c.accent;
    frameEl.style.borderColor = c.accent;
    frameEl.style.boxShadow = `0 12px 36px ${c.glow}`;

    thumbEls.forEach((el, idx) => {
      const active = idx === (index % ANIME_CARDS.length);
      el.style.borderColor = active ? c.accent : '#334155';
      el.style.opacity = active ? '1' : '0.55';
      el.style.transform = active ? 'scale(1.05)' : 'scale(1)';
    });
  }
  showAnimeCard(0);

  const cardRotator = setInterval(() => {
    cardIdx++;
    showAnimeCard(cardIdx);
  }, 950);

  // 4. Realistic Percentage Sequence (Smoothly steps through 95, 96, 97, 98, 99, 100%)
  const STATUS_STEPS = [
    [0, 'LOADING ANIME HEROES & SKINS...'],
    [22, 'BUILDING 3D NEON TOKYO MAP...'],
    [48, 'CONNECTING LIVE MULTIPLAYER...'],
    [72, 'LOADING WEAPONS, PROPS & BOSS...'],
    [90, 'ALMOST READY...'],
    [97, 'FINALIZING GAME ENGINE...'],
    [100, 'READY! WELCOME TO ANIME PROP HUNT']
  ];

  let pct = 0;
  const loaderTimer = setInterval(() => {
    if (pct < 88) {
      pct += Math.floor(Math.random() * 5) + 3;
      if (pct > 88) pct = 88;
    } else if (pct < 95) {
      pct += 2;
      if (pct > 95) pct = 95;
    } else if (pct < 100) {
      // Steps one by one: 96% -> 97% -> 98% -> 99% -> 100%
      pct += 1;
    }

    pctEl.textContent = pct + '%';
    barEl.style.width = pct + '%';

    for (let i = STATUS_STEPS.length - 1; i >= 0; i--) {
      if (pct >= STATUS_STEPS[i][0]) {
        statusEl.textContent = STATUS_STEPS[i][1];
        break;
      }
    }

    if (pct >= 100) {
      clearInterval(loaderTimer);
      clearInterval(cardRotator);
      pctEl.style.color = '#4ade80';
      setTimeout(() => {
        splash.style.opacity = '0';
        setTimeout(() => {
          if (splash.parentNode) splash.parentNode.removeChild(splash);
        }, 480);
      }, 450);
    }
  }, 110);

  // 5. Permanent Subtle Creator Credit inside Lobby (After Loading Finishes)
  function attachLobbyCredit() {
    const lobby = document.getElementById('animeLobby');
    if (!lobby || document.getElementById('danishLobbyWatermark')) return;
    const credit = document.createElement('div');
    credit.id = 'danishLobbyWatermark';
    credit.textContent = 'Made by - MOHD DANISH';
    credit.style.cssText =
      'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);' +
      'padding:4px 14px;border-radius:999px;background:rgba(2,6,23,0.8);' +
      'border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-size:11px;' +
      'font-weight:900;letter-spacing:1.2px;z-index:260;pointer-events:none;' +
      'font-family:system-ui,sans-serif;';
    lobby.appendChild(credit);
  }
  setTimeout(attachLobbyCredit, 800);
})();
