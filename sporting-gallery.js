const DATA_URL = "images/drive_ids.json";
const TEAM_PREFIX = "Sporting Springfield/";
const GRID_URL = (id) => `https://lh3.googleusercontent.com/d/${id}=w900`;
const FULL_URL = (id) => `https://lh3.googleusercontent.com/d/${id}=w2000`;

let allMatches = {};
let activePhotos = [];
let currentIndex = 0;

const filterEl = document.getElementById("gallery-match-filter");
const titleEl = document.getElementById("gallery-title");
const countEl = document.getElementById("gallery-count");
const gridEl = document.getElementById("gallery-grid");
const modal = document.getElementById("lightbox-modal");
const modalImg = document.getElementById("lightbox-img");
const counterEl = document.getElementById("lightbox-counter");

function formatMatchLabel(key) {
  return key.startsWith(TEAM_PREFIX) ? key.slice(TEAM_PREFIX.length) : key;
}

function normalizePhotos(fileMap) {
  if (!fileMap || typeof fileMap !== "object") return [];

  if (Array.isArray(fileMap)) {
    return fileMap
      .map((item, i) =>
        typeof item === "string"
          ? [`Photo ${i + 1}`, item]
          : [item && (item.name || item.fileName || `Photo ${i + 1}`), item && item.id]
      )
      .filter(([fileName, id]) => Boolean(id) && !String(fileName).startsWith("._"));
  }

  return Object.entries(fileMap).filter(
    ([fileName, id]) => Boolean(id) && !String(fileName).startsWith("._")
  );
}

async function initSportingGallery() {
  if (!gridEl || !filterEl || !titleEl || !countEl) return;

  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    allMatches = {};
    Object.entries(data).forEach(([key, fileMap]) => {
      if (!key.startsWith(TEAM_PREFIX)) return;
      const photos = normalizePhotos(fileMap);
      if (photos.length > 0) {
        allMatches[key] = photos;
      }
    });

    const keys = Object.keys(allMatches);
    filterEl.innerHTML = "";

    if (!keys.length) {
      titleEl.textContent = "Sporting Springfield Gallery";
      countEl.textContent = "0 photos";
      gridEl.innerHTML = `<p class="empty-state">No Sporting Springfield photos synced yet.</p>`;
      return;
    }

    keys.forEach((key) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = formatMatchLabel(key);
      filterEl.appendChild(opt);
    });

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("match");
    const initialKey = requested && allMatches[requested] ? requested : keys[0];

    filterEl.value = initialKey;
    renderMatch(initialKey);

    filterEl.addEventListener("change", (e) => {
      const selected = e.target.value;
      const url = new URL(window.location);
      url.searchParams.set("match", selected);
      window.history.replaceState({}, "", url);
      renderMatch(selected);
    });
  } catch (err) {
    console.error("Failed to initialize Sporting Springfield gallery:", err);
    titleEl.textContent = "Sporting Springfield Gallery";
    countEl.textContent = "0 photos";
    gridEl.innerHTML = `<p class="empty-state">Unable to load gallery data.</p>`;
  }
}

function renderMatch(key) {
  activePhotos = allMatches[key] || [];
  const label = formatMatchLabel(key);
  titleEl.textContent = label;
  countEl.textContent = `${activePhotos.length} ${activePhotos.length === 1 ? "photo" : "photos"}`;
  gridEl.innerHTML = "";

  if (!activePhotos.length) {
    gridEl.innerHTML = `<p class="empty-state">No photos in this match.</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  activePhotos.forEach(([fileName, id], idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "photo-card";
    btn.setAttribute("aria-label", `View ${fileName}`);

    const img = document.createElement("img");
    img.src = GRID_URL(id);
    img.alt = `${label} - ${fileName}`;
    img.loading = "lazy";
    img.decoding = "async";

    btn.appendChild(img);
    btn.addEventListener("click", () => openLightbox(idx));
    fragment.appendChild(btn);
  });

  gridEl.appendChild(fragment);
}

function openLightbox(idx) {
  if (!activePhotos.length || !modal) return;
  currentIndex = idx;
  updateLightbox();
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

function updateLightbox() {
  if (!activePhotos.length || !modalImg || !counterEl) return;
  const [fileName, id] = activePhotos[currentIndex];
  modalImg.src = FULL_URL(id);
  modalImg.alt = fileName;
  counterEl.textContent = `${currentIndex + 1} / ${activePhotos.length}`;
}

function step(delta) {
  if (!activePhotos.length) return;
  currentIndex = (currentIndex + delta + activePhotos.length) % activePhotos.length;
  updateLightbox();
}

const closeBtn = document.getElementById("lightbox-close");
const prevBtn = document.getElementById("lightbox-prev");
const nextBtn = document.getElementById("lightbox-next");

if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
if (prevBtn) prevBtn.addEventListener("click", () => step(-1));
if (nextBtn) nextBtn.addEventListener("click", () => step(1));

if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeLightbox();
  });
}

document.addEventListener("keydown", (e) => {
  if (!modal || modal.classList.contains("hidden")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});

initSportingGallery();