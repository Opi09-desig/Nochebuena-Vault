import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const STORAGE_KEY = "nochebuena_3d_v3";
const TARGET_DATE = new Date("2026-12-25T00:00:00");

const defaultState = {
  title: "La Casita de Dani",
  treeColor: "#15803d",
  wallColor: "#334155",
  roofColor: "#7f1d1d",
  lightsOn: true,
  items: [
    { type: "gift", shape: "cube", c1: "#dc2626", c2: "#facc15", msg: "¡Feliz Navidad!", a: 0.4 },
    { type: "gift", shape: "flat", c1: "#7c3aed", c2: "#e2e8f0", msg: "Un abrazo gigante.", a: 2.1 },
    { type: "sphere", c1: "#38bdf8", c2: "#ffffff", msg: "Que se cumplan tus deseos.", y: 1.8, a: 1.0 },
    { type: "cookie", c1: "#b45309", c2: "#fef3c7", msg: "Galletita de jengibre.", y: 1.3, a: 3.5 },
    { type: "plant", c1: "#dc2626", c2: "#15803d", msg: "Una nochebuena para tu casita.", a: 5.2 }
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

// --- Toast ---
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
scene.fog = new THREE.FogExp2(0x0b1020, 0.032);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 5.2, 10.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 3.2;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.target.set(0, 1.8, 0);

// Luces
const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
dirLight.position.set(6, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

const warmInteriorLight = new THREE.PointLight(0xffb703, 2.2, 9);
warmInteriorLight.position.set(0, 2.2, 0.6);
scene.add(warmInteriorLight);

// Plataforma circular nevada
const baseGeo = new THREE.CylinderGeometry(4.6, 4.8, 0.45, 48);
const baseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
const baseMesh = new THREE.Mesh(baseGeo, baseMat);
baseMesh.position.y = -0.225;
baseMesh.receiveShadow = true;
scene.add(baseMesh);

// --- Grupos principales ---
const houseGroup = new THREE.Group();
const exteriorCutaway = new THREE.Group(); // Pared frontal + techo que se vuelven traslúcidos al "Entrar"
const treeGroup = new THREE.Group();
const itemsGroup = new THREE.Group();
const lightsGroup = new THREE.Group();

scene.add(houseGroup);
houseGroup.add(exteriorCutaway);
scene.add(treeGroup);
scene.add(itemsGroup);
scene.add(lightsGroup);

// Materiales editables (frontWallMat separado para no transparentar las paredes interiores)
const wallMat = new THREE.MeshStandardMaterial({ color: state.wallColor, roughness: 0.75 });
const frontWallMat = new THREE.MeshStandardMaterial({ color: state.wallColor, roughness: 0.75 });
const roofMat = new THREE.MeshStandardMaterial({ color: state.roofColor, roughness: 0.7 });
const treeMat = new THREE.MeshStandardMaterial({ color: state.treeColor, roughness: 0.65 });
const windowMat = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xfacc15,
  emissiveIntensity: 0.8
});

// --- Construcción de la Casita 3D ---
function buildHouse() {
  // Piso de madera interior
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.12, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 })
  );
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  houseGroup.add(floor);

  // Alfombra circular bajo el árbol
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.04, 32),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.95 })
  );
  rug.position.y = 0.13;
  rug.receiveShadow = true;
  houseGroup.add(rug);

  // Paredes trasera, izquierda y derecha (siempre sólidas)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.18), wallMat);
  backWall.position.set(0, 1.66, -2.35);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  houseGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 4.8), wallMat);
  leftWall.position.set(-2.55, 1.66, 0);
  leftWall.castShadow = true;
  houseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 4.8), wallMat);
  rightWall.position.set(2.55, 1.66, 0);
  rightWall.castShadow = true;
  houseGroup.add(rightWall);

  // Chimenea interior
  const fireplace = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.15, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  fireplace.position.set(-1.55, 0.68, -2.05);
  houseGroup.add(fireplace);

  const fireGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.45, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.4 })
  );
  fireGlow.position.set(-1.55, 0.42, -1.82);
  houseGroup.add(fireGlow);

  // Cuadro decorativo interior
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.6, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.3, roughness: 0.5 })
  );
  frame.position.set(1.45, 2.0, -2.23);
  houseGroup.add(frame);

  // Parte exterior que se vuelve traslúcida al "Entrar"
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.18), frontWallMat);
  frontWall.position.set(0, 1.66, 2.35);
  frontWall.castShadow = true;
  exteriorCutaway.add(frontWall);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.65, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  door.position.set(0, 0.9, 2.38);
  exteriorCutaway.add(door);

  [-1.45, 1.45].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.22), windowMat);
    win.position.set(x, 1.85, 2.38);
    exteriorCutaway.add(win);
  });

  // Techo piramidal
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.1, 4), roofMat);
  roof.position.set(0, 4.25, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  exteriorCutaway.add(roof);

  // Chimenea exterior
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.3, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
  );
  chimney.position.set(-1.3, 4.4, -1.2);
  exteriorCutaway.add(chimney);
}

