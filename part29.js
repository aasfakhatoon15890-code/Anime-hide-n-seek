window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const extraArea = document.getElementById('lobbyExtraArea');
  if (!state || !scene || !extraArea || typeof THREE === 'undefined') return;

  // 1. Read ?room=XXXX from URL if opened via friend's invite link
  const params = new URLSearchParams(window.location.search);
  const urlRoom = (params.get('room') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  let currentRoom = urlRoom || 'GLOBAL';
  window.GAME.roomCode = currentRoom;

  // Small HUD Tag (visible only when inside a Private Room)
  const roomHud = document.createElement('div');
  roomHud.className = 'tag';
  roomHud.id = 'roomHud';
  roomHud.style.borderColor = '#facc15';
  roomHud.style.display = currentRoom === 'GLOBAL' ? 'none' : 'inline-block';
  roomHud.textContent = 'ROOM: ' + currentRoom;
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(roomHud);

  // 2. Private Room MQTT Sync (Gold Ring for Private Room Friends)
  const myRoomPeerId = 'rm_' + Math.random().toString(36).slice(2, 9);
  const roomPeers = new Map();
  let roomClient = null;
  let activeTopic = null;

  function makeFriendLabel(text) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(2,6,23,0.82)';
    ctx.fillRect(16, 12, 224, 40);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 12, 224, 40);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((text || 'Friend').slice(0, 12), 128, 32);

    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(2.4, 0.6, 1);
    sp.position.y = 3.15;
    return sp;
  }

  function createFriendMesh(data) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 1.25, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
    );
    body.position.y = 1.15;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
    );
    head.position.y = 2.05;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.82, 18),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;

    g.add(body, head, ring, makeFriendLabel(data.name));
    g.position.set(data.x || 0, data.y || 0, data.z || 0);
    scene.add(g);

    return {
      group: g,
      targetPos: new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0),
      targetYaw: data.yaw || 0,
      lastSeen: Date.now()
    };
  }

  function clearRoomPeers() {
    for (const rp of roomPeers.values()) scene.remove(rp.group);
    roomPeers.clear();
  }

  function switchRoom(newCode) {
    const clean = (newCode || 'GLOBAL').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'GLOBAL';
    if (roomClient && activeTopic) {
      try { roomClient.unsubscribe(activeTopic); } catch (_) {}
    }
    clearRoomPeers();

    currentRoom = clean;
    window.GAME.roomCode = currentRoom;
    roomHud.textContent = 'ROOM: ' + currentRoom;
    roomHud.style.display = currentRoom === 'GLOBAL' ? 'none' : 'inline-block';

    if (currentRoom !== 'GLOBAL') {
      activeTopic = 'hamza_anime_prophunt_room_' + currentRoom + '/sync';
      if (roomClient && roomClient.connected) roomClient.subscribe(activeTopic);
    } else {
      activeTopic = null;
    }
    updateRoomModalUI();
  }

  function initRoomMQTT() {
    if (typeof window.mqtt === 'undefined') {
      setTimeout(initRoomMQTT, 1200);
      return;
    }
    roomClient = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myRoomPeerId,
      clean: true
    });
    roomClient.on('connect', () => {
      if (currentRoom !== 'GLOBAL') {
        activeTopic = 'hamza_anime_prophunt_room_' + currentRoom + '/sync';
        roomClient.subscribe(activeTopic);
      }
    });
    roomClient.on('message', (_t, payload) => {
      if (currentRoom === 'GLOBAL') return;
      try {
        const d = JSON.parse(payload.toString());
        if (!d || !d.id || d.id === myRoomPeerId) return;
        let rp = roomPeers.get(d.id);
        if (!rp) {
          rp = createFriendMesh(d);
          roomPeers.set(d.id, rp);
        }
        rp.targetPos.set(d.x, d.y, d.z);
        rp.targetYaw = d.yaw || 0;
        rp.lastSeen = Date.now();
      } catch (_) {}
    });

    setInterval(() => {
      if (!roomClient || !roomClient.connected || !activeTopic) return;
      const me = state.players && state.players[0];
      if (!me || !me.rig || !me.rig.root) return;
      roomClient.publish(activeTopic, JSON.stringify({
        id: myRoomPeerId,
        name: (window.GAME.profile && window.GAME.profile.name) || 'Player',
        x: Number(me.rig.root.position.x.toFixed(2)),
        y: Number(me.rig.root.position.y.toFixed(2)),
        z: Number(me.rig.root.position.z.toFixed(2)),
        yaw: Number((state.yaw || 0).toFixed(2))
      }));
    }, 120);
  }
  initRoomMQTT();

  setInterval(() => {
    const now = Date.now();
    for (const [id, rp] of roomPeers.entries()) {
      if (now - rp.lastSeen > 6000) {
        scene.remove(rp.group);
        roomPeers.delete(id);
        continue;
      }
      rp.group.position.lerp(rp.targetPos, 0.35);
      rp.group.rotation.y = rp.targetYaw;
    }
  }, 45);

  // 3. PRIVATE ROOM Button inside Main Lobby
  const openRoomBtn = document.createElement('button');
  openRoomBtn.id = 'openRoomBtn';
  openRoomBtn.textContent = 'PRIVATE ROOM';
  openRoomBtn.style.cssText =
    'padding:10px 20px;border-radius:999px;border:2px solid #f43f5e;' +
    'background:rgba(15,23,42,0.9);color:#fecdd3;font-weight:900;font-size:13px;';
  extraArea.appendChild(openRoomBtn);

  // 4. Private Room Modal
  const modal = document.createElement('div');
  modal.id = 'privateRoomModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(2,6,23,0.94);color:#fff;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;z-index:270;' +
    'padding:16px;font-family:system-ui,sans-serif;';

  modal.innerHTML = `
    <div style="width:100%;max-width:400px;background:#0f172a;border:2px solid #f43f5e;border-radius:18px;padding:18px;text-align:center;">
      <h2 style="font-size:18px;color:#f43f5e;margin-bottom:6px;">FRIEND PRIVATE ROOM</h2>
      <div style="font-size:12px;color:#94a3b8;margin-bottom:12px;">
        ACTIVE ROOM: <span id="activeRoomText" style="color:#facc15;font-weight:900;font-size:14px;">GLOBAL</span>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button id="createRoomBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#facc15;color:#0f172a;font-weight:900;font-size:12px;">CREATE ROOM</button>
        <button id="copyRoomLinkBtn" style="flex:1;padding:10px;border-radius:10px;border:none;background:#38bdf8;color:#0f172a;font-weight:900;font-size:12px;">COPY LINK</button>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <input id="joinRoomInput" type="text" maxlength="6" placeholder="Room Code डालो (जैसे: A7K2)"
          style="flex:1;padding:9px 10px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-weight:800;font-size:12px;text-transform:uppercase;outline:none;">
        <button id="joinRoomBtn" style="padding:9px 14px;border-radius:10px;border:none;background:#22c55e;color:#0f172a;font-weight:900;font-size:12px;">JOIN</button>
      </div>

      <div id="roomStatusMsg" style="font-size:11px;font-weight:800;min-height:16px;margin-bottom:10px;color:#4ade80;"></div>

      <div style="display:flex;gap:8px;">
        <button id="globalRoomBtn" style="flex:1;padding:9px;border-radius:10px;border:none;background:#1e293b;color:#cbd5e1;font-weight:900;font-size:12px;">GLOBAL ROOM</button>
        <button id="closeRoomBtn" style="flex:1;padding:9px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:900;font-size:12px;">CLOSE</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const activeRoomText = document.getElementById('activeRoomText');
  const joinRoomInput = document.getElementById('joinRoomInput');
  const roomStatusMsg = document.getElementById('roomStatusMsg');

  function updateRoomModalUI() {
    if (activeRoomText) activeRoomText.textContent = currentRoom;
  }

  openRoomBtn.addEventListener('click', () => {
    updateRoomModalUI();
    roomStatusMsg.textContent = '';
    modal.style.display = 'flex';
  });

  document.getElementById('closeRoomBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  document.getElementById('createRoomBtn').addEventListener('click', () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    switchRoom(code);
    roomStatusMsg.textContent = `नया रूम बन गया: ${code} (लिंक कॉपी करके दोस्त को भेजो)`;
  });

  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    const code = (joinRoomInput.value || '').trim().toUpperCase();
    if (code.length < 3) {
      roomStatusMsg.textContent = 'सही Room Code डालो!';
      return;
    }
    switchRoom(code);
    roomStatusMsg.textContent = `रूम ${code} में जुड़ गए!`;
  });

  document.getElementById('globalRoomBtn').addEventListener('click', () => {
    switchRoom('GLOBAL');
    roomStatusMsg.textContent = 'वापस GLOBAL रूम में आ गए।';
  });

  document.getElementById('copyRoomLinkBtn').addEventListener('click', () => {
    if (currentRoom === 'GLOBAL') {
      roomStatusMsg.textContent = 'पहले CREATE ROOM दबाकर कोड बनाओ!';
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}?room=${currentRoom}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        roomStatusMsg.textContent = 'Invite Link कॉपी हो गया!';
      }).catch(() => {
        roomStatusMsg.textContent = url;
      });
    } else {
      roomStatusMsg.textContent = url;
    }
  });

  // 5. Next-part loader hook (Part 30: Map Expansion - Anime Rooftop Bridges & Skywalk)
  const nextScript = document.createElement('script');
  nextScript.src = 'part30.js';
  document.body.appendChild(nextScript);
})();
