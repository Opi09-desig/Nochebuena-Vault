(() => {
  "use strict";

  const STORAGE_KEY = "nochebuena_vault_v2";
  const TARGET_DATE = new Date("2026-12-25T00:00:00");
  let demoUnlocked = false;
  let toastTimer = null;

  const ICON_OPTIONS = {
    tree: [
      ["💌", "💌 Carta"],
      ["🔴", "🔴 Esfera roja"],
      ["🔵", "🔵 Esfera azul"],
      ["🍪", "🍪 Galletita"],
      ["🍬", "🍬 Bastón"],
      ["🔔", "🔔 Campana"],
      ["✨", "✨ Lucecitas"]
    ],
    base: [
      ["🎁", "🎁 Regalo"],
      ["🧸", "🧸 Peluche"],
      ["📦", "📦 Caja sorpresa"],
      ["🎧", "🎧 Música"]
    ],
    plant: [
      ["🌺", "🌺 Nochebuena"],
      ["🌿", "🌿 Muérdago"],
      ["🪴", "🪴 Pinito en maceta"],
      ["🌸", "🌸 Flor de invierno"]
    ],
    house: [
      ["🎀", "🎀 Moño / corona"],
      ["🕯️", "🕯️ Velita"],
      ["🍪", "🍪 Galletas"],
      ["🎅", "🎅 Santa"],
      ["⛄", "⛄ Muñeco nieve"],
      ["💌", "💌 Carta"]
    ]
  };

  const PLACE_LABELS = {
    tree: "En el árbol",
    base: "Bajo el árbol",
    plant: "Planta en jardín",
    house: "En la casita"
  };

  const defaultState = {
    house: { wall: "#334155", roof: "#7f1d1d", lights: true },
    items: [
      { sender: "Dani", category: "tree", icon: "💌", color: "#38bdf8", message: "¡Feliz Navidad! Cuelga tu esfera o deja una carta.", x: 48, y: 46 },
      { sender: "Dani", category: "tree", icon: "🍪", color: "#f59e0b", message: "Galletita de jengibre para el árbol.", x: 60, y: 66 },
      { sender: "Dani", category: "plant", icon: "🌺", color: "#ef4444", message: "Una nochebuena para adornar la entrada.", x: 0, y: 0 },
      { sender: "Dani", category: "house", icon: "🎀", color: "#ec4899", message: "Moño navideño en la casita.", x: 50, y: 44 }
    ]
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    days: $("days"),
    hours: $("hours"),
    minutes: $("minutes"),
    seconds: $("seconds"),
    treeItems: $("tree-items"),
    baseItems: $("base-items"),
    houseItems: $("house-items"),
    houseGarden: $("house-garden"),
    grid: $("items-grid"),
    count: $("item-count"),
    status: $("unlock-status"),
    modal: $("modal"),
    readModal: $("read-modal"),
    form: $("item-form"),
    category: $("category"),
    icon: $("icon"),
    wallColor: $("house-wall-color"),
    roofColor: $("house-roof-color"),
    houseStage: $("house-stage"),
    houseBody: $("house-body"),
    houseRoof: $("house-roof"),
    btnPreview: $("btn-preview"),
    toast: $("toast")
  };

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2600);
  }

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

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function isUnlocked() {
    return demoUnlocked || Date.now() >= TARGET_DATE.getTime();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function updateIconSelect() {
    const list = ICON_OPTIONS[els.category.value] || ICON_OPTIONS.tree;
    els.icon.innerHTML = list
      .map(([val, label]) => `<option value="${val}">${label}</option>`)
      .join("");
  }

  function applyHouseStyle() {
    els.houseBody.style.background = state.house.wall;
    els.houseRoof.style.borderBottomColor = state.house.roof;
    els.wallColor.value = state.house.wall;
    els.roofColor.value = state.house.roof;
    els.houseStage.classList.toggle("lights-off", !state.house.lights);
  }

  function initLights() {
    const colors = ["#fde047", "#f87171", "#38bdf8", "#4ade80", "#f472b6"];
    const coords = [
      [50, 22], [42, 34], [58, 34], [36, 48], [50, 48], [64, 48],
      [30, 65], [44, 62], [58, 63], [70, 66], [24, 79], [40, 80], [60, 80], [76, 79]
    ];
    $("tree-lights").innerHTML = coords
      .map(([x, y], i) => `<span class="bulb" style="left:${x}%;top:${y}%;background:${colors[i % colors.length]};animation-delay:${i * 0.15}s"></span>`)
      .join("");

    $("house-lights").innerHTML = Array.from({ length: 8 }, (_, i) =>
      `<span class="bulb" style="position:static;background:${colors[i % colors.length]};animation-delay:${i * 0.2}s"></span>`
    ).join("");
  }

  function openItem(item) {
    if (!isUnlocked()) {
      showToast("🔒 Sellado hasta el 25 dic (activa Modo demo para probar)");
      return;
    }
    $("read-icon").textContent = item.icon;
    $("read-sender").textContent = `De: ${item.sender}`;
    $("read-place").textContent = PLACE_LABELS[item.category] || "Detalle";
    $("read-message").textContent = item.message;
    els.readModal.classList.remove("hidden");
  }

  function render() {
    const unlocked = isUnlocked();
    applyHouseStyle();

    els.treeItems.innerHTML = "";
    els.baseItems.innerHTML = "";
    els.houseItems.innerHTML = "";
    els.houseGarden.innerHTML = "";
    els.grid.innerHTML = "";

    els.count.textContent = `${state.items.length} detalle${state.items.length === 1 ? "" : "s"} agregado${state.items.length === 1 ? "" : "s"}`;
    els.status.textContent = unlocked ? "🔓 ¡Todo desbloqueado!" : "🔒 Cartas y regalos se abren el 25 dic";

    state.items.forEach((item) => {
      if (item.category === "tree" || item.category === "house") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "floating-item";
        btn.textContent = item.icon;
        btn.title = item.sender;
        btn.style.left = `${item.x || 50}%`;
        btn.style.top = `${item.y || 55}%`;
        btn.addEventListener("click", () => openItem(item));
        (item.category === "tree" ? els.treeItems : els.houseItems).appendChild(btn);
      } else if (item.category === "base" || item.category === "plant") {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "ground-chip";
        chip.textContent = item.icon;
        chip.title = `${item.category === "plant" ? "Planta" : "Regalo"} de ${item.sender}`;
        chip.addEventListener("click", () => openItem(item));
        (item.category === "base" ? els.baseItems : els.houseGarden).appendChild(chip);
      }

      const card = document.createElement("article");
      card.className = "item-card";
      card.innerHTML = `
        <span class="seal-dot" style="background:${escapeHtml(item.color)}"></span>
        <div class="item-icon">${unlocked || item.category === "plant" ? item.icon : "🔒"}</div>
        <div class="item-title">${escapeHtml(item.sender)}</div>
        <div class="item-sub">${PLACE_LABELS[item.category] || "Detalle"} · ${unlocked ? "Toca para leer" : "Sellado"}</div>
      `;
      card.addEventListener("click", () => openItem(item));
      els.grid.appendChild(card);
    });
  }

  function randomPos(category) {
    if (category === "tree") {
      const y = 26 + Math.random() * 52;
      const spread = (y - 16) * 0.52;
      return { x: Math.round(50 + (Math.random() * 2 - 1) * spread), y: Math.round(y) };
    }
    return { x: Math.round(18 + Math.random() * 64), y: Math.round(22 + Math.random() * 54) };
  }

  function updateCountdown() {
    const diff = Math.max(0, TARGET_DATE.getTime() - Date.now());
    els.days.textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
    els.hours.textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, "0");
    els.minutes.textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
    els.seconds.textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
  }

  // Eventos de UI
  els.category.addEventListener("change", updateIconSelect);
  els.wallColor.addEventListener("input", (e) => {
    state.house.wall = e.target.value;
    applyHouseStyle();
    saveState();
  });
  els.roofColor.addEventListener("input", (e) => {
    state.house.roof = e.target.value;
    applyHouseStyle();
    saveState();
  });
  $("btn-toggle-lights").addEventListener("click", () => {
    state.house.lights = !state.house.lights;
    applyHouseStyle();
    saveState();
  });

  $("btn-open-modal").addEventListener("click", () => els.modal.classList.remove("hidden"));
  $("btn-close-modal").addEventListener("click", () => els.modal.classList.add("hidden"));
  $("btn-close-read").addEventListener("click", () => els.readModal.classList.add("hidden"));

  // Cerrar modales con Escape o clic fuera
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      els.modal.classList.add("hidden");
      els.readModal.classList.add("hidden");
    }
  });
  [els.modal, els.readModal].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) m.classList.add("hidden");
    });
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const category = els.category.value;
    const pos = randomPos(category);
    state.items.push({
      sender: $("sender").value.trim(),
      category,
      icon: els.icon.value,
      color: $("color").value,
      message: $("message").value.trim(),
      x: pos.x,
      y: pos.y
    });
    saveState();
    els.form.reset();
    updateIconSelect();
    els.modal.classList.add("hidden");
    showToast("✨ ¡Detalle agregado a la escena!");
    render();
  });

  els.btnPreview.addEventListener("click", () => {
    demoUnlocked = !demoUnlocked;
    els.btnPreview.textContent = demoUnlocked ? "Volver a sellar" : "Modo demo";
    render();
  });

  $("btn-share").addEventListener("click", async () => {
    const url = `${location.origin}${location.pathname}#data=${encodeState(state)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("🔗 Enlace copiado con tu árbol, casita y plantas");
    } catch {
      prompt("Copia este enlace:", url);
    }
  });

  // Sticker 512x512 para WhatsApp
  $("btn-sticker").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");

    g.fillStyle = "#0f172a";
    g.beginPath();
    g.roundRect(16, 16, 480, 480, 90);
    g.fill();
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 8;
    g.stroke();

    g.textAlign = "center";
    g.fillStyle = "#f8fafc";
    g.font = "bold 44px system-ui, sans-serif";
    g.fillText("🎄 Nochebuena", 256, 108);

    g.font = "110px serif";
    g.fillText("🎄🏠🌺", 256, 275);

    g.fillStyle = "#38bdf8";
    g.font = "bold 32px system-ui, sans-serif";
    g.fillText(`${state.items.length} detalles guardados`, 256, 365);

    g.fillStyle = "#cbd5e1";
    g.font = "22px system-ui, sans-serif";
    g.fillText("Se abre el 25 dic · D.C & Opi", 256, 422);

    const link = document.createElement("a");
    link.download = "sticker-nochebuena.png";
    link.href = c.toDataURL("image/png");
    link.click();
    showToast("Sticker 512×512 descargado");
  });

  // Preview 1200x630 para Open Graph (WhatsApp y Facebook)
  $("btn-og-image").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 630;
    const g = c.getContext("2d");

    const bg = g.createLinearGradient(0, 0, 1200, 630);
    bg.addColorStop(0, "#070b14");
    bg.addColorStop(0.5, "#172554");
    bg.addColorStop(1, "#3b0764");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1200, 630);

    g.fillStyle = "rgba(255, 255, 255, 0.06)";
    g.strokeStyle = "rgba(56, 189, 248, 0.45)";
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(60, 55, 1080, 520, 36);
    g.fill();
    g.stroke();

    g.textAlign = "center";
    g.fillStyle = "#38bdf8";
    g.font = "bold 28px system-ui, sans-serif";
    g.fillText("NAVIDAD 2026", 600, 130);

    g.fillStyle = "#f8fafc";
    g.font = "bold 62px system-ui, sans-serif";
    g.fillText("La Bóveda y Casita de Dani", 600, 220);

    g.font = "110px serif";
    g.fillText("🎄  🏠  🌺  🎁", 600, 360);

    g.fillStyle = "#cbd5e1";
    g.font = "32px system-ui, sans-serif";
    g.fillText("Cuelga tu esfera, carta, galletita o una nochebuena", 600, 445);

    g.fillStyle = "#94a3b8";
    g.font = "24px system-ui, sans-serif";
    g.fillText("Se desbloquea el 25 de diciembre · D.C & Opi", 600, 515);

    const link = document.createElement("a");
    link.download = "preview.png";
    link.href = c.toDataURL("image/png");
    link.click();
    showToast("preview.png (1200×630) descargado");
  });

  // Nieve animada
  const canvas = $("snow-canvas");
  const ctx = canvas.getContext("2d");
  const flakes = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  for (let i = 0; i < 65; i++) {
    flakes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.5 + 1,
      s: Math.random() * 0.8 + 0.3
    });
  }

  function animateSnow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    for (const f of flakes) {
      ctx.moveTo(f.x, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      f.y += f.s;
      f.x += Math.sin(f.y * 0.01) * 0.3;
      if (f.y > canvas.height) {
        f.y = -5;
        f.x = Math.random() * canvas.width;
      }
    }
    ctx.fill();
    requestAnimationFrame(animateSnow);
  }

  // Inicializar
  updateIconSelect();
  initLights();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  animateSnow();
  render();
})();