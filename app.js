import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const STORAGE_KEY = "nochebuena_3d_v5";
const TARGET_DATE = new Date("2026-12-25T00:00:00");

const defaultState = {
  title: "La Casita de Dani",
  treeColor: "#15803d",
  wallColor: "#3b4252",
  roofColor: "#7f1d1d",
  chimneyColor: "#475569",
  lightsOn: true,
  roofLightsOn: true,
  wreathOn: true,
  items: [
    { type: "gift", shape: "cube", c1: "#dc2626", c2: "#facc15", msg: "¡Feliz Navidad!", a: 0.5 },
    { type: "gift", shape: "flat", c1: "#7c3aed", c2: "#f8fafc", msg: "Un abrazo enorme.", a: 2.2 },
    { type: "sphere", c1: "#38bdf8", c2: "#f8fafc", msg: "Que se cumplan tus deseos.", y: 1.9, a: 0.9 },
    { type: "cookie", c1: "#b45309", c2: "#fef3c7", msg: "Galletita de jengibre.", y: 1.4, a: 3.4 },
    { type: "plant", c1: "#dc2626", c2: "#15803d", msg: "Una nochebuena para tu entrada.", a: 5.1 },
    { type: "wreath", c1: "#facc15", c2: "#dc2626", msg: "Un brillito para tu corona.", a: 1.2 }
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
      if (parsed && Array.isArray(parsed.items)) return { ...defaultState, ...parsed };
    } catch (_) {}
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...defaultState, ...JSON.parse(saved) };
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
scene.fog = new THREE.FogExp2(0x070b14, 0.019);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 120);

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

// Ajuste responsivo de cámara para celular, laptop y PC
function applyCameraMode(resetPos = true) {
  const isPortrait = window.innerHeight > window.innerWidth;
  if (isInside) {
    camera.fov = isPortrait ? 78 : 66;
    camera.updateProjectionMatrix();
    if (resetPos) {
      camera.position.set(0, isPortrait ? 2.05 : 1.95, isPortrait ? 3.55 : 3.4);
      controls.target.set(0, 1.55, -0.2);
    }
    controls.minDistance = 1.4;
    controls.maxDistance = 3.7;
    controls.maxPolarAngle = Math.PI / 1.85;
  } else {
    camera.fov = isPortrait ? 54 : 46;
    camera.updateProjectionMatrix();
    if (resetPos) {
      camera.position.set(0, isPortrait ? 6.4 : 5.8, isPortrait ? 16.0 : 13.4);
      controls.target.set(0, 2.2, 0);
    }
    controls.minDistance = 6.5;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
  }
  controls.update();
}
applyCameraMode(true);

// Luces
const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.25);
moonLight.position.set(8, 15, 9);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);

const interiorLight = new THREE.PointLight(0xffedd5, 1.9, 13);
interiorLight.position.set(0, 3.6, 0.5);
scene.add(interiorLight);

const fireLight = new THREE.PointLight(0xf97316, 2.5, 8.5);
fireLight.position.set(-2.5, 0.9, -2.9);
scene.add(fireLight);

// Plataforma nevada exterior
const baseMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(7.0, 7.3, 0.5, 64),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
);
baseMesh.position.y = -0.25;
baseMesh.receiveShadow = true;
scene.add(baseMesh);

// Grupos
const houseGroup = new THREE.Group();
const treeGroup = new THREE.Group();
const itemsGroup = new THREE.Group();
const lightsGroup = new THREE.Group();
const roofLightsGroup = new THREE.Group();
const wreathGroup = new THREE.Group();
scene.add(houseGroup, treeGroup, itemsGroup, lightsGroup, roofLightsGroup, wreathGroup);

// Materiales editables
const wallMat = new THREE.MeshStandardMaterial({ color: state.wallColor, roughness: 0.8 });
const roofMat = new THREE.MeshStandardMaterial({ color: state.roofColor, roughness: 0.72 });
const chimneyMat = new THREE.MeshStandardMaterial({ color: state.chimneyColor, roughness: 0.85 });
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

