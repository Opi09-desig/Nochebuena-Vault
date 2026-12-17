import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const STORAGE_KEY = "nochebuena_3d_v4";
const TARGET_DATE = new Date("2026-12-25T00:00:00");

const defaultState = {
  title: "La Casita de Dani",
  treeColor: "#15803d",
  wallColor: "#3b4252",
  roofColor: "#7f1d1d",
  lightsOn: true,
  items: [
    { type: "gift", shape: "cube", c1: "#dc2626", c2: "#facc15", msg: "¡Feliz Navidad!", a: 0.5 },
    { type: "gift", shape: "flat", c1: "#7c3aed", c2: "#f8fafc", msg: "Un abrazo enorme.", a: 2.2 },
    { type: "sphere", c1: "#38bdf8", c2: "#f8fafc", msg: "Que se cumplan tus deseos.", y: 1.85, a: 0.9 },
    { type: "cookie", c1: "#b45309", c2: "#fef3c7", msg: "Galletita de jengibre.", y: 1.35, a: 3.4 },
    { type: "plant", c1: "#dc2626", c2: "#15803d", msg: "Una nochebuena para tu entrada.", a: 5.1 }
  ]
};

// --- Persistencia y URL compartible ---
function encodeState(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function decodeState(b64) {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function loadState() {
  if (location.hash.startsWith("#data=")) {
    try {
      const parsed = decodeState(location.hash.slice(6));
      if (parsed && Array.isArray(parsed.items)) return parsed;
    } catch (_) {}
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (_) {}
  return structuredClone(defaultState);
}

let state = loadState();
let isInside = false;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

let toastTimer = null;
function showToast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

// --- Escena Three.js con acabado profesional ---
const container = document.getElementById("canvas-container");
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070b14, 0.028);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.8, 10.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4.5;
controls.maxDistance = 15;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.target.set(0, 1.7, 0);

// Luces
const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.25);
moonLight.position.set(6, 11, 7);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);

const interiorLight = new THREE.PointLight(0xffedd5, 1.6, 8);
interiorLight.position.set(0, 2.7, 0.4);
scene.add(interiorLight);

const fireLight = new THREE.PointLight(0xf97316, 2.2, 5.5);
fireLight.position.set(-1.55, 0.75, -1.6);
scene.add(fireLight);

// Plataforma nevada exterior
const baseMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(4.8, 5.1, 0.48, 64),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
);
baseMesh.position.y = -0.24;
baseMesh.receiveShadow = true;
scene.add(baseMesh);

// Grupos
const houseGroup = new THREE.Group();
const treeGroup = new THREE.Group();
const itemsGroup = new THREE.Group();
const lightsGroup = new THREE.Group();
scene.add(houseGroup, treeGroup, itemsGroup, lightsGroup);

// Materiales editables
const wallMat = new THREE.MeshStandardMaterial({ color: state.wallColor, roughness: 0.8 });
const roofMat = new THREE.MeshStandardMaterial({ color: state.roofColor, roughness: 0.72 });
const treeMat = new THREE.MeshStandardMaterial({ color: state.treeColor, roughness: 0.65 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xbae6fd,
  emissive: 0x38bdf8,
  emissiveIntensity: 0.15,
  transparent: true,
  opacity: 0.32,
  roughness: 0.15
});

