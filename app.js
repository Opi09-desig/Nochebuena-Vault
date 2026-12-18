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

// --- Escena Three.js ---
const container = document.getElementById("canvas-container");
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070b14, 0.022);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 5.6, 12.2);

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
controls.minDistance = 5.5;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.target.set(0, 2.0, 0);

// Luces
const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.25);
moonLight.position.set(7, 13, 8);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);

const interiorLight = new THREE.PointLight(0xffedd5, 1.8, 11);
interiorLight.position.set(0, 3.3, 0.5);
scene.add(interiorLight);

const fireLight = new THREE.PointLight(0xf97316, 2.4, 7.5);
fireLight.position.set(-2.1, 0.85, -2.4);
scene.add(fireLight);

// Plataforma nevada exterior
const baseMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(6.0, 6.3, 0.48, 64),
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

// --- Casita ampliada (7.2 x 6.8 x 4.0) ---
function buildHouse() {
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.12, 6.8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 })
  );
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  houseGroup.add(floor);

  const rugBorder = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.15, 0.03, 40),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 })
  );
  rugBorder.position.y = 0.125;
  houseGroup.add(rugBorder);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.0, 0.04, 40),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.95 })
  );
  rug.position.y = 0.135;
  rug.receiveShadow = true;
  houseGroup.add(rug);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 0.18), wallMat);
  backWall.position.set(0, 2.06, -3.32);
  backWall.receiveShadow = true;
  houseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.0, 6.8), wallMat);
  leftWall.position.set(-3.52, 2.06, 0);
  houseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.0, 6.8), wallMat);
  rightWall.position.set(3.52, 2.06, 0);
  houseGroup.add(rightWall);

  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 0.18), wallMat);
  frontTop.position.set(0, 3.46, 3.32);
  houseGroup.add(frontTop);

  const frontBottom = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 0.18), wallMat);
  frontBottom.position.set(0, 0.76, 3.32);
  houseGroup.add(frontBottom);

  const frontCenter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 0.18), wallMat);
  frontCenter.position.set(0, 2.16, 3.32);
  houseGroup.add(frontCenter);

  [-3.0, 3.0].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.18), wallMat);
    pillar.position.set(x, 2.16, 3.32);
    houseGroup.add(pillar);
  });

  [-1.7, 1.7].forEach((x) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 0.04), glassMat);
    pane.position.set(x, 2.16, 3.32);
    houseGroup.add(pane);

    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.22), trimMat);
    hBar.position.set(x, 2.16, 3.32);
    houseGroup.add(hBar);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.22), trimMat);
    vBar.position.set(x, 2.16, 3.32);
    houseGroup.add(vBar);
  });

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.9, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  door.position.set(0, 1.02, 3.32);
  houseGroup.add(door);

  const zBack = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 0.06), trimMat);
  zBack.position.set(0, 0.2, -3.2);
  houseGroup.add(zBack);

  [-3.4, 3.4].forEach((x) => {
    const zSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 6.5), trimMat);
    zSide.position.set(x, 0.2, 0);
    houseGroup.add(zSide);
  });

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(7.1, 0.12, 6.7),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  );
  ceiling.position.y = 4.05;
  houseGroup.add(ceiling);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.5, 4), roofMat);
  roof.position.set(0, 5.3, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  houseGroup.add(roof);

  const extChimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.5, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
  );
  extChimney.position.set(-1.9, 5.4, -1.6);
  houseGroup.add(extChimney);

  const fireplace = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.3, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  fireplace.position.set(-2.1, 0.75, -2.95);
  houseGroup.add(fireplace);

  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.1, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  mantle.position.set(-2.1, 1.44, -2.92);
  houseGroup.add(mantle);

  const fireGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.52, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.6 })
  );
  fireGlow.position.set(-2.1, 0.45, -2.68);
  houseGroup.add(fireGlow);

  [-2.5, -2.1, -1.7].forEach((x, idx) => {
    const sock = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.26, 0.08),
      new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x16a34a : 0xdc2626 })
    );
    sock.position.set(x, 1.22, -2.64);
    houseGroup.add(sock);
  });

  const frameOuter = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.78, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.4 })
  );
  frameOuter.position.set(2.0, 2.3, -3.21);
  houseGroup.add(frameOuter);

  const frameInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.62, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 })
  );
  frameInner.position.set(2.0, 2.3, -3.2);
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
      const dist = 1.15 + (giftIndex % 2) * 0.45;
      mesh.position.set(Math.cos(angle) * dist, 0.15, Math.sin(angle) * dist);
      mesh.rotation.y = angle;
      itemsGroup.add(mesh);
      giftIndex++;
    } else if (item.type === "plant") {
      const mesh = createPlantMesh(item);
      const angle = item.a ?? 4.2 + plantIndex * 0.6;
      mesh.position.set(Math.cos(angle) * 4.5, 0.0, Math.sin(angle) * 4.5);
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

// --- Nieve 3D circular (solo afuera de la casita) ---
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
    x = (Math.random() - 0.5) * 20;
    z = (Math.random() - 0.5) * 20;
  } while (Math.abs(x) < 3.8 && Math.abs(z) < 3.6);
  snowPos[i * 3] = x;
  snowPos[i * 3 + 1] = Math.random() * 11;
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
  interiorLight.intensity = state.lightsOn ? 1.8 : 0.35;
}