// --- Casita más amplia (8.4 x 8.0 x 4.4) ---
function buildHouse() {
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.12, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 })
  );
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  houseGroup.add(floor);

  const rugBorder = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.03, 40),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 })
  );
  rugBorder.position.y = 0.125;
  houseGroup.add(rugBorder);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.04, 40),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.95 })
  );
  rug.position.y = 0.135;
  rug.receiveShadow = true;
  houseGroup.add(rug);

  // Paredes trasera, izquierda y derecha
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.4, 0.18), wallMat);
  backWall.position.set(0, 2.26, -3.92);
  backWall.receiveShadow = true;
  houseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 8.0), wallMat);
  leftWall.position.set(-4.12, 2.26, 0);
  houseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 8.0), wallMat);
  rightWall.position.set(4.12, 2.26, 0);
  houseGroup.add(rightWall);

  // Pared frontal con espacio real para 2 ventanas grandes
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.4, 0.18), wallMat);
  frontTop.position.set(0, 3.76, 3.92);
  houseGroup.add(frontTop);

  const frontBottom = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.5, 0.18), wallMat);
  frontBottom.position.set(0, 0.81, 3.92);
  houseGroup.add(frontBottom);

  const frontCenter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.56, 0.18), wallMat);
  frontCenter.position.set(0, 2.31, 3.92);
  houseGroup.add(frontCenter);

  [-3.45, 3.45].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.56, 0.18), wallMat);
    pillar.position.set(x, 2.31, 3.92);
    houseGroup.add(pillar);
  });

  [-1.9, 1.9].forEach((x) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 0.04), glassMat);
    pane.position.set(x, 2.31, 3.92);
    houseGroup.add(pane);

    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.22), trimMat);
    hBar.position.set(x, 2.31, 3.92);
    houseGroup.add(hBar);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.22), trimMat);
    vBar.position.set(x, 2.31, 3.92);
    houseGroup.add(vBar);
  });

  // Puerta de madera
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.1, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  door.position.set(0, 1.12, 3.92);
  houseGroup.add(door);

  // Corona navideña 3D en la puerta
  const wreathBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.085, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 })
  );
  wreathBase.position.set(0, 1.52, 4.08);
  wreathGroup.add(wreathBase);

  const wreathBow = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  wreathBow.position.set(0, 1.84, 4.13);
  wreathGroup.add(wreathBow);

  // Zoclos interiores
  const zBack = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 0.06), trimMat);
  zBack.position.set(0, 0.2, -3.8);
  houseGroup.add(zBack);

  [-4.0, 4.0].forEach((x) => {
    const zSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 7.7), trimMat);
    zSide.position.set(x, 0.2, 0);
    houseGroup.add(zSide);
  });

  // Techo interior + techo exterior
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(8.3, 0.12, 7.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  );
  ceiling.position.y = 4.45;
  houseGroup.add(ceiling);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 2.8, 4), roofMat);
  roof.position.set(0, 5.85, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  houseGroup.add(roof);

  // Luces navideñas alrededor de todo el borde del techo
  const roofColors = [0xfef08a, 0x38bdf8, 0xf87171, 0x4ade80, 0xf472b6];
  const edge = 4.52;
  const perSide = 12;
  let bulbIdx = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < perSide; i++) {
      const t = -edge + (i / perSide) * (edge * 2);
      let x = 0, z = 0;
      if (side === 0) { x = t; z = edge; }
      else if (side === 1) { x = edge; z = -t; }
      else if (side === 2) { x = -t; z = -edge; }
      else { x = -edge; z = t; }

      const col = roofColors[bulbIdx % roofColors.length];
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 8),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5 })
      );
      bulb.position.set(x, 4.44, z);
      roofLightsGroup.add(bulb);
      bulbIdx++;
    }
  }

  // Chimenea exterior (color editable)
  const extChimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.7), chimneyMat);
  extChimney.position.set(-2.2, 5.95, -1.9);
  houseGroup.add(extChimney);

  // Chimenea interior
  const fireplace = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.52), chimneyMat);
  fireplace.position.set(-2.5, 0.78, -3.55);
  houseGroup.add(fireplace);

  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.1, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  mantle.position.set(-2.5, 1.48, -3.52);
  houseGroup.add(mantle);

  const fireGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.55, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.6 })
  );
  fireGlow.position.set(-2.5, 0.45, -3.28);
  houseGroup.add(fireGlow);

  [-2.92, -2.5, -2.08].forEach((x, idx) => {
    const sock = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.28, 0.08),
      new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x16a34a : 0xdc2626 })
    );
    sock.position.set(x, 1.26, -3.22);
    houseGroup.add(sock);
  });

  // Cuadro interior
  const frameOuter = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.84, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.4 })
  );
  frameOuter.position.set(2.3, 2.45, -3.81);
  houseGroup.add(frameOuter);

  const frameInner = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.68, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 })
  );
  frameInner.position.set(2.3, 2.45, -3.8);
  houseGroup.add(frameInner);
}