// --- Casita cerrada con cuarto interior detallado ---
function buildHouse() {
  // Piso de madera
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.12, 5.0),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 })
  );
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  houseGroup.add(floor);

  // Alfombra con borde dorado
  const rugBorder = new THREE.Mesh(
    new THREE.CylinderGeometry(1.88, 1.88, 0.03, 40),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 })
  );
  rugBorder.position.y = 0.125;
  houseGroup.add(rugBorder);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.04, 40),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.95 })
  );
  rug.position.y = 0.135;
  rug.receiveShadow = true;
  houseGroup.add(rug);

  // 4 Paredes completas (el cuarto queda 100% cerrado al entrar)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.3, 0.18), wallMat);
  backWall.position.set(0, 1.71, -2.42);
  backWall.receiveShadow = true;
  houseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 5.0), wallMat);
  leftWall.position.set(-2.62, 1.71, 0);
  houseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 5.0), wallMat);
  rightWall.position.set(2.62, 1.71, 0);
  houseGroup.add(rightWall);

  // Pared frontal con espacio real para ventanas
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.9, 0.18), wallMat);
  frontTop.position.set(0, 2.91, 2.42);
  houseGroup.add(frontTop);

  const frontBottom = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.35, 0.18), wallMat);
  frontBottom.position.set(0, 0.73, 2.42);
  houseGroup.add(frontBottom);

  const frontCenter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.18), wallMat);
  frontCenter.position.set(0, 1.92, 2.42);
  houseGroup.add(frontCenter);

  [-2.35, 2.35].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.18), wallMat);
    pillar.position.set(x, 1.92, 2.42);
    houseGroup.add(pillar);
  });

  // Ventanas con vidrio translúcido y marco (se ve la nieve afuera desde adentro)
  [-1.4, 1.4].forEach((x) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 0.04), glassMat);
    pane.position.set(x, 1.92, 2.42);
    houseGroup.add(pane);

    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.22), trimMat);
    hBar.position.set(x, 1.92, 2.42);
    houseGroup.add(hBar);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.22), trimMat);
    vBar.position.set(x, 1.92, 2.42);
    houseGroup.add(vBar);
  });

  // Puerta de madera (visible por dentro y por fuera)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.7, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  door.position.set(0, 0.92, 2.42);
  houseGroup.add(door);

  // Zoclos / rodapiés blancos interiores
  const zBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 0.06), trimMat);
  zBack.position.set(0, 0.2, -2.3);
  houseGroup.add(zBack);

  [-2.5, 2.5].forEach((x) => {
    const zSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 4.7), trimMat);
    zSide.position.set(x, 0.2, 0);
    houseGroup.add(zSide);
  });

  // Techo interior plano + techo piramidal exterior
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(5.3, 0.12, 4.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  );
  ceiling.position.y = 3.35;
  houseGroup.add(ceiling);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.1, 4), roofMat);
  roof.position.set(0, 4.4, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  houseGroup.add(roof);

  // Chimenea exterior
  const extChimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.35, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
  );
  extChimney.position.set(-1.35, 4.5, -1.2);
  houseGroup.add(extChimney);

  // Chimenea interior con repisa y calcetines navideños
  const fireplace = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1.15, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  fireplace.position.set(-1.55, 0.68, -2.1);
  houseGroup.add(fireplace);

  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.1, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  mantle.position.set(-1.55, 1.28, -2.08);
  houseGroup.add(mantle);

  const fireGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.46, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.6 })
  );
  fireGlow.position.set(-1.55, 0.42, -1.86);
  houseGroup.add(fireGlow);

  // 3 calcetines colgando de la chimenea
  [-1.9, -1.55, -1.2].forEach((x, idx) => {
    const sock = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.24, 0.08),
      new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x16a34a : 0xdc2626 })
    );
    sock.position.set(x, 1.08, -1.82);
    houseGroup.add(sock);
  });

  // Cuadro en la pared trasera derecha
  const frameOuter = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.68, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.4 })
  );
  frameOuter.position.set(1.45, 2.0, -2.31);
  houseGroup.add(frameOuter);

  const frameInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.54, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 })
  );
  frameInner.position.set(1.45, 2.0, -2.3);
  houseGroup.add(frameInner);
}

// --- Árbol 3D ---
function buildTree() {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.26, 0.6, 14),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  trunk.position.y = 0.42;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tiers = [
    { r: 1.18, h: 1.0, y: 1.1 },
    { r: 0.95, h: 0.9, y: 1.65 },
    { r: 0.72, h: 0.8, y: 2.15 },
    { r: 0.46, h: 0.65, y: 2.6 }
  ];

  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 24), treeMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);
  });

  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
  );
  star.position.y = 3.04;
  treeGroup.add(star);

  const bulbColors = [0xfef08a, 0x38bdf8, 0xf87171, 0x4ade80, 0xf472b6];
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    const y = 0.82 + t * 2.02;
    const radius = (1 - t) * 1.02 + 0.14;
    const angle = i * 0.85;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 8, 8),
      new THREE.MeshStandardMaterial({
        color: bulbColors[i % bulbColors.length],
        emissive: bulbColors[i % bulbColors.length],
        emissiveIntensity: 1.3
      })
    );
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    lightsGroup.add(bulb);
  }
}

// --- Objetos 3D ---
const clickableMeshes = [];

function createGiftMesh(item) {
  const g = new THREE.Group();
  let w = 0.42, h = 0.42, d = 0.42;
  if (item.shape === "flat") { w = 0.58; h = 0.22; d = 0.46; }
  if (item.shape === "tall") { w = 0.34; h = 0.58; d = 0.34; }

  const boxMat = new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.48 });
  const ribMat = new THREE.MeshStandardMaterial({ color: item.c2, roughness: 0.32, metalness: 0.25 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.userData = { item };
  clickableMeshes.push(box);
  g.add(box);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, h + 0.025, 0.075), ribMat);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, h + 0.025, d + 0.025), ribMat);
  r2.position.y = h / 2;
  g.add(r2);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 16), ribMat);
  bow.position.y = h + 0.055;
  bow.rotation.x = Math.PI / 2;
  g.add(bow);

  return g;
}

function createPlantMesh(item) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.17, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 })
  );
  pot.position.y = 0.17;
  pot.userData = { item };
  clickableMeshes.push(pot);
  g.add(pot);

  const petalMat = new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), petalMat);
    const ang = (i / 6) * Math.PI * 2;
    petal.position.set(Math.cos(ang) * 0.14, 0.42, Math.sin(ang) * 0.14);
    petal.rotation.z = -Math.cos(ang) * 0.9;
    petal.rotation.x = Math.sin(ang) * 0.9;
    g.add(petal);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  center.position.y = 0.45;
  g.add(center);
  return g;
}

function createOrnamentMesh(item) {
  const g = new THREE.Group();
  let mainMesh;

  if (item.type === "sphere") {
    mainMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 16),
      new THREE.MeshStandardMaterial({ color: item.c1, metalness: 0.5, roughness: 0.22 })
    );
  } else if (item.type === "cookie") {
    mainMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.045, 16),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.9 })
    );
    mainMesh.rotation.x = Math.PI / 2;
    const icing = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.015, 6, 12),
      new THREE.MeshStandardMaterial({ color: item.c2 })
    );
    icing.position.z = 0.028;
    g.add(icing);
  } else if (item.type === "cane") {
    mainMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.3, 10),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.4 })
    );
  } else {
    mainMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.035),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.7 })
    );
    const seal = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({ color: item.c2 })
    );
    seal.position.z = 0.022;
    g.add(seal);
  }

  mainMesh.userData = { item };
  clickableMeshes.push(mainMesh);
  g.add(mainMesh);
  return g;
}

function rebuildItems() {
  itemsGroup.clear();
  clickableMeshes.length = 0;

  let giftIndex = 0;
  let plantIndex = 0;

  state.items.forEach((item) => {
    if (item.type === "gift") {
      const mesh = createGiftMesh(item);
      const angle = item.a ?? giftIndex * 1.1;
      const dist = 1.05 + (giftIndex % 2) * 0.4;
      mesh.position.set(Math.cos(angle) * dist, 0.15, Math.sin(angle) * dist);
      mesh.rotation.y = angle;
      itemsGroup.add(mesh);
      giftIndex++;
    } else if (item.type === "plant") {
      const mesh = createPlantMesh(item);
      const angle = item.a ?? 4.2 + plantIndex * 0.6;
      mesh.position.set(Math.cos(angle) * 3.4, 0.0, Math.sin(angle) * 3.4);
      itemsGroup.add(mesh);
      plantIndex++;
    } else {
      const mesh = createOrnamentMesh(item);
      const y = item.y ?? 1.1 + Math.random() * 1.4;
      const t = (y - 0.8) / 2.15;
      const r = Math.max(0.24, (1 - t) * 1.12);
      const angle = item.a ?? Math.random() * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      mesh.lookAt(Math.cos(angle) * 5, y, Math.sin(angle) * 5);
      itemsGroup.add(mesh);
    }
  });

  document.getElementById("gift-counter").textContent =
    `${state.items.length} detalle${state.items.length === 1 ? "" : "s"} en la escena`;
}

