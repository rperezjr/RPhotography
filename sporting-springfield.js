const DATA_URL = "images/drive_ids.json";
const TEAM_PREFIX = "Sporting Springfield/";
const COVER_URL = (id) => `https://lh3.googleusercontent.com/d/${id}=w1200`;

const cardsContainer =
  document.getElementById("sporting-cards") ||
  document.getElementById("matches-grid") ||
  document.getElementById("match-cards");
const subtitleEl = document.getElementById("sporting-subtitle");
const searchInput =
  document.getElementById("sporting-search") ||
  document.querySelector('input[type="search"], input[placeholder*="Search"]');
const sortSelect =
  document.getElementById("sporting-sort") ||
  document.querySelector("select");

let allSportingMatches = [];

function extractPhotoIds(items) {
  if (!items) return [];
  if (Array.isArray(items)) {
    return items
      .map((item) => (typeof item === "string" ? item : item && item.id))
      .filter(Boolean);
  }
  if (typeof items === "object") {
    return Object.entries(items)
      .filter(([fileName, id]) => id && !String(fileName).startsWith("._"))
      .map(([, id]) => id);
  }
  return [];
}

function renderCards(matches) {
  if (!cardsContainer) return;
  cardsContainer.innerHTML = "";

  if (!matches.length) {
    cardsContainer.innerHTML = `<p class="empty-state">No matching Sporting Springfield games found.</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  matches.forEach(({ key, label, ids }) => {
    const card = document.createElement("a");
    card.className = "match-card";
    card.href = `sporting-gallery.html?match=${encodeURIComponent(key)}`;

    const img = document.createElement("img");
    img.src = COVER_URL(ids[0]);
    img.alt = `${label} cover photo`;
    img.loading = "lazy";
    img.decoding = "async";

    const title = document.createElement("h2");
    title.textContent = label;

    const meta = document.createElement("p");
    meta.textContent = `${ids.length} ${ids.length === 1 ? "photo" : "photos"}`;

    card.append(img, title, meta);
    fragment.appendChild(card);
  });

  cardsContainer.appendChild(fragment);
}

function applyFilters() {
  const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const sortMode = (sortSelect ? sortSelect.value : "newest").toLowerCase();

  let filtered = allSportingMatches.filter(
    (m) =>
      !query ||
      m.label.toLowerCase().includes(query) ||
      m.key.toLowerCase().includes(query)
  );

  if (sortMode.includes("name") || sortMode.includes("a-z")) {
    filtered = [...filtered].sort((a, b) => a.label.localeCompare(b.label));
  } else if (sortMode.includes("oldest")) {
    filtered = [...filtered].reverse();
  }

  renderCards(filtered);
}

async function loadSportingHome() {
  if (!cardsContainer) return;

  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    allSportingMatches = Object.entries(data)
      .filter(([key]) => key.startsWith(TEAM_PREFIX))
      .map(([key, items]) => ({
        key,
        label: key.slice(TEAM_PREFIX.length),
        ids: extractPhotoIds(items)
      }))
      .filter((m) => m.ids.length > 0);

    if (!allSportingMatches.length) {
      if (subtitleEl) {
        subtitleEl.textContent = "No Sporting Springfield matches synced yet.";
      }
      cardsContainer.innerHTML = `<p class="empty-state">No Sporting Springfield matches found in drive_ids.json.</p>`;
      return;
    }

    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (sortSelect) sortSelect.addEventListener("change", applyFilters);

    applyFilters();
  } catch (err) {
    console.error("Failed to load Sporting Springfield cards:", err);
    if (subtitleEl) {
      subtitleEl.textContent = "Could not load Sporting Springfield albums.";
    }
  }
}

loadSportingHome();