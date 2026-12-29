window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const hitsBuilding = window.GAME.hitsBuilding;
  if (!state || !scene || typeof THREE === 'undefined') return;

  const players = state.players || [];
  const me = players[0];

  // 1. Secret Japanese Dojo Hideout (New 3D Map Area)
  function createDojo(x, z) {
    const dojo = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.65 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 9.5), floorMat);
    floor.position.y = 0.2;
    dojo.add(floor);

    const pillarCoords = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
    pillarCoords.forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.6, 10), woodMat);
      p.position.set(px, 2.5, pz);
      dojo.add(p);
    });

    const roofLower = new THREE.Mesh(new THREE.ConeGeometry(7.8, 2.2, 4), roofMat);
    roofLower.rotation.y = Math.PI / 4;
    roofLower.position.y = 5.8;

    const roofTop = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), goldMat);
    roofTop.position.y = 7.0;

    dojo.add(roofLower, roofTop);
    dojo.position.set(x, 0, z);
    scene.add(dojo);
  }
  createDojo(-32, -32);

  // 2. Super Jump Pads (High-altitude Anime Launchers)
  const jumpPads = [];
  const padSpots = [[-24, 0], [24, 0], [0, -24], [0, 24]];

  padSpots.forEach(([x, z]) => {
    if (hitsBuilding && hitsBuilding(x, z)) return;
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.6, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.4 })
    );
    base.position.y = 0.11;
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.2, 16),
      new THREE.MeshBasicMaterial({ color: 0xd946ef, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.25;
    g.add(base, glow);
    g.position.set(x, 0, z);
    scene.add(g);
    jumpPads.push({ mesh: g, glow, x, z, cd: 0 });
  });

  function playLaunchFX() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(280, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1150, ctx.currentTime + 0.22);
      g.gain.setValueAtTime(0.16, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.26);
    } catch (_) {}
  }

  // 3. Compact Online Live Chat (No Gameplay Clutter)
  const chatToggle = document.createElement('button');
  chatToggle.id = 'chatToggleBtn';
  chatToggle.textContent = 'CHAT';
  chatToggle.style.cssText =
    'position:fixed;top:48px;left:96px;padding:6px 12px;border-radius:999px;' +
    'border:1px solid #38bdf8;background:rgba(15,23,42,0.88);color:#bae6fd;' +
    'font-weight:800;font-size:11px;z-index:35;';
  document.body.appendChild(chatToggle);

  const chatToast = document.createElement('div');
  chatToast.id = 'chatToast';
  chatToast.style.cssText =
    'position:fixed;top:46px;left:50%;transform:translateX(-50%);padding:5px 14px;' +
    'border-radius:999px;background:rgba(2,6,23,0.86);border:1px solid #38bdf8;' +
    'color:#f8fafc;font-size:11px;font-weight:700;z-index:35;opacity:0;' +
    'transition:opacity 0.25s;pointer-events:none;max-width:75vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  document.body.appendChild(chatToast);

  const chatBox = document.createElement('div');
  chatBox.id = 'onlineChatBox';
  chatBox.style.cssText =
    'position:fixed;top:82px;left:12px;width:240px;background:rgba(2,6,23,0.92);' +
    'border:1px solid #38bdf8;border-radius:14px;padding:10px;z-index:110;' +
    'display:none;flex-direction:column;gap:8px;font-family:system-ui,sans-serif;color:#fff;';
  chatBox.innerHTML = `
    <div id="chatMessages" style="height:110px;overflow-y:auto;font-size:11px;display:flex;flex-direction:column;gap:4px;"></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="qChat" style="padding:3px 7px;border-radius:999px;border:none;background:#1e293b;color:#facc15;font-size:10px;font-weight:800;">GG!</button>
      <button class="qChat" style="padding:3px 7px;border-radius:999px;border:none;background:#1e293b;color:#38bdf8;font-size:10px;font-weight:800;">Catch me!</button>
      <button class="qChat" style="padding:3px 7px;border-radius:999px;border:none;background:#1e293b;color:#4ade80;font-size:10px;font-weight:800;">Here!</button>
    </div>
    <div style="display:flex;gap:6px;">
      <input id="chatInput" type="text" maxlength="40" placeholder="मैसेज लिखो..."
        style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;font-size:11px;outline:none;">
      <button id="chatSendBtn" style="padding:6px 10px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:900;font-size:11px;">SEND</button>
    </div>
  `;
  document.body.appendChild(chatBox);

  const chatMessages = document.getElementById('chatMessages');
  const chatInput = document.getElementById('chatInput');
  let toastTimer = null;

  function addChatLine(sender, text) {
    const line = document.createElement('div');
    line.innerHTML = `<span style="color:#38bdf8;font-weight:800;">${sender}:</span> ${text}`;
    chatMessages.appendChild(line);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (chatBox.style.display === 'none') {
      chatToast.textContent = `${sender}: ${text}`;
      chatToast.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { chatToast.style.opacity = '0'; }, 2800);
    }
  }

  chatToggle.addEventListener('pointerdown', () => {
    chatBox.style.display = chatBox.style.display === 'none' ? 'flex' : 'none';
  });

  // Connect to Live MQTT Chat Topic
  const CHAT_TOPIC = 'hamza_anime_prophunt_global_v1/chat';
  let chatClient = null;

  function initChatMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initChatMQTT, 1200);
      return;
    }
    chatClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: 'chat_' + Math.random().toString(36).slice(2, 9),
      clean: true
    });
    chatClient.on('connect', () => {
      chatClient.subscribe(CHAT_TOPIC);
    });
    chatClient.on('message', (_t, payload) => {
      try {
        const msg = JSON.parse(payload.toString());
        if (msg && msg.name && msg.text) addChatLine(msg.name, msg.text);
      } catch (_) {}
    });
  }
  initChatMQTT();

  function sendChat(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    const name = (window.GAME.profile && window.GAME.profile.name) || 'Player';
    if (chatClient && chatClient.connected) {
      chatClient.publish(CHAT_TOPIC, JSON.stringify({ name, text: clean }));
    } else {
      addChatLine(name, clean);
    }
  }

  document.getElementById('chatSendBtn').addEventListener('click', () => {
    sendChat(chatInput.value);
    chatInput.value = '';
  });
  chatBox.querySelectorAll('.qChat').forEach(btn => {
    btn.addEventListener('click', () => sendChat(btn.textContent));
  });

  // 4. Jump Pads Update Loop
  setInterval(() => {
    if (window.GAME.blocked) return;
    jumpPads.forEach(p => {
      p.glow.rotation.z += 0.1;
      if (p.cd > 0) p.cd--;
      if (me && me.alive && p.cd <= 0 && me.rig && me.rig.root) {
        const d = Math.hypot(me.rig.root.position.x - p.x, me.rig.root.position.z - p.z);
        if (d < 1.8) {
          p.cd = 35;
          me.leapVy = 0.82;
          playLaunchFX();
        }
      }
    });
  }, 50);

  // 5. Next-part loader hook (Part 25: Anime Boss Fight & Special Loot)
  const nextScript = document.createElement('script');
  nextScript.src = 'part25.js';
  document.body.appendChild(nextScript);
})();