// --- Nieve 3D circular (solo cae afuera de la casita) ---
function createSnowTexture() {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(16, 16, 2, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

const snowCount = 260;
const snowPos = new Float32Array(snowCount * 3);
function placeSnowflake(i) {
  let x, z;
  do {
    x = (Math.random() - 0.5) * 18;
    z = (Math.random() - 0.5) * 18;
  } while (Math.abs(x) < 2.9 && Math.abs(z) < 2.7); // Evita nevar dentro del cuarto
  snowPos[i * 3] = x;
  snowPos[i * 3 + 1] = Math.random() * 10;
  snowPos[i * 3 + 2] = z;
}
for (let i = 0; i < snowCount; i++) placeSnowflake(i);

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
const snowPoints = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    map: createSnowTexture(),
    size: 0.22,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  })
);
scene.add(snowPoints);

// --- Aplicar personalización ---
function applyCustomization() {
  document.getElementById("scene-title").textContent = state.title || "Mi Casita Navideña";
  treeMat.color.set(state.treeColor);
  wallMat.color.set(state.wallColor);
  roofMat.color.set(state.roofColor);
  lightsGroup.visible = state.lightsOn;
  interiorLight.intensity = state.lightsOn ? 1.6 : 0.35;
}

// --- Entrar / Salir del cuarto (cámara inmersiva real) ---
const btnInside = document.getElementById("btn-toggle-inside");
const camHint = document.getElementById("camera-hint");

btnInside.addEventListener("click", () => {
  isInside = !isInside;
  btnInside.textContent = isInside ? "🏡 Salir" : "🏠 Entrar";
  camHint.textContent = isInside ? "Estás dentro · Gira 360°" : "Desliza para girar 360°";

  if (isInside) {
    // Cámara dentro de la habitación cerrada
    camera.position.set(0, 1.55, 2.05);
    controls.target.set(0, 1.3, -0.3);
    controls.minDistance = 0.8;
    controls.maxDistance = 2.35;
    controls.maxPolarAngle = Math.PI / 1.85;
  } else {
    // Cámara exterior viendo toda la casita y jardín
    camera.position.set(0, 4.8, 10.2);
    controls.target.set(0, 1.7, 0);
    controls.minDistance = 4.5;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
  }
  controls.update();
});

// --- Clic en regalos / adornos 3D ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  if (Math.abs(e.clientX - pointerDownPos.x) > 6 || Math.abs(e.clientY - pointerDownPos.y) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0) {
    const item = hits[0].object.userData.item;
    if (Date.now() < TARGET_DATE.getTime()) {
      showToast("🔒 Detalle anónimo sellado. Se abre el 25 de diciembre.");
    } else {
      document.getElementById("read-text").textContent = item.msg;
      document.getElementById("modal-read").classList.remove("hidden");
    }
  }
});

// --- Lógica del Modal "Dejar detalle" (tarjetas + paletas) ---
const EMOJIS = { gift: "🎁", sphere: "🔴", cookie: "🍪", cane: "🍬", card: "💌", plant: "🌺" };
let selectedType = "gift";
let selectedShape = "cube";
let selectedC1 = "#dc2626";
let selectedC2 = "#facc15";

function updateLivePreview() {
  document.getElementById("preview-emoji").textContent = EMOJIS[selectedType] || "🎁";
  document.getElementById("preview-dot-1").style.background = selectedC1;
  document.getElementById("preview-dot-2").style.background = selectedC2;
  document.getElementById("gift-shape-group").style.display = selectedType === "gift" ? "block" : "none";
}

document.querySelectorAll("#type-grid .type-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#type-grid .type-card").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedType = btn.dataset.type;
    updateLivePreview();
  });
});

document.querySelectorAll("#shape-row .shape-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#shape-row .shape-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedShape = btn.dataset.shape;
  });
});

