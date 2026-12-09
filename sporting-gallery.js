/**
 * RPhotography - Sporting Springfield Gallery Engine
 * Pulls photos dynamically for Sporting Springfield folders from drive_ids.json
 */

const JSON_URL = 'images/drive_ids.json';
const SPORTING_PREFIX = 'Sporting Springfield/';
const MONETT_PREFIX = 'Monett Soccer/';

let MATCH_DATA_MAP = {};
let MATCH_LIST = [];
let currentMatch = null;
let loadedImagesMap = new Map();
let currentGalleryList = [];
let filteredGalleryList = [];
let activeIndex = 0;
let lightboxSlots = [];

const gallery = document.getElementById('gallery');
const syncStatus = document.getElementById('sync-status');
const matchSelect = document.getElementById('match-select');
const gameTitleInput = document.getElementById('game-title-input');
const updateTitleBtn = document.getElementById('update-title-btn');
const displayGameTitle = document.getElementById('display-game-title');
const photoCountBadge = document.getElementById('photo-count-badge');

const lightbox = document.getElementById('lightbox');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');

function isSportingSpringfieldKey(key) {
  const raw = String(key || '').trim();
  if (!raw.startsWith(SPORTING_PREFIX)) return false;
  if (raw.startsWith(MONETT_PREFIX)) return false;
  if (raw.toLowerCase().includes('monett soccer')) return false;
  return true;
}

function slugifyMatch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function stripFolderPrefix(rawTitle) {
  const clean = String(rawTitle || '').trim();
  const withoutSporting = clean.startsWith(SPORTING_PREFIX)
    ? clean.slice(SPORTING_PREFIX.length)
    : clean;
  return withoutSporting.includes('/')
    ? withoutSporting.slice(withoutSporting.lastIndexOf('/') + 1).trim()
    : withoutSporting.trim();
}

function buildFullUrl(fileId) {
  return fileId ? `https://lh3.googleusercontent.com/d/${fileId}=w1600` : '';
}

function buildThumbUrl(fileId) {
  return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000` : '';
}

async function loadDriveMappings() {
  try {
    const res = await fetch(`${JSON_URL}?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      MATCH_DATA_MAP = await res.json();

      MATCH_LIST = Object.keys(MATCH_DATA_MAP)
        .filter(isSportingSpringfieldKey)
        .sort((a, b) => stripFolderPrefix(a).localeCompare(stripFolderPrefix(b)))
        .map(rawKey => {
          const displayTitle = stripFolderPrefix(rawKey) || rawKey;
          return {
            id: slugifyMatch(rawKey),
            rawKey,
            title: displayTitle,
            filesMap: MATCH_DATA_MAP[rawKey] || {}
          };
        });
    }
  } catch (e) {
    console.warn('Could not load drive_ids.json', e);
  }
}

function resolveInitialMatch() {
  const params = new URLSearchParams(window.location.search);
  const rawMatch = (params.get('match') || '').trim();
  if (!rawMatch) return MATCH_LIST[0];

  const normalizedSlug = slugifyMatch(rawMatch);
  return (
    MATCH_LIST.find(
      m =>
        m.rawKey === rawMatch ||
        m.rawKey.toLowerCase() === rawMatch.toLowerCase() ||
        m.title.toLowerCase() === rawMatch.toLowerCase() ||
        m.id === rawMatch ||
        m.id === normalizedSlug
    ) || MATCH_LIST[0]
  );
}

function initializeMatchDropdown() {
  if (!matchSelect || MATCH_LIST.length === 0) return;

  matchSelect.innerHTML = '';
  MATCH_LIST.forEach(match => {
    const opt = document.createElement('option');
    opt.value = match.id;
    opt.textContent = match.title;
    if (match.id === currentMatch?.id) opt.selected = true;
    matchSelect.appendChild(opt);
  });

  matchSelect.addEventListener('change', (e) => {
    const selected = MATCH_LIST.find(m => m.id === e.target.value);
    if (selected) {
      window.history.replaceState({}, '', `sporting-gallery.html?match=${encodeURIComponent(selected.id)}`);
      loadMatchPhotos(selected);
    }
  });
}

async function loadMatchPhotos(match) {
  currentMatch = match;
  if (!currentMatch) return;

  if (displayGameTitle) displayGameTitle.textContent = currentMatch.title;
  if (matchSelect) matchSelect.value = currentMatch.id;

  if (gallery) {
    gallery.innerHTML = '<div class="empty-state" id="empty-state">Loading match photos...</div>';
  }
  loadedImagesMap.clear();
  currentGalleryList = [];
  filteredGalleryList = [];

  if (photoCountBadge) photoCountBadge.textContent = '0 Photos';
  if (syncStatus) syncStatus.textContent = `Loading ${currentMatch.title}...`;

  const filenames = Object.keys(currentMatch.filesMap)
    .filter(name => !name.startsWith('.'))
    .sort((a, b) => {
      const numA = parseInt(a.replace(/[^0-9]/g, ''), 10) || 0;
      const numB = parseInt(b.replace(/[^0-9]/g, ''), 10) || 0;
      return numA - numB;
    });

  if (filenames.length === 0) {
    if (gallery) {
      gallery.innerHTML = '<div class="empty-state" id="empty-state">No photos found for this match.</div>';
    }
    if (syncStatus) syncStatus.textContent = 'No photos available';
    return;
  }

  currentGalleryList = filenames.map(filename => {
    const photoNum = parseInt(filename.replace(/[^0-9]/g, ''), 10) || 0;
    const fileId = String(currentMatch.filesMap[filename] || '').trim();
    return {
      filename,
      fileId,
      fullUrl: buildFullUrl(fileId),
      thumbUrl: buildThumbUrl(fileId),
      fallbackUrl: fileId ? `https://lh3.googleusercontent.com/d/${fileId}` : '',
      photoNum
    };
  });

  if (gallery) gallery.innerHTML = '';

  currentGalleryList.forEach((item, index) => {
    const cardElement = createPhotoCard(item, index < 6);
    loadedImagesMap.set(item.filename, cardElement);
    if (gallery) gallery.appendChild(cardElement);
  });

  filterGallery();
  if (syncStatus) {
    syncStatus.textContent = `Google Drive Sync Active (${currentGalleryList.length} Photos Loaded)`;
  }
}