// --- Árbol 3D ---
function buildTree() {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.65, 14),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  trunk.position.y = 0.44;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tiers = [
    { r: 1.25, h: 1.05, y: 1.15 },
    { r: 1.0, h: 0.95, y: 1.75 },
    { r: 0.76, h: 0.85, y: 2.28 },
    { r: 0.48, h: 0.7, y: 2.75 }
  ];

  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 24), treeMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);
  });

  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
  );
  star.position.y = 3.22;
  treeGroup.add(star);

  const bulbColors = [0xfef08a, 0x38bdf8, 0xf87171, 0x4ade80, 0xf472b6];
  for (let i = 0; i < 32; i++) {
    const t = i / 32;
    const y = 0.85 + t * 2.15;
    const radius = (1 - t) * 1.08 + 0.14;
    const angle = i * 0.85;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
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
  let w = 0.44, h = 0.44, d = 0.44;
  if (item.shape === "flat") { w = 0.62; h = 0.24; d = 0.48; }
  if (item.shape === "tall") { w = 0.36; h = 0.62; d = 0.36; }

  const boxMat = new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.48 });
  const ribMat = new THREE.MeshStandardMaterial({ color: item.c2, roughness: 0.32, metalness: 0.25 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.userData = { item };
  clickableMeshes.push(box);
  g.add(box);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, h + 0.025, 0.08), ribMat);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.025, d + 0.025), ribMat);
  r2.position.y = h / 2;
  g.add(r2);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 16), ribMat);
  bow.position.y = h + 0.06;
  bow.rotation.x = Math.PI / 2;
  g.add(bow);
  return g;
}

function createPlantMesh(item) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.18, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 })
  );
  pot.position.y = 0.18;
  pot.userData = { item };
  clickableMeshes.push(pot);
  g.add(pot);

  const petalMat = new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), petalMat);
    const ang = (i / 6) * Math.PI * 2;
    petal.position.set(Math.cos(ang) * 0.15, 0.44, Math.sin(ang) * 0.15);
    petal.rotation.z = -Math.cos(ang) * 0.9;
    petal.rotation.x = Math.sin(ang) * 0.9;
    g.add(petal);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  center.position.y = 0.47;
  g.add(center);
  return g;
}

