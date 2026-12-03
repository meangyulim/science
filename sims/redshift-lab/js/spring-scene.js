const TURNS = 8;
const AXIS_Y = 0.88;
const RADIUS = 0.57;
const WIRE_RADIUS = 0.075;
const MARKED_TURNS = [3.5, 4.5];
const ORBIT = { yaw: -0.48, tilt: 0.34 };
const HIGH = { yaw: -0.54, tilt: 0.65 };
const GOLD = 0xffdc8a;

function helixPoint(turn, pitch) {
  const edge = Math.min(1, turn / 0.55, (TURNS - turn) / 0.55);
  const radius = RADIUS * edge * (2 - edge);
  const angle = turn * Math.PI * 2 - Math.PI + 0.78;
  return {
    x: (turn - TURNS / 2) * pitch,
    y: AXIS_Y + radius * Math.cos(angle),
    z: radius * Math.sin(angle),
  };
}

function webglSpring(canvas) {
  const THREE = window.THREE;
  if (!THREE) return null;
  const options = { alpha: true, antialias: true };
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 2, -2, 0.1, 60);

  const room = new THREE.Scene();
  room.background = new THREE.Color(0x111d32).convertSRGBToLinear();
  for (const [x, y, z, width, height, color, brightness] of [
    [-4, 4, 3, 5, 2, 0xffe2b7, 1.35],
    [3, 2, -4, 4, 3, 0x85bbff, 1.10],
    [2, 0.5, 5, 2, 5, 0xd7e9ff, 0.72],
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).convertSRGBToLinear().multiplyScalar(brightness),
    }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room, 0.05).texture;
  generator.dispose();
  room.traverse((object) => {
    object.geometry?.dispose();
    object.material?.dispose();
  });

  const key = new THREE.DirectionalLight(0xffe2c0, 1.6);
  key.position.set(-4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 3.5, bottom: -3.5, far: 22 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00022;
  key.shadow.normalBias = 0.025;
  const fill = new THREE.DirectionalLight(0x8bbfff, 0.85);
  fill.position.set(4.5, 2, -4);
  scene.add(key, fill, new THREE.HemisphereLight(0xd9e9ff, 0x45352c, 0.49));

  function mesh(geometry, material, parent) {
    const object = new THREE.Mesh(geometry, material);
    parent.add(object);
    return object;
  }

  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x263950).convertSRGBToLinear(), roughness: 0.46, metalness: 0.28, envMapIntensity: 0.46 });
  const hardware = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x58738b).convertSRGBToLinear(), roughness: 0.33, metalness: 0.57, envMapIntensity: 0.62 });
  const brass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe19143).convertSRGBToLinear(), metalness: 0.69, roughness: 0.31, clearcoat: 0.24, clearcoatRoughness: 0.26,
  });
  const mark = new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD).convertSRGBToLinear(), toneMapped: false });
  const guide = new THREE.LineDashedMaterial({
    color: GOLD, transparent: true, opacity: 0.67, dashSize: 0.07, gapSize: 0.05, toneMapped: false,
  });

  const deckOutline = new THREE.Shape();
  const deckX = 5.05, deckZ = 1.18, corner = 0.25;
  deckOutline.moveTo(-deckX + corner, -deckZ);
  deckOutline.lineTo(deckX - corner, -deckZ);
  deckOutline.quadraticCurveTo(deckX, -deckZ, deckX, -deckZ + corner);
  deckOutline.lineTo(deckX, deckZ - corner);
  deckOutline.quadraticCurveTo(deckX, deckZ, deckX - corner, deckZ);
  deckOutline.lineTo(-deckX + corner, deckZ);
  deckOutline.quadraticCurveTo(-deckX, deckZ, -deckX, deckZ - corner);
  deckOutline.lineTo(-deckX, -deckZ + corner);
  deckOutline.quadraticCurveTo(-deckX, -deckZ, -deckX + corner, -deckZ);
  const deck = mesh(new THREE.ExtrudeGeometry(deckOutline, {
    depth: 0.14, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.045, bevelSegments: 2,
  }), dark, scene);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = -0.22;
  deck.receiveShadow = true;

  const railMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x52768d).convertSRGBToLinear(), emissive: 0x224259, emissiveIntensity: 0.16, metalness: 0.4, roughness: 0.43,
  });
  for (const z of [-0.8, 0.8]) {
    const rail = mesh(new THREE.BoxGeometry(9.55, 0.025, 0.045), railMaterial, scene);
    rail.position.set(0, -0.036, z);
  }
  for (let i = -9; i <= 9; i++) {
    const tick = mesh(new THREE.BoxGeometry(0.025, 0.013, i % 2 ? 0.115 : 0.235), railMaterial, scene);
    tick.position.set(i * 0.5, -0.029, 0.66);
  }

  const holders = [-1, 1].map(() => {
    const group = new THREE.Group();
    scene.add(group);
    const foot = mesh(new THREE.BoxGeometry(0.57, 0.115, 1.46), hardware, group);
    foot.position.y = 0.024;
    const stem = mesh(new THREE.BoxGeometry(0.23, 0.66, 0.37), dark, group);
    stem.position.y = 0.39;
    const housing = mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.25, 32), hardware, group);
    housing.position.y = AXIS_Y;
    housing.rotation.z = Math.PI / 2;
    const collar = mesh(new THREE.CylinderGeometry(0.179, 0.179, 0.276, 32), brass, group);
    collar.position.y = AXIS_Y;
    collar.rotation.z = Math.PI / 2;
    for (const child of group.children) child.castShadow = true;
    return group;
  });

  const spring = mesh(new THREE.BufferGeometry(), brass, scene);
  spring.castShadow = true;
  const ball = new THREE.SphereGeometry(0.118, 20, 14);
  const points = MARKED_TURNS.map(() => mesh(ball, mark, scene));
  const height = 1.79;
  const lines = MARKED_TURNS.map((turn) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    geometry.setAttribute('lineDistance', new THREE.Float32BufferAttribute([0, height - helixPoint(turn, 1).y], 1));
    const line = new THREE.Line(geometry, guide);
    line.frustumCulled = false;
    scene.add(line);
    return line;
  });
  const bridge = mesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 8), mark, scene);
  bridge.rotation.z = Math.PI / 2;

  class SpringCurve extends THREE.Curve {
    constructor(pitch) {
      super();
      this.pitch = pitch;
    }

    getPoint(t, target = new THREE.Vector3()) {
      const { x, y, z } = helixPoint(t * TURNS, this.pitch);
      return target.set(x, y, z);
    }
  }

  return {
    name: 'webgl',
    layout(width, height, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      const halfHeight = Math.max(1.65, 5.6 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
    },
    stretch(pitch) {
      spring.geometry.dispose();
      spring.geometry = new THREE.TubeGeometry(new SpringCurve(pitch), 224, WIRE_RADIUS, 12, false);
      holders[0].position.x = -TURNS * pitch / 2 - 0.105;
      holders[1].position.x = -holders[0].position.x;

      for (const [i, turn] of MARKED_TURNS.entries()) {
        const { x, y, z } = helixPoint(turn, pitch);
        points[i].position.set(x, y, z);
        const positions = lines[i].geometry.attributes.position;
        positions.setXYZ(0, x, y, z);
        positions.setXYZ(1, x, height, z);
        positions.needsUpdate = true;
      }
      bridge.position.set(0, height, points[0].position.z);
      bridge.scale.y = pitch;
    },
    draw({ yaw, tilt }) {
      const distance = 13;
      camera.position.set(distance * Math.sin(yaw) * Math.cos(tilt), 0.83 + distance * Math.sin(tilt),
        distance * Math.cos(yaw) * Math.cos(tilt));
      camera.lookAt(0, 0.83, 0);
      renderer.render(scene, camera);
    },
  };
}

