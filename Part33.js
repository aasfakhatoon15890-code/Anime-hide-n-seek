window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  if (!state) return;

  const players = state.players || [];
  const me = players[0];

  // 1. Circular Mini-Map Canvas (Top-Right, cleanly above Leaderboard)
  const mapWrap = document.createElement('div');
  mapWrap.id = 'miniMapWrap';
  mapWrap.style.cssText =
    'position:fixed;top:12px;right:12px;width:96px;height:96px;border-radius:50%;' +
    'border:2px solid #38bdf8;background:rgba(2,6,23,0.82);overflow:hidden;' +
    'box-shadow:0 0 14px rgba(56,189,248,0.35);z-index:42;cursor:pointer;' +
    'transition:width 0.2s,height 0.2s;';

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  mapWrap.appendChild(canvas);
  document.body.appendChild(mapWrap);

  const ctx = canvas.getContext('2d');
  let expanded = false;

  // Tap Mini-Map to toggle size
  mapWrap.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    expanded = !expanded;
    mapWrap.style.width = expanded ? '148px' : '96px';
    mapWrap.style.height = expanded ? '148px' : '96px';
  });

  // 2. Render Live Mini-Map (Player-Centered)
  const SCALE = 1.45; // pixels per world unit
  const CX = 80;
  const CY = 80;
  let sweepAngle = 0;

  function drawMiniMap() {
    if (window.GAME.blocked || !me || !me.rig || !me.rig.root) return;

    const mx = me.rig.root.position.x;
    const mz = me.rig.root.position.z;

    ctx.clearRect(0, 0, 160, 160);

    // Background & Radar Rings
    ctx.fillStyle = 'rgba(2,6,23,0.88)';
    ctx.fillRect(0, 0, 160, 160);

    ctx.strokeStyle = 'rgba(56,189,248,0.18)';
    ctx.lineWidth = 1;
    [28, 56].forEach(r => {
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Subtle Radar Sweep Line
    sweepAngle = (sweepAngle + 0.08) % (Math.PI * 2);
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(CX + Math.cos(sweepAngle) * 78, CY + Math.sin(sweepAngle) * 78);
    ctx.stroke();

    // Helper: World -> Mini-Map Coordinates
    function toMap(wx, wz) {
      return [CX + (wx - mx) * SCALE, CY + (wz - mz) * SCALE];
    }

    // Main Cross Roads
    const [rx, rz] = toMap(0, 0);
    ctx.fillStyle = 'rgba(148,163,184,0.22)';
    ctx.fillRect(rx - 6, 0, 12, 160);
    ctx.fillRect(0, rz - 6, 160, 12);

    // Central Skywalk Plaza (Cyan Square)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx - 7, rz - 7, 14, 14);

    // Secret Dojo Hideout Marker (-32, -32)
    const [dx, dz] = toMap(-32, -32);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(dx - 4, dz - 4, 8, 8);

    // Jump Pads (Purple Dots)
    ctx.fillStyle = '#d946ef';
    [[-24, 0], [24, 0], [0, -24], [0, 24]].forEach(([px, pz]) => {
      const [jx, jz] = toMap(px, pz);
      ctx.beginPath();
      ctx.arc(jx, jz, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Other Players / Bots (Red Dots)
    for (let i = 1; i < players.length; i++) {
      const p = players[i];
      if (!p.alive || !p.rig || !p.rig.root) continue;
      const [ex, ez] = toMap(p.rig.root.position.x, p.rig.root.position.z);
      if (Math.hypot(ex - CX, ez - CY) > 74) continue;

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(ex, ez, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Direction Arrow at Center (Yellow)
    ctx.save();
    ctx.translate(CX, CY);
    const yaw = state.yaw || 0;
    ctx.rotate(Math.atan2(Math.sin(yaw), Math.cos(yaw)));
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-5, -5);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  setInterval(drawMiniMap, 70);

  // 3. Next-part loader hook (Part 34: Match Round Timer & Victory Rewards)
  const nextScript = document.createElement('script');
  nextScript.src = 'part34.js';
  document.body.appendChild(nextScript);
})();