function createOrnamentMesh(item) {
  const g = new THREE.Group();
  let mainMesh;

  if (item.type === "sphere" || item.type === "wreath") {
    const r = item.type === "wreath" ? 0.065 : 0.125;
    mainMesh = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 14),
      new THREE.MeshStandardMaterial({ color: item.c1, metalness: 0.5, roughness: 0.22 })
    );
  } else if (item.type === "cookie") {
    mainMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.045, 16),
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
      new THREE.CylinderGeometry(0.032, 0.032, 0.32, 10),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.4 })
    );
  } else {
    mainMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.16, 0.035),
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
  let wreathIndex = 0;

  state.items.forEach((item) => {
    if (item.type === "gift") {
      const mesh = createGiftMesh(item);
      const angle = item.a ?? giftIndex * 1.1;
      const dist = 1.25 + (giftIndex % 2) * 0.48;
      mesh.position.set(Math.cos(angle) * dist, 0.15, Math.sin(angle) * dist);
      mesh.rotation.y = angle;
      itemsGroup.add(mesh);
      giftIndex++;
    } else if (item.type === "plant") {
      const mesh = createPlantMesh(item);
      const angle = item.a ?? 4.2 + plantIndex * 0.6;
      mesh.position.set(Math.cos(angle) * 5.4, 0.0, Math.sin(angle) * 5.4);
      itemsGroup.add(mesh);
      plantIndex++;
    } else if (item.type === "wreath") {
      const mesh = createOrnamentMesh(item);
      const angle = item.a ?? wreathIndex * 0.9;
      mesh.position.set(Math.cos(angle) * 0.32, 1.52 + Math.sin(angle) * 0.32, 4.15);
      itemsGroup.add(mesh);
      wreathIndex++;
    } else {
      const mesh = createOrnamentMesh(item);
      const y = item.y ?? 1.15 + Math.random() * 1.45;
      const t = (y - 0.85) / 2.25;
      const r = Math.max(0.24, (1 - t) * 1.18);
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

const snowCount = 280;
const snowPos = new Float32Array(snowCount * 3);
function placeSnowflake(i) {
  let x, z;
  do {
    x = (Math.random() - 0.5) * 24;
    z = (Math.random() - 0.5) * 24;
  } while (Math.abs(x) < 4.5 && Math.abs(z) < 4.3);
  snowPos[i * 3] = x;
  snowPos[i * 3 + 1] = Math.random() * 12;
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
  chimneyMat.color.set(state.chimneyColor || "#475569");
  lightsGroup.visible = state.lightsOn;
  roofLightsGroup.visible = state.roofLightsOn !== false;
  wreathGroup.visible = state.wreathOn !== false;
  interiorLight.intensity = state.lightsOn ? 1.9 : 0.35;
}

// --- Entrar / Salir del cuarto ---
const btnInside = document.getElementById("btn-toggle-inside");
const camHint = document.getElementById("camera-hint");

btnInside.addEventListener("click", () => {
  isInside = !isInside;
  btnInside.textContent = isInside ? "🏡 Salir" : "🏠 Entrar";
  camHint.textContent = isInside ? "Estás dentro · Gira 360°" : "Desliza para girar 360°";
  applyCameraMode(true);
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

// --- Helper para paletas de colores ---
function bindSwatches(containerId, customId, onPick) {
  const wrap = document.getElementById(containerId);
  const customInput = document.getElementById(customId);

  wrap.querySelectorAll("button.swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      wrap.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      onPick(btn.dataset.color);
    });
  });

  customInput.addEventListener("input", (e) => {
    wrap.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
    e.target.parentElement.classList.add("active");
    onPick(e.target.value);
  });

  return function setActive(hex) {
    const lower = String(hex).toLowerCase();
    let matched = false;
    wrap.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
    wrap.querySelectorAll("button.swatch").forEach((btn) => {
      if (btn.dataset.color.toLowerCase() === lower) {
        btn.classList.add("active");
        matched = true;
      }
    });
    customInput.value = hex;
    if (!matched) customInput.parentElement.classList.add("active");
  };
}

// --- Modal "Dejar detalle" ---
const EMOJIS = { gift: "🎁", sphere: "🔴", cookie: "🍪", cane: "🍬", card: "💌", plant: "🌺", wreath: "🎀" };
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

bindSwatches("swatch-c1", "custom-c1", (c) => { selectedC1 = c; updateLivePreview(); });
bindSwatches("swatch-c2", "custom-c2", (c) => { selectedC2 = c; updateLivePreview(); });
updateLivePreview();

// --- Modal "Personalizar tu casita" ---
let draftTree = state.treeColor;
let draftWall = state.wallColor;
let draftRoof = state.roofColor;
let draftChimney = state.chimneyColor;

const setTreeSwatch = bindSwatches("swatch-tree", "custom-tree", (c) => (draftTree = c));
const setWallSwatch = bindSwatches("swatch-wall", "custom-wall", (c) => (draftWall = c));
const setRoofSwatch = bindSwatches("swatch-roof", "custom-roof", (c) => (draftRoof = c));
const setChimneySwatch = bindSwatches("swatch-chimney", "custom-chimney", (c) => (draftChimney = c));

function openCustomModal(emptyTitle = false) {
  const titleInput = document.getElementById("input-title");
  titleInput.value = emptyTitle ? "" : state.title;
  draftTree = state.treeColor;
  draftWall = state.wallColor;
  draftRoof = state.roofColor;
  draftChimney = state.chimneyColor || "#475569";

  setTreeSwatch(draftTree);
  setWallSwatch(draftWall);
  setRoofSwatch(draftRoof);
  setChimneySwatch(draftChimney);

  document.getElementById("toggle-lights").checked = state.lightsOn;
  document.getElementById("toggle-roof-lights").checked = state.roofLightsOn !== false;
  document.getElementById("toggle-wreath").checked = state.wreathOn !== false;
  document.getElementById("modal-custom").classList.remove("hidden");
  if (emptyTitle) setTimeout(() => titleInput.focus(), 50);
}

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
    y: Number((1.05 + Math.random() * 1.65).toFixed(2)),
    a: Number((Math.random() * Math.PI * 2).toFixed(2))
  });
  saveState();
  rebuildItems();
  document.getElementById("item-message").value = "";
  document.getElementById("modal-add").classList.add("hidden");
  showToast("✨ ¡Detalle colocado en 3D!");
});

document.getElementById("btn-customize").addEventListener("click", () => openCustomModal(false));

document.getElementById("form-custom").addEventListener("submit", (e) => {
  e.preventDefault();
  state.title = document.getElementById("input-title").value.trim() || "Mi Casita Navideña";
  state.treeColor = draftTree;
  state.wallColor = draftWall;
  state.roofColor = draftRoof;
  state.chimneyColor = draftChimney;
  state.lightsOn = document.getElementById("toggle-lights").checked;
  state.roofLightsOn = document.getElementById("toggle-roof-lights").checked;
  state.wreathOn = document.getElementById("toggle-wreath").checked;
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
  if (confirm("¿Crear una nueva casita y árbol vacío desde cero?")) {
    localStorage.removeItem(STORAGE_KEY);
    history.replaceState(null, "", window.location.pathname);
    state = {
      title: "Mi Casita Navideña",
      treeColor: "#15803d",
      wallColor: "#3b4252",
      roofColor: "#7f1d1d",
      chimneyColor: "#475569",
      lightsOn: true,
      roofLightsOn: true,
      wreathOn: true,
      items: []
    };
    if (isInside) btnInside.click();
    applyCustomization();
    rebuildItems();
    saveState();
    openCustomModal(true);
  }
});

// Cuenta regresiva
function updateCountdown() {
  const diff = Math.max(0, TARGET_DATE.getTime() - Date.now());
  document.getElementById("cd-d").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
  document.getElementById("cd-h").textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, "0");
  document.getElementById("cd-m").textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
  document.getElementById("cd-s").textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
}

// Responsivo al girar celular o cambiar ventana
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  renderer.setSize(window.innerWidth, window.innerHeight);
  applyCameraMode(false);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  controls.update();

  fireLight.intensity = state.lightsOn ? 2.3 + Math.sin(t * 7) * 0.25 + Math.cos(t * 13) * 0.15 : 0;

  // Parpadeo suave en las luces del techo
  if (roofLightsGroup.visible) {
    roofLightsGroup.children.forEach((bulb, i) => {
      bulb.material.emissiveIntensity = 1.0 + Math.sin(t * 3 + i * 0.6) * 0.55;
    });
  }

  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3 + 1] -= 0.015;
    if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 12;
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
