window.GAME = window.GAME || {};

(function () {
  const state = window.GAME.state;
  const scene = window.GAME.scene;
  const camera = window.GAME.camera;
  const profile = window.GAME.profile || { name: 'Player', skin: 'default' };
  if (!state || !scene || typeof THREE === 'undefined') return;

  // 1. Live Online Players HUD Counter
  const onlineTag = document.createElement('div');
  onlineTag.className = 'tag';
  onlineTag.id = 'onlineHud';
  onlineTag.textContent = 'ONLINE: 1';
  onlineTag.style.borderColor = '#22c55e';
  const hud = document.getElementById('hud');
  if (hud) hud.appendChild(onlineTag);

  const myId = 'p_' + Math.random().toString(36).slice(2, 9);
  const ROOM_TOPIC = 'hamza_anime_prophunt_global_v1/sync';
  const remotePlayers = new Map();

  // Helper: Floating Name Tag Sprite above Remote Players
  function makeNameSprite(text) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    ctx.fillRect(16, 12, 224, 40);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 12, 224, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((text || 'Player').slice(0, 12), 128, 32);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.4, 0.6, 1);
    sp.position.y = 3.1;
    return sp;
  }

  // Helper: Create 3D Mesh for a Real Online Player
  function createRemoteMesh(data) {
    const g = new THREE.Group();

    const suitColors = {
      default: 0x2563eb,
      goku: 0xf97316,
      naruto: 0xea580c,
      gojo: 0x0f172a,
      sukuna: 0xf1f5f9
    };
    const bodyCol = suitColors[data.skin] || 0x2563eb;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 1.25, 10),
      new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.5 })
    );
    body.position.y = 1.15;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
    );
    head.position.y = 2.05;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 16),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;

    const nameTag = makeNameSprite(data.name);
    g.add(body, head, ring, nameTag);
    g.position.set(data.x || 0, data.y || 0, data.z || 0);
    scene.add(g);

    return {
      group: g,
      targetPos: new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0),
      targetYaw: data.yaw || 0,
      lastSeen: Date.now()
    };
  }

  // 2. Load MQTT.js from CDN & Connect to Public Real-Time Broker
  function startMultiplayer() {
    if (typeof window.mqtt === 'undefined') return;
    const client = window.mqtt.connect('wss://broker.hivemq.com:8884/mqtt', {
      clientId: myId,
      clean: true,
      reconnectPeriod: 3000
    });

    client.on('connect', () => {
      client.subscribe(ROOM_TOPIC);
    });

    client.on('message', (_topic, payload) => {
      try {
        const data = JSON.parse(payload.toString());
        if (!data || !data.id || data.id === myId) return;

        let rp = remotePlayers.get(data.id);
        if (!rp) {
          rp = createRemoteMesh(data);
          remotePlayers.set(data.id, rp);
        }
        rp.targetPos.set(data.x, data.y, data.z);
        rp.targetYaw = data.yaw || 0;
        rp.lastSeen = Date.now();
      } catch (_) {}
    });

    // Broadcast my live position every 120ms
    setInterval(() => {
      if (!client.connected) return;
      const me = state.players && state.players[0];
      if (!me || !me.rig || !me.rig.root) return;

      const msg = {
        id: myId,
        name: (window.GAME.profile && window.GAME.profile.name) || 'Player',
        skin: (window.GAME.profile && window.GAME.profile.skin) || 'default',
        x: Number(me.rig.root.position.x.toFixed(2)),
        y: Number(me.rig.root.position.y.toFixed(2)),
        z: Number(me.rig.root.position.z.toFixed(2)),
        yaw: Number((state.yaw || 0).toFixed(2))
      };
      client.publish(ROOM_TOPIC, JSON.stringify(msg));
    }, 120);
  }

  const mqttScript = document.createElement('script');
  mqttScript.src = 'https://unpkg.com/mqtt/dist/mqtt.min.js';
  mqttScript.onload = startMultiplayer;
  document.body.appendChild(mqttScript);

  // 3. Smoothly Move Remote Players & Clean Up Disconnected Ones
  setInterval(() => {
    const now = Date.now();
    for (const [id, rp] of remotePlayers.entries()) {
      if (now - rp.lastSeen > 6000) {
        scene.remove(rp.group);
        remotePlayers.delete(id);
        continue;
      }
      rp.group.position.lerp(rp.targetPos, 0.35);
      rp.group.rotation.y = rp.targetYaw;
    }
    onlineTag.textContent = 'ONLINE: ' + (1 + remotePlayers.size);
  }, 45);

  // 4. Next-part loader hook (Part 23: Optional Login / Cloud Save + Better Character Models)
  const nextScript = document.createElement('script');
  nextScript.src = 'part23.js';
  document.body.appendChild(nextScript);
})();