function filterGallery() {
  const searchTerm = gameTitleInput ? gameTitleInput.value.toLowerCase().trim() : '';
  filteredGalleryList = currentGalleryList.filter(
    item => searchTerm === '' || item.photoNum.toString().includes(searchTerm)
  );

  const visibleNames = new Set(filteredGalleryList.map(item => item.filename));
  loadedImagesMap.forEach((cardElement, filename) => {
    cardElement.style.display = visibleNames.has(filename) ? '' : 'none';
  });

  if (photoCountBadge) {
    photoCountBadge.textContent = `${filteredGalleryList.length} Photos`;
  }
}

if (gameTitleInput) gameTitleInput.addEventListener('input', filterGallery);
if (updateTitleBtn) updateTitleBtn.addEventListener('click', filterGallery);

function createPhotoCard(item, isTopRow) {
  const { filename, fullUrl, thumbUrl, fallbackUrl, photoNum } = item;
  const card = document.createElement('div');
  card.className = 'photo-card';
  card.dataset.filename = filename;

  const img = document.createElement('img');
  img.loading = isTopRow ? 'eager' : 'lazy';
  img.decoding = 'async';
  img.alt = `Shot ${photoNum}`;

  const candidates = [thumbUrl, fallbackUrl, fullUrl].filter(Boolean);
  let candidateIdx = 0;

  function tryNextImage() {
    if (candidateIdx >= candidates.length) {
      card.remove();
      currentGalleryList = currentGalleryList.filter(entry => entry.filename !== filename);
      loadedImagesMap.delete(filename);
      filterGallery();
      return;
    }
    img.src = candidates[candidateIdx++];
  }

  img.addEventListener('error', tryNextImage);
  tryNextImage();

  card.appendChild(img);
  card.addEventListener('click', () => {
    const index = filteredGalleryList.findIndex(entry => entry.filename === filename);
    if (index !== -1) openLightbox(index);
  });

  return card;
}

function initLightboxSlots() {
  lightboxSlots = [
    { offset: -2, isCenter: false, img: document.getElementById('card-far-left')?.querySelector('img') },
    { offset: -1, isCenter: false, img: document.getElementById('card-left')?.querySelector('img') },
    { offset: 0,  isCenter: true,  img: document.getElementById('card-center')?.querySelector('img') },
    { offset: 1,  isCenter: false, img: document.getElementById('card-right')?.querySelector('img') },
    { offset: 2,  isCenter: false, img: document.getElementById('card-far-right')?.querySelector('img') }
  ].filter(slot => slot.img !== null);
}

function openLightbox(index) {
  activeIndex = index;
  updateLightboxContent();
  if (lightbox) {
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeLightbox() {
  if (lightbox) {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function updateLightboxContent() {
  const total = filteredGalleryList.length;
  if (total === 0) return;
  const getIdx = (offset) => (activeIndex + offset + total) % total;

  lightboxSlots.forEach(slot => {
    const item = filteredGalleryList[getIdx(slot.offset)];
    if (!item) return;
    slot.img.src = item.fullUrl || item.thumbUrl;
  });

  if (lightboxCaption && filteredGalleryList[activeIndex]) {
    lightboxCaption.textContent = `Shot #${filteredGalleryList[activeIndex].photoNum} (${activeIndex + 1} of ${total})`;
  }
}

function showPrevPhoto() {
  if (filteredGalleryList.length === 0) return;
  activeIndex = (activeIndex - 1 + filteredGalleryList.length) % filteredGalleryList.length;
  updateLightboxContent();
}

function showNextPhoto() {
  if (filteredGalleryList.length === 0) return;
  activeIndex = (activeIndex + 1) % filteredGalleryList.length;
  updateLightboxContent();
}

if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
if (lightboxPrev) lightboxPrev.addEventListener('click', (e) => { e.stopPropagation(); showPrevPhoto(); });
if (lightboxNext) lightboxNext.addEventListener('click', (e) => { e.stopPropagation(); showNextPhoto(); });

document.addEventListener('keydown', (e) => {
  if (!lightbox || !lightbox.classList.contains('active')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') showPrevPhoto();
  if (e.key === 'ArrowRight') showNextPhoto();
});

document.addEventListener('DOMContentLoaded', async () => {
  initLightboxSlots();
  await loadDriveMappings();
  if (MATCH_LIST.length > 0) {
    currentMatch = resolveInitialMatch();
    initializeMatchDropdown();
    loadMatchPhotos(currentMatch);
  } else if (gallery) {
    gallery.innerHTML = '<div class="empty-state">No Sporting Springfield match folders found in Google Drive.</div>';
  }
});