window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];
  if (!me || !me.rig || !me.rig.root) return;

  // 1. Compact EMOTE Toggle Button (Top-Left, next to PROP)
  const emoteBtn = document.createElement('button');
  emoteBtn.id = 'emoteToggleBtn';
  emoteBtn.textContent = 'EMOTE';
  emoteBtn.style.cssText =
    'position:fixed;top:48px;left:222px;padding:6px 12px;border-radius:999px;' +
    'border:1px solid #f472b6;background:rgba(15,23,42,0.88);color:#fbcfe8;' +
    'font-weight:800;font-size:11px;z-index:35;';
  document.body.appendChild(emoteBtn);

  // Small Pop-up Emote Strip
  const emoteMenu = document.createElement('div');
  emoteMenu.id = 'emoteMenuStrip';
  emoteMenu.style.cssText =
    'position:fixed;top:82px;left:156px;display:none;gap:6px;flex-wrap:wrap;' +
    'background:rgba(2,6,23,0.92);border:1px solid #f472b6;border-radius:12px;' +
    'padding:7px;z-index:115;font-family:system-ui,sans-serif;';

  const EMOTES = [
    { id: 'flip', label: 'BACKFLIP', badge: 'FLIP!', color: '#38bdf8' },
    { id: 'aura', label: 'POWER AURA', badge: 'MAX POWER!', color: '#facc15' },
    { id: 'dance', label: 'DANCE', badge: 'GG DANCE!', color: '#c084fc' },
    { id: 'wave', label: 'WAVE', badge: 'HEY!', color: '#4ade80' }
  ];

  EMOTES.forEach(em => {
    const b = document.createElement('button');
    b.textContent = em.label;
    b.style.cssText =
      `padding:5px 9px;border-radius:8px;border:1px solid ${em.color};` +
      `background:#1e293b;color:${em.color};font-weight:900;font-size:10px;`;
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      emoteMenu.style.display = 'none';
      triggerEmote(em.id);
    });
    emoteMenu.appendChild(b);
  });
  document.body.appendChild(emoteMenu);

  emoteBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    emoteMenu.style.display = emoteMenu.style.display === 'none' ? 'flex' : 'none';
  });

  // 2. 3D Floating Emote Badge & Power Aura Cylinder
  const floatingBadges = [];

  function spawnEmoteBadge(x, y, z, text, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(2,6,23,0.84)';
    ctx.fillRect(14, 10, 228, 44);
    ctx.strokeStyle = colorHex || '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 10, 228, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.5, 0.65, 1);
    sp.position.set(x, y + 3.4, z);
    scene.add(sp);
    floatingBadges.push({ sprite: sp, tex, mat, life: 42 });
  }

  // Reusable Power Aura Mesh attached to Player
  const auraMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 3.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    })
  );
  auraMesh.position.y = 1.6;
  auraMesh.visible = false;
  me.rig.root.add(auraMesh);

  function playEmoteFX(type) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = type === 'aura' ? 'sawtooth' : 'triangle';
      if (type === 'aura') {
        o.frequency.setValueAtTime(160, t);
        o.frequency.exponentialRampToValueAtTime(720, t + 0.4);
      } else {
        o.frequency.setValueAtTime(420, t);
        o.frequency.exponentialRampToValueAtTime(860, t + 0.18);
      }
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.45);
    } catch (_) {}
  }

  // 3. Online Emote Sync (MQTT)
  const myEmoteId = 'em_' + Math.random().toString(36).slice(2, 9);
  const EMOTE_TOPIC = 'hamza_anime_prophunt_global_v1/emote';
  let emoteClient = null;

  function initEmoteMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initEmoteMQTT, 1500);
      return;
    }
    emoteClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myEmoteId,
      clean: true
    });
    emoteClient.on('connect', () => {
      emoteClient.subscribe(EMOTE_TOPIC);
    });
    emoteClient.on('message', (_t, payload) => {
      try {
        const d = JSON.parse(payload.toString());
        if (!d || d.id === myEmoteId) return;
        const found = EMOTES.find(e => e.id === d.emote) || EMOTES[3];
        spawnEmoteBadge(d.x, d.y || 0, d.z, `${d.name}: ${found.badge}`, found.color);
      } catch (_) {}
    });
  }
  initEmoteMQTT();

  // 4. Local Emote Animation State
  let activeEmote = null;
  let emoteTicks = 0;

  function triggerEmote(id) {
    if (!me.alive || window.GAME.blocked) return;
    const found = EMOTES.find(e => e.id === id) || EMOTES[0];

    activeEmote = id;
    emoteTicks = id === 'aura' ? 65 : id === 'dance' ? 60 : 28;
    playEmoteFX(id);

    const pos = me.rig.root.position;
    spawnEmoteBadge(pos.x, pos.y, pos.z, found.badge, found.color);

    if (id === 'flip') {
      me.leapVy = 0.52;
    }

    if (emoteClient && emoteClient.connected) {
      const myName = (window.GAME.profile && window.GAME.profile.name) || 'Player';
      emoteClient.publish(EMOTE_TOPIC, JSON.stringify({
        id: myEmoteId,
        name: myName.slice(0, 10),
        emote: id,
        x: Number(pos.x.toFixed(1)),
        y: Number(pos.y.toFixed(1)),
        z: Number(pos.z.toFixed(1))
      }));
    }
  }

  // 5. Animation Loop for Emotes & Floating Badges
  setInterval(() => {
    if (window.GAME.blocked) return;

    // Animate local character emote
    if (emoteTicks > 0 && me && me.alive && me.rig && me.rig.root) {
      emoteTicks--;

      if (activeEmote === 'flip') {
        const progress = 1 - emoteTicks / 28;
        me.rig.root.rotation.x = -progress * Math.PI * 2;
      } else if (activeEmote === 'dance') {
        me.rig.root.rotation.y += 0.35;
        me.rig.root.scale.y = 1 + Math.sin(emoteTicks * 0.6) * 0.12;
      } else if (activeEmote === 'aura') {
        auraMesh.visible = true;
        auraMesh.rotation.y += 0.25;
        const pulse = 1 + Math.sin(emoteTicks * 0.5) * 0.14;
        auraMesh.scale.set(pulse, 1, pulse);
      }

      if (emoteTicks <= 0) {
        me.rig.root.rotation.x = 0;
        me.rig.root.scale.set(1, 1, 1);
        auraMesh.visible = false;
        activeEmote = null;
      }
    }

    // Animate & clean up floating badges
    for (let i = floatingBadges.length - 1; i >= 0; i--) {
      const b = floatingBadges[i];
      b.life--;
      b.sprite.position.y += 0.03;
      b.mat.opacity = Math.min(1, b.life / 14);
      if (b.life <= 0) {
        scene.remove(b.sprite);
        b.tex.dispose();
        b.mat.dispose();
        floatingBadges.splice(i, 1);
      }
    }
  }, 45);

  // 6. Next-part loader hook (Part 41: Anime Spirit Pet Companion)
  const nextScript = document.createElement('script');
  nextScript.src = 'part41.js';
  document.body.appendChild(nextScript);
})();