// --- Construcción del Árbol 3D ---
function buildTree() {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.65, 12),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  trunk.position.y = 0.45;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const tiers = [
    { r: 1.25, h: 1.05, y: 1.15 },
    { r: 1.0, h: 0.95, y: 1.75 },
    { r: 0.75, h: 0.85, y: 2.3 },
    { r: 0.48, h: 0.72, y: 2.78 }
  ];

  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 20), treeMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);
  });

  // Estrella dorada
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
  );
  star.position.y = 3.26;
  treeGroup.add(star);

  // Luces en espiral
  const bulbColors = [0xfef08a, 0x38bdf8, 0xf87171, 0x4ade80, 0xf472b6];
  for (let i = 0; i < 28; i++) {
    const t = i / 28;
    const y = 0.85 + t * 2.15;
    const radius = (1 - t) * 1.08 + 0.14;
    const angle = i * 0.85;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshStandardMaterial({
        color: bulbColors[i % bulbColors.length],
        emissive: bulbColors[i % bulbColors.length],
        emissiveIntensity: 1.2
      })
    );
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    lightsGroup.add(bulb);
  }
}

// --- Crear objetos 3D ---
const clickableMeshes = [];

function createGiftMesh(item) {
  const g = new THREE.Group();
  let w = 0.45, h = 0.45, d = 0.45;
  if (item.shape === "flat") { w = 0.62; h = 0.24; d = 0.5; }
  if (item.shape === "tall") { w = 0.36; h = 0.64; d = 0.36; }

  const boxMat = new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.5 });
  const ribMat = new THREE.MeshStandardMaterial({ color: item.c2, roughness: 0.35, metalness: 0.2 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.userData = { item };
  clickableMeshes.push(box);
  g.add(box);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.08), ribMat);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.03, d + 0.03), ribMat);
  r2.position.y = h / 2;
  g.add(r2);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 16), ribMat);
  bow.position.y = h + 0.06;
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
      new THREE.SphereGeometry(0.13, 16, 16),
      new THREE.MeshStandardMaterial({ color: item.c1, metalness: 0.45, roughness: 0.25 })
    );
  } else if (item.type === "cookie") {
    mainMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.9 })
    );
    mainMesh.rotation.x = Math.PI / 2;
    const icing = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.015, 6, 12),
      new THREE.MeshStandardMaterial({ color: item.c2 })
    );
    icing.position.z = 0.03;
    g.add(icing);
  } else if (item.type === "cane") {
    mainMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.4 })
    );
  } else {
    mainMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.17, 0.04),
      new THREE.MeshStandardMaterial({ color: item.c1, roughness: 0.7 })
    );
    const seal = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 8),
      new THREE.MeshStandardMaterial({ color: item.c2 })
    );
    seal.position.z = 0.025;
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
      const dist = 1.1 + (giftIndex % 2) * 0.42;
      mesh.position.set(Math.cos(angle) * dist, 0.14, Math.sin(angle) * dist);
      mesh.rotation.y = angle;
      itemsGroup.add(mesh);
      giftIndex++;
    } else if (item.type === "plant") {
      const mesh = createPlantMesh(item);
      const angle = item.a ?? 4.2 + plantIndex * 0.6;
      mesh.position.set(Math.cos(angle) * 3.2, 0.0, Math.sin(angle) * 3.2);
      itemsGroup.add(mesh);
      plantIndex++;
    } else {
      const mesh = createOrnamentMesh(item);
      const y = item.y ?? 1.2 + Math.random() * 1.4;
      const t = (y - 0.8) / 2.3;
      const r = Math.max(0.25, (1 - t) * 1.18);
      const angle = item.a ?? Math.random() * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      mesh.lookAt(Math.cos(angle) * 5, y, Math.sin(angle) * 5);
      itemsGroup.add(mesh);
    }
  });

  document.getElementById("gift-counter").textContent =
    `${state.items.length} detalle${state.items.length === 1 ? "" : "s"} en la escena`;
}

// --- Nieve 3D ---
const snowCount = 220;
const snowPos = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 16;
  snowPos[i * 3 + 1] = Math.random() * 10;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