function bindSwatches(containerId, customId, onPick) {
  const wrap = document.getElementById(containerId);
  wrap.querySelectorAll("button.swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      wrap.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      onPick(btn.dataset.color);
      updateLivePreview();
    });
  });
  document.getElementById(customId).addEventListener("input", (e) => {
    wrap.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
    e.target.parentElement.classList.add("active");
    onPick(e.target.value);
    updateLivePreview();
  });
}

bindSwatches("swatch-c1", "custom-c1", (c) => (selectedC1 = c));
bindSwatches("swatch-c2", "custom-c2", (c) => (selectedC2 = c));
updateLivePreview();

// Modales generales
document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => document.getElementById(btn.dataset.close).classList.add("hidden"));
});

document.getElementById("btn-open-add").addEventListener("click", () => {
  updateLivePreview();
  document.getElementById("modal-add").classList.remove("hidden");
});

document.getElementById("form-add").addEventListener("submit", (e) => {
  e.preventDefault();
  state.items.push({
    type: selectedType,
    shape: selectedShape,
    c1: selectedC1,
    c2: selectedC2,
    msg: document.getElementById("item-message").value.trim(),
    y: Number((1.0 + Math.random() * 1.55).toFixed(2)),
    a: Number((Math.random() * Math.PI * 2).toFixed(2))
  });
  saveState();
  rebuildItems();
  document.getElementById("item-message").value = "";
  document.getElementById("modal-add").classList.add("hidden");
  showToast("✨ ¡Detalle colocado en 3D!");
});

document.getElementById("btn-customize").addEventListener("click", () => {
  document.getElementById("input-title").value = state.title;
  document.getElementById("color-tree").value = state.treeColor;
  document.getElementById("color-wall").value = state.wallColor;
  document.getElementById("color-roof").value = state.roofColor;
  document.getElementById("toggle-lights").checked = state.lightsOn;
  document.getElementById("modal-custom").classList.remove("hidden");
});

document.getElementById("form-custom").addEventListener("submit", (e) => {
  e.preventDefault();
  state.title = document.getElementById("input-title").value.trim() || "Mi Casita Navideña";
  state.treeColor = document.getElementById("color-tree").value;
  state.wallColor = document.getElementById("color-wall").value;
  state.roofColor = document.getElementById("color-roof").value;
  state.lightsOn = document.getElementById("toggle-lights").checked;
  applyCustomization();
  saveState();
  document.getElementById("modal-custom").classList.add("hidden");
  showToast("🎨 Casita actualizada");
});

// Compartir nativo
document.getElementById("btn-share").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}#data=${encodeState(state)}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: state.title, text: "🎄 Entra a mi casita 3D y deja un regalo anónimo:", url });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("🔗 Enlace copiado para compartir");
  } catch {
    prompt("Copia este enlace:", url);
  }
});

// Nuevo árbol / casita
document.getElementById("btn-new-tree").addEventListener("click", () => {
  if (confirm("¿Quieres crear tu propia casita y árbol desde cero?")) {
    localStorage.removeItem(STORAGE_KEY);
    history.replaceState(null, "", window.location.pathname);
    state = structuredClone(defaultState);
    if (isInside) btnInside.click();
    applyCustomization();
    rebuildItems();
    showToast("✨ Nueva casita lista para personalizar");
  }
});

// Cuenta regresiva en tiempo real (4 cajitas)
function updateCountdown() {
  const diff = Math.max(0, TARGET_DATE.getTime() - Date.now());
  document.getElementById("cd-d").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
  document.getElementById("cd-h").textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, "0");
  document.getElementById("cd-m").textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
  document.getElementById("cd-s").textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
}

// Animación principal
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  controls.update();

  // Parpadeo cálido del fuego de la chimenea
  fireLight.intensity = state.lightsOn ? 2.0 + Math.sin(t * 7) * 0.25 + Math.cos(t * 13) * 0.15 : 0;

  // Caída suave de nieve exterior
  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3 + 1] -= 0.014;
    if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 10;
  }
  snowGeo.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
}

// Inicializar
buildHouse();
buildTree();
applyCustomization();
rebuildItems();
updateCountdown();
setInterval(updateCountdown, 1000);
animate();