function projectedSpring(canvas) {
  const ctx = canvas.getContext('2d');
  let width, height, scale, ratio, pitch;
  return {
    name: 'canvas',
    layout(w, h, pixelRatio) {
      width = w;
      height = h;
      ratio = pixelRatio;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      scale = Math.min(w / 11.2, h / 3.3);
    },
    stretch(value) { pitch = value; },
    draw({ yaw, tilt }) {
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
      const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
      function project({ x, y, z }) {
        const away = x * sinYaw + z * cosYaw;
        return {
          x: width / 2 + scale * (x * cosYaw - z * sinYaw),
          y: height / 2 - scale * ((y - 0.83) * cosTilt - away * sinTilt),
          depth: (y - 0.83) * sinTilt + away * cosTilt,
        };
      }
      function stroke(nodes, color, weight) {
        ctx.beginPath();
        ctx.moveTo(nodes[0].x, nodes[0].y);
        for (const p of nodes.slice(1)) ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      const deck = [
        { x: -5.02, y: -0.1, z: -0.9 }, { x: 5.02, y: -0.1, z: -0.9 },
        { x: 5.02, y: -0.1, z: 0.9 }, { x: -5.02, y: -0.1, z: 0.9 },
      ].map(project);
      stroke([...deck, deck[0]], '#53829c', 2);
      ctx.fillStyle = '#223346';
      ctx.fill();
      for (const side of [-1, 1]) {
        const x = side * pitch * TURNS / 2;
        stroke([project({ x, y: -0.1, z: 0 }), project({ x, y: AXIS_Y, z: 0 })], '#617f99', Math.max(5, 0.25 * scale));
      }
      const samples = Array.from({ length: 321 }, (_, i) => project(helixPoint(i * TURNS / 320, pitch)));
      const segments = samples.slice(1).map((p, i) => [samples[i], p]).sort((a, b) => a[0].depth - b[0].depth);
      for (const [a, b] of segments) {
        const glow = Math.max(0, Math.min(1, 0.5 + 0.72 * (a.depth + b.depth) / 2));
        stroke([a, b], `hsl(${33 + 8 * glow} 73% ${32 + 38 * glow}%)`, scale * 2 * WIRE_RADIUS);
      }
      const marks = MARKED_TURNS.map((turn) => helixPoint(turn, pitch));
      const top = marks.map((p) => project({ ...p, y: 1.79 }));
      stroke(top, '#ffdc8a', 1.7);
      marks.forEach((p, i) => {
        const at = project(p);
        stroke([at, top[i]], '#c7a561', 1.15);
        ctx.fillStyle = '#ffdc8a';
        ctx.beginPath();
        ctx.arc(at.x, at.y, Math.max(3, scale * 0.11), 0, 2 * Math.PI);
        ctx.fill();
      });
    },
  };
}

export function createSpringScene(surface, onViewChange) {
  let canvas = document.createElement('canvas');
  let model;
  try {
    model = webglSpring(canvas);
  } catch {
    // Use the same helix and camera when WebGL is unavailable.
  }
  if (!model) {
    canvas = document.createElement('canvas');
    model = projectedSpring(canvas);
  }
  canvas.setAttribute('aria-hidden', 'true');
  surface.prepend(canvas);
  surface.dataset.renderer = model.name;

  let width = 0, height = 0, frame = 0, gap = 4, drawnGap;
  let pose = { ...ORBIT };
  let pointer;

  function requestDraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        model.layout(w, h, Math.min(2, window.devicePixelRatio || 1));
      }
      if (gap !== drawnGap) {
        model.stretch(gap / 10);
        drawnGap = gap;
      }
      model.draw(pose);
    });
  }

  function rotate(yaw, tilt) {
    pose = {
      yaw: Math.min(0.65, Math.max(-0.65, pose.yaw + yaw)),
      tilt: Math.min(0.72, Math.max(0.12, pose.tilt + tilt)),
    };
    onViewChange('orbit');
    requestDraw();
  }

  surface.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    surface.setPointerCapture(event.pointerId);
    surface.classList.add('is-dragging');
  });
  surface.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (dx || dy) rotate(dx * 0.007, dy * 0.005);
  });
  surface.addEventListener('lostpointercapture', () => {
    pointer = undefined;
    surface.classList.remove('is-dragging');
  });
  surface.addEventListener('keydown', (event) => {
    const turns = { ArrowLeft: [-0.09, 0], ArrowRight: [0.09, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] };
    const direction = turns[event.key];
    if (!direction) return;
    event.preventDefault();
    event.stopPropagation();
    rotate(...direction);
  });

  new ResizeObserver(requestDraw).observe(surface);
  requestDraw();
  return {
    setGap(value) {
      gap = value;
      requestDraw();
    },
    setView(view) {
      pose = { ...(view === 'high' ? HIGH : ORBIT) };
      onViewChange(view);
      requestDraw();
    },
  };
}