const snowPoints = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.75 })
);
scene.add(snowPoints);

// --- Aplicar personalización y transparencia ---
function applyCustomization() {
  document.getElementById("scene-title").textContent = state.title || "Mi Casita Navideña";
  treeMat.color.set(state.treeColor);
  wallMat.color.set(state.wallColor);
  frontWallMat.color.set(state.wallColor);
  roofMat.color.set(state.roofColor);

  // Hacer traslúcidos solo la pared frontal y el techo al entrar
  exteriorCutaway.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material.transparent = isInside;
      child.material.opacity = isInside ? 0.18 : 1.0;
      child.material.depthWrite = !isInside;
    }
  });

  lightsGroup.visible = state.lightsOn;
  warmInteriorLight.intensity = state.lightsOn ? 2.2 : 0.4;
  windowMat.emissiveIntensity = state.lightsOn ? 0.85 : 0.05;
}

// --- Entrar / Salir de la casita ---
const btnInside = document.getElementById("btn-toggle-inside");
btnInside.addEventListener("click", () => {
  isInside = !isInside;
  applyCustomization();
  btnInside.textContent = isInside ? "🏡 Ver fuera" : "🏠 Entrar";

  if (isInside) {
    camera.position.set(0, 2.5, 4.6);
    controls.target.set(0, 1.5, 0);
  } else {
    camera.position.set(0, 5.2, 10.5);
    controls.target.set(0, 1.8, 0);
  }
});

// --- Clic en regalos / adornos 3D (Raycaster) ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  const dx = Math.abs(e.clientX - pointerDownPos.x);
  const dy = Math.abs(e.clientY - pointerDownPos.y);
  if (dx > 6 || dy > 6) return;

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

// --- Modales y Formularios ---
document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.dataset.close).classList.add("hidden");
  });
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
  showToast("🎨 Escena actualizada");
});

const typeSelect = document.getElementById("item-type");
const shapeGroup = document.getElementById("gift-shape-group");
typeSelect.addEventListener("change", () => {
  shapeGroup.style.display = typeSelect.value === "gift" ? "block" : "none";
});

document.getElementById("btn-open-add").addEventListener("click", () => {
  shapeGroup.style.display = typeSelect.value === "gift" ? "block" : "none";
  document.getElementById("modal-add").classList.remove("hidden");
});

document.getElementById("form-add").addEventListener("submit", (e) => {
  e.preventDefault();
  const type = typeSelect.value;
  const newItem = {
    type,
    shape: document.getElementById("gift-shape").value,
    c1: document.getElementById("item-color-1").value,
    c2: document.getElementById("item-color-2").value,
    msg: document.getElementById("item-message").value.trim(),
    y: Number((1.0 + Math.random() * 1.7).toFixed(2)),
    a: Number((Math.random() * Math.PI * 2).toFixed(2))
  };
  state.items.push(newItem);
  saveState();
  rebuildItems();
  e.target.reset();
  document.getElementById("modal-add").classList.add("hidden");
  showToast("✨ ¡Colocado en 3D!");
});

// --- Compartir nativo ---
document.getElementById("btn-share").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}#data=${encodeState(state)}`;
  const shareData = {
    title: state.title,
    text: "🎄 Entra a mi casita 3D, decora el árbol o deja un regalo anónimo:",
    url
  };
  if (navigator.share) {
    try {
      await navigator.share(shareData);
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

// --- Crear tu propio árbol / nueva casita ---
document.getElementById("btn-new-tree").addEventListener("click", () => {
  if (confirm("¿Quieres crear una nueva casita y árbol desde cero?")) {
    localStorage.removeItem(STORAGE_KEY);
    history.replaceState(null, "", window.location.pathname);
    state = structuredClone(defaultState);
    isInside = false;
    btnInside.textContent = "🏠 Entrar";
    camera.position.set(0, 5.2, 10.5);
    controls.target.set(0, 1.8, 0);
    applyCustomization();
    rebuildItems();
    showToast("✨ Nueva escena lista para decorar");
  }
});

// --- Cuenta regresiva ---
function updateCountdown() {
  const diff = TARGET_DATE.getTime() - Date.now();
  const el = document.getElementById("countdown-text");
  if (diff <= 0) {
    el.textContent = "🔓 ¡Ya puedes abrir los regalos!";
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  el.textContent = `Se abre en ${d}d ${h}h · 25 de diciembre`;
}

// --- Animación ---
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();

  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    pos[i * 3 + 1] -= 0.015;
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
setInterval(updateCountdown, 60000);
animate();
