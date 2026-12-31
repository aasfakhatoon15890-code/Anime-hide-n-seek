window.GAME = window.GAME || {};

(function () {
  const scene = window.GAME.scene;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!extraArea) return;

  const SETTINGS_KEY = 'anime_prophunt_settings_v1';

  // 1. Load Saved Graphics & Crosshair Settings
  let cfg = {
    graphics: 'HIGH',     // 'LOW' | 'HIGH' | 'ULTRA'
    crosshair: 'RING',    // 'OFF' | 'DOT' | 'PLUS' | 'RING'
    showFps: true
  };

  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (['LOW', 'HIGH', 'ULTRA'].includes(saved.graphics)) cfg.graphics = saved.graphics;
      if (['OFF', 'DOT', 'PLUS', 'RING'].includes(saved.crosshair)) cfg.crosshair = saved.crosshair;
      if (typeof saved.showFps === 'boolean') cfg.showFps = saved.showFps;
    }
  } catch (_) {}

  function saveCfg() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  // 2. Cinematic Vignette Overlay (Enabled on ULTRA Anime HD)
  const vignette = document.createElement('div');
  vignette.id = 'animeVignette';
  vignette.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:12;opacity:0;transition:opacity 0.25s;' +
    'background:radial-gradient(circle,rgba(0,0,0,0) 58%,rgba(2,6,23,0.48) 100%);';
  document.body.appendChild(vignette);

  // 3. Center Pro Anime Crosshair (Non-blocking)
  const crosshairEl = document.createElement('div');
  crosshairEl.id = 'animeCrosshair';
  crosshairEl.style.cssText =
    'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
    'pointer-events:none;z-index:26;display:none;align-items:center;justify-content:center;';
  document.body.appendChild(crosshairEl);

  function renderCrosshair() {
    if (cfg.crosshair === 'OFF') {
      crosshairEl.innerHTML = '';
      crosshairEl.style.display = 'none';
      return;
    }

    if (cfg.crosshair === 'DOT') {
      crosshairEl.innerHTML =
        '<div style="width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px #38bdf8;border:1px solid #fff;"></div>';
    } else if (cfg.crosshair === 'PLUS') {
      crosshairEl.innerHTML =
        '<div style="position:relative;width:18px;height:18px;">' +
          '<div style="position:absolute;top:8px;left:0;width:18px;height:2px;background:#facc15;box-shadow:0 0 6px #facc15;"></div>' +
          '<div style="position:absolute;left:8px;top:0;width:2px;height:18px;background:#facc15;box-shadow:0 0 6px #facc15;"></div>' +
        '</div>';
    } else {
      crosshairEl.innerHTML =
        '<div style="width:22px;height:22px;border-radius:50%;border:2px solid rgba(56,189,248,0.85);' +
        'box-shadow:0 0 8px rgba(56,189,248,0.6);display:flex;align-items:center;justify-content:center;">' +
          '<div style="width:4px;height:4px;border-radius:50%;background:#f43f5e;"></div>' +
        '</div>';
    }
  }

  // 4. Apply Graphics Quality Preset (PixelRatio, Anime Color Grade & Particle Boost)
  function applyGraphics() {
    const canvas = document.querySelector('canvas');
    const renderer = window.GAME.renderer;
    const dpr = window.devicePixelRatio || 1;

    if (cfg.graphics === 'LOW') {
      if (renderer && renderer.setPixelRatio) renderer.setPixelRatio(0.75);
      if (canvas) canvas.style.filter = 'none';
      vignette.style.opacity = '0';
    } else if (cfg.graphics === 'HIGH') {
      if (renderer && renderer.setPixelRatio) renderer.setPixelRatio(Math.min(dpr, 1.35));
      if (canvas) canvas.style.filter = 'contrast(1.06) saturate(1.12)';
      vignette.style.opacity = '0';
    } else {
      if (renderer && renderer.setPixelRatio) renderer.setPixelRatio(Math.min(dpr, 2));
      if (canvas) canvas.style.filter = 'contrast(1.14) saturate(1.28) brightness(1.04)';
      vignette.style.opacity = '1';
    }

    // Optimize Points particles (Sakura / Rain / Snow) in LOW mode for max FPS
    if (scene && typeof THREE !== 'undefined') {
      scene.traverse(obj => {
        if (obj.isPoints && obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
          const count = obj.geometry.attributes.position.count;
          // Keep starfield visible, hide heavy weather/petal point clouds only on LOW
          if (count < 220) {
            obj.visible = cfg.graphics !== 'LOW';
          }
        }
      });
    }
  }

  // 5. Live FPS Meter Tag inside Existing HUD
  const fpsTag = document.createElement('div');
  fpsTag.className = 'tag';
  fpsTag.id = 'fpsHud';
  fpsTag.textContent = 'FPS: --';
  fpsTag.style.borderColor = '#4ade80';
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(fpsTag);

  function updateFpsVisibility() {
    fpsTag.style.display = cfg.showFps ? 'inline-block' : 'none';
  }

  let frames = 0;
  let lastFpsTime = performance.now();
  function trackFps(now) {
    requestAnimationFrame(trackFps);
    frames++;
    const delta = now - lastFpsTime;
    if (delta >= 500) {
      const fps = Math.round((frames * 1000) / delta);
      frames = 0;
      lastFpsTime = now;

      if (cfg.showFps) {
        fpsTag.textContent = `FPS: ${fps}`;
        if (fps >= 45) {
          fpsTag.style.borderColor = '#4ade80';
          fpsTag.style.color = '#bbf7d0';
        } else if (fps >= 25) {
          fpsTag.style.borderColor = '#facc15';
          fpsTag.style.color = '#fef08a';
        } else {
          fpsTag.style.borderColor = '#ef4444';
          fpsTag.style.color = '#fca5a5';
        }
      }

      // Show Crosshair only during active gameplay (hide inside Lobby)
      const lobby = document.getElementById('animeLobby');
      const inLobby = lobby && lobby.style.display !== 'none';
      crosshairEl.style.display = (!inLobby && !window.GAME.blocked && cfg.crosshair !== 'OFF') ? 'flex' : 'none';
    }
  }
  requestAnimationFrame(trackFps);

  // 6. SETTINGS Button inside Main Lobby
  const settingsBtn = document.createElement('button');
  settingsBtn.id = 'openSettingsBtn';
  settingsBtn.textContent = 'SETTINGS';
  settingsBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #38bdf8;' +
    'background:rgba(15,23,42,0.9);color:#bae6fd;font-weight:900;font-size:13px;';
  extraArea.appendChild(settingsBtn);

  // 7. Pro Settings Modal
  const modal = document.createElement('div');
  modal.id = 'animeSettingsModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:275;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:400px;background:#0f172a;border:2px solid #38bdf8;border-radius:18px;padding:18px;">
      <h2 style="font-size:18px;color:#38bdf8;margin:0 0 14px;text-align:center;">GRAPHICS & PRO SETTINGS</h2>

      <div style="margin-bottom:14px;">
        <div style="font-size:11px;color:#94a3b8;font-weight:800;margin-bottom:6px;">GRAPHICS QUALITY</div>
        <div id="gfxBtns" style="display:flex;gap:8px;">
          <button data-gfx="LOW" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">LOW (FPS)</button>
          <button data-gfx="HIGH" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">HIGH</button>
          <button data-gfx="ULTRA" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">ULTRA HD</button>
        </div>
      </div>

      <div style="margin-bottom:14px;">
        <div style="font-size:11px;color:#94a3b8;font-weight:800;margin-bottom:6px;">AIM CROSSHAIR</div>
        <div id="chBtns" style="display:flex;gap:6px;">
          <button data-ch="OFF" style="flex:1;padding:8px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">OFF</button>
          <button data-ch="DOT" style="flex:1;padding:8px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">DOT</button>
          <button data-ch="PLUS" style="flex:1;padding:8px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">PLUS</button>
          <button data-ch="RING" style="flex:1;padding:8px;border-radius:10px;border:1px solid #334155;font-weight:900;font-size:11px;">RING</button>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:10px 12px;border-radius:12px;margin-bottom:14px;">
        <span style="font-size:12px;font-weight:800;color:#e2e8f0;">LIVE FPS METER</span>
        <button id="toggleFpsBtn" style="padding:6px 14px;border-radius:8px;border:none;font-weight:900;font-size:11px;"></button>
      </div>

      <button id="closeSettingsBtn" style="width:100%;padding:10px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:900;font-size:12px;">SAVE & CLOSE</button>
    </div>
  `;
  document.body.appendChild(modal);

  const toggleFpsBtn = document.getElementById('toggleFpsBtn');

  function syncModalUI() {
    modal.querySelectorAll('button[data-gfx]').forEach(b => {
      const active = b.dataset.gfx === cfg.graphics;
      b.style.background = active ? '#38bdf8' : '#1e293b';
      b.style.color = active ? '#0f172a' : '#cbd5e1';
      b.style.borderColor = active ? '#38bdf8' : '#334155';
    });

    modal.querySelectorAll('button[data-ch]').forEach(b => {
      const active = b.dataset.ch === cfg.crosshair;
      b.style.background = active ? '#facc15' : '#1e293b';
      b.style.color = active ? '#0f172a' : '#cbd5e1';
      b.style.borderColor = active ? '#facc15' : '#334155';
    });

    if (toggleFpsBtn) {
      toggleFpsBtn.textContent = cfg.showFps ? 'ON' : 'OFF';
      toggleFpsBtn.style.background = cfg.showFps ? '#4ade80' : '#475569';
      toggleFpsBtn.style.color = cfg.showFps ? '#0f172a' : '#cbd5e1';
    }
  }

  modal.querySelectorAll('button[data-gfx]').forEach(b => {
    b.addEventListener('click', () => {
      cfg.graphics = b.dataset.gfx;
      saveCfg();
      applyGraphics();
      syncModalUI();
    });
  });

  modal.querySelectorAll('button[data-ch]').forEach(b => {
    b.addEventListener('click', () => {
      cfg.crosshair = b.dataset.ch;
      saveCfg();
      renderCrosshair();
      syncModalUI();
    });
  });

  toggleFpsBtn.addEventListener('click', () => {
    cfg.showFps = !cfg.showFps;
    saveCfg();
    updateFpsVisibility();
    syncModalUI();
  });

  settingsBtn.addEventListener('click', () => {
    syncModalUI();
    modal.style.display = 'flex';
  });

  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  // Apply saved settings immediately on load
  applyGraphics();
  renderCrosshair();
  updateFpsVisibility();
  window.GAME.settings = cfg;

  // 8. Final part loader hook (Part 50: Grand Finale - Boss Event, Victory Fireworks & Official v1.0 Edition)
  const nextScript = document.createElement('script');
  nextScript.src = 'part50.js';
  document.body.appendChild(nextScript);
})();