// --- Entrar / Salir del cuarto ---
const btnInside = document.getElementById("btn-toggle-inside");
const camHint = document.getElementById("camera-hint");

btnInside.addEventListener("click", () => {
  isInside = !isInside;
  btnInside.textContent = isInside ? "🏡 Salir" : "🏠 Entrar";
  camHint.textContent = isInside ? "Estás dentro · Gira 360°" : "Desliza para girar 360°";

  if (isInside) {
    camera.fov = 68;
    camera.updateProjectionMatrix();
    camera.position.set(0, 1.85, 2.95);
    controls.target.set(0, 1.5, -0.2);
    controls.minDistance = 1.4;
    controls.maxDistance = 3.1;
    controls.maxPolarAngle = Math.PI / 1.85;
  } else {
    camera.fov = 48;
    camera.updateProjectionMatrix();
    camera.position.set(0, 5.6, 12.2);
    controls.target.set(0, 2.0, 0);
    controls.minDistance = 5.5;
    controls.maxDistance = 18;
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

// --- Lógica del Modal "Dejar detalle" ---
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

// Nuevo árbol / casita (vacío y pide el nombre inmediatamente)
document.getElementById("btn-new-tree").addEventListener("click", () => {
  if (confirm("¿Crear una nueva casita y árbol vacío desde cero?")) {
    localStorage.removeItem(STORAGE_KEY);
    history.replaceState(null, "", window.location.pathname);
    state = {
      title: "Mi Casita Navideña",
      treeColor: "#15803d",
      wallColor: "#3b4252",
      roofColor: "#7f1d1d",
      lightsOn: true,
      items: []
    };
    if (isInside) btnInside.click();
    applyCustomization();
    rebuildItems();
    saveState();

    const titleInput = document.getElementById("input-title");
    titleInput.value = "";
    document.getElementById("color-tree").value = state.treeColor;
    document.getElementById("color-wall").value = state.wallColor;
    document.getElementById("color-roof").value = state.roofColor;
    document.getElementById("toggle-lights").checked = state.lightsOn;
    document.getElementById("modal-custom").classList.remove("hidden");
    setTimeout(() => titleInput.focus(), 50);
  }
});

// Cuenta regresiva en tiempo real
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

  fireLight.intensity = state.lightsOn ? 2.2 + Math.sin(t * 7) * 0.25 + Math.cos(t * 13) * 0.15 : 0;

  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3 + 1] -= 0.014;
    if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 11;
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
