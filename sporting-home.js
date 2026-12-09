const DATA_URL = "images/drive_ids.json";
const TEAM_PREFIX = "Sporting Springfield/";

const cardsContainer = document.getElementById("home-match-cards");
const searchInput = document.getElementById("home-search-input");
const sortSelect = document.getElementById("home-sort-select");

let allSportingMatches = [];

function buildPhotoUrls(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId) return [];
  return [
    `https://lh3.googleusercontent.com/d/${cleanId}=w1200`,
    `https://drive.google.com/thumbnail?id=${cleanId}&sz=w1200`
  ];
}

function extractPhotoEntries(items) {
  if (!items) return [];

  if (Array.isArray(items)) {
    return items
      .map((item, idx) => {
        if (typeof item === "string") {
          return { name: `Photo ${idx + 1}`, id: item.trim() };
        }
        if (item && typeof item === "object") {
          return {
            name: String(item.name || item.fileName || `Photo ${idx + 1}`).trim(),
            id: String(item.id || item.fileId || "").trim()
          };
        }
        return null;
      })
      .filter((entry) => entry && entry.id && !entry.name.startsWith("._"));
  }

  if (typeof items === "object") {
    return Object.entries(items)
      .filter(([fileName, id]) => Boolean(id) && !String(fileName).startsWith("._"))
      .map(([fileName, id]) => ({
        name: String(fileName).trim(),
        id: String(id).trim()
      }));
  }

  return [];
}

function attachCoverPhoto(img, entries, label) {
  const sources = [];
  entries.forEach((entry) => {
    buildPhotoUrls(entry.id).forEach((url) => {
      sources.push({ name: entry.name, id: entry.id, url });
    });
  });

  if (!sources.length) {
    img.alt = `${label} Preview`;
    return;
  }

  let currentIndex = 0;

  function loadNextSource() {
    if (currentIndex >= sources.length) {
      img.alt = `${label} Preview`;
      return;
    }
    const next = sources[currentIndex++];
    img.src = next.url;
  }

  img.addEventListener("error", loadNextSource);
  loadNextSource();
}

function formatCardTitle(key, label) {
  const cleanLabel = String(label || "").trim();
  if (cleanLabel) {
    return cleanLabel.includes("/")
      ? cleanLabel.slice(cleanLabel.lastIndexOf("/") + 1).trim()
      : cleanLabel;
  }
  const cleanKey = String(key || "").trim();
  return cleanKey.includes("/")
    ? cleanKey.slice(cleanKey.lastIndexOf("/") + 1).trim()
    : cleanKey;
}

function renderMatchCards(matches) {
  if (!cardsContainer) return;
  cardsContainer.innerHTML = "";

  if (!matches.length) {
    cardsContainer.innerHTML = `<p class="empty-state">No matching Sporting Springfield matches found.</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();

  matches.forEach(({ key, label, entries }) => {
    const displayTitle = formatCardTitle(key, label);

    const card = document.createElement("a");
    card.className = "match-card";
    card.href = `sporting-gallery.html?match=${encodeURIComponent(key)}`;

    const img = document.createElement("img");
    img.alt = `${displayTitle} Preview`;
    img.loading = "lazy";
    img.decoding = "async";
    attachCoverPhoto(img, entries, displayTitle);

    const info = document.createElement("div");
    info.className = "match-card-info";

    const title = document.createElement("div");
    title.className = "match-card-title";
    title.textContent = displayTitle;

    const meta = document.createElement("div");
    meta.className = "match-card-meta";
    meta.textContent = `${entries.length} ${entries.length === 1 ? "Photo" : "Photos"} →`;

    info.append(title, meta);
    card.append(img, info);
    fragment.appendChild(card);
  });

  cardsContainer.appendChild(fragment);
}

function applyFiltersAndSort() {
  const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
  const sortMode = sortSelect ? sortSelect.value : "newest";

  let filtered = allSportingMatches.filter(
    (match) =>
      !query ||
      formatCardTitle(match.key, match.label).toLowerCase().includes(query) ||
      match.key.toLowerCase().includes(query)
  );

  if (sortMode === "name") {
    filtered = [...filtered].sort((a, b) =>
      formatCardTitle(a.key, a.label).localeCompare(formatCardTitle(b.key, b.label))
    );
  } else if (sortMode === "oldest") {
    filtered = [...filtered].reverse();
  }

  renderMatchCards(filtered);
}

async function initSportingHome() {
  if (!cardsContainer) return;

  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    allSportingMatches = Object.entries(data)
      .filter(([key]) => key.startsWith(TEAM_PREFIX))
      .map(([key, items]) => ({
        key,
        label: key.slice(TEAM_PREFIX.length).trim(),
        entries: extractPhotoEntries(items)
      }))
      .filter((match) => match.entries.length > 0);

    if (!allSportingMatches.length) {
      cardsContainer.innerHTML = `<p class="empty-state">No Sporting Springfield matches found in drive_ids.json.</p>`;
      return;
    }

    if (searchInput) searchInput.addEventListener("input", applyFiltersAndSort);
    if (sortSelect) sortSelect.addEventListener("change", applyFiltersAndSort);

    applyFiltersAndSort();
  } catch (err) {
    console.error("Error loading Sporting Springfield matches:", err);
    cardsContainer.innerHTML = `<p class="empty-state">Unable to load Sporting Springfield matches: ${err.message}</p>`;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSportingHome);
} else {
  initSportingHome();
}