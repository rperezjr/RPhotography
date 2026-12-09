const DATA_URL = "images/drive_ids.json";
const TEAM_PREFIX = "Sporting Springfield/";
const COVER_URL = (id) => `https://lh3.googleusercontent.com/d/${id}=w1200`;

const cardsContainer = document.getElementById("sporting-cards");
const subtitleEl = document.getElementById("sporting-subtitle");

function extractPhotoIds(items) {
  if (!items) return [];
  if (Array.isArray(items)) {
    return items
      .map((item) => (typeof item === "string" ? item : item && item.id))
      .filter(Boolean);
  }
  if (typeof items === "object") {
    return Object.entries(items)
      .filter(([fileName, id]) => id && !fileName.startsWith("._"))
      .map(([, id]) => id);
  }
  return [];
}

async function loadSportingHome() {
  if (!cardsContainer) return;

  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Only include Sporting Springfield match keys, never Monett Soccer
    const entries = Object.entries(data).filter(([key]) =>
      key.startsWith(TEAM_PREFIX)
    );

    if (!entries.length) {
      if (subtitleEl) {
        subtitleEl.textContent = "No Sporting Springfield matches synced yet.";
      }
      cardsContainer.innerHTML = `<p class="empty-state">No Sporting Springfield matches found in drive_ids.json.</p>`;
      return;
    }

    cardsContainer.innerHTML = "";
    const fragment = document.createDocumentFragment();
    let renderedCount = 0;

    entries.forEach(([key, items]) => {
      const ids = extractPhotoIds(items);
      if (!ids.length) return;

      renderedCount++;
      const label = key.slice(TEAM_PREFIX.length);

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

    if (renderedCount === 0) {
      if (subtitleEl) {
        subtitleEl.textContent = "Sporting Springfield folder has no photos yet.";
      }
      cardsContainer.innerHTML = `<p class="empty-state">Add photos to the Sporting Springfield match folder and run Auto-Sync.</p>`;
      return;
    }

    cardsContainer.appendChild(fragment);
  } catch (err) {
    console.error("Failed to load Sporting Springfield cards:", err);
    if (subtitleEl) {
      subtitleEl.textContent = "Could not load Sporting Springfield albums.";
    }
  }
}

loadSportingHome();