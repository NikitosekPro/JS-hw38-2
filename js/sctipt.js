const API_KEY = '53156486-c3f35864cc11a9c9a26263dac';
const BASE_URL = 'https://pixabay.com/api/';
const perPage = 12;

let page = parseInt(localStorage.getItem('pixabayPage'), 10) || 1;
let totalPages = null;
let isLoading = false;

const gallery = document.getElementById('gallery');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const statusEl = document.getElementById('status');

function status(text) {
    statusEl.textContent = text;
}

function saveState() {
    localStorage.setItem('pixabayPage', page);
    localStorage.setItem('pixabayGalleryHtml', gallery.innerHTML);
}

async function fetchImages(pageNum) {
    const params = new URLSearchParams({
        key: API_KEY,
        editors_choice: 'true',
        image_type: 'photo',
        orientation: 'horizontal',
        per_page: perPage,
        page: pageNum
    });

    const resp = await fetch(`${BASE_URL}?${params.toString()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    return { hits: data.hits || [], totalHits: data.totalHits || 0 };
}

function renderImages(images) {
    const html = images.map(img => `
    <div class="card">
        <a href="${img.largeImageURL}" target="_blank" rel="noopener">
            <img src="${img.webformatURL}" alt="${img.tags}" loading="lazy" />
        </a>
        <div class="meta">
            <div class="tags">${img.tags}</div>
            <div><a href="https://pixabay.com/users/${encodeURIComponent(img.user)}-${img.user_id || ''}/" target="_blank">${img.user}</a></div>
        </div>
    </div>
    `).join('');
    gallery.insertAdjacentHTML('beforeend', html);
}

async function loadPage(pageNum, {replace = false} = {}) {
    if (isLoading) return;
    isLoading = true;
    loadMoreBtn.disabled = true;
    status(`Завантажую сторінку ${pageNum}...`);

    try {
        const { hits, totalHits } = await fetchImages(pageNum);
        if (replace) gallery.innerHTML = '';
            if (hits.length === 0) {
        status('Немає зображень або помилка API.');
        return;
    }

    renderImages(hits);
    totalPages = Math.ceil(totalHits / perPage);
    status(`Page ${pageNum} of ${totalPages} (total ${totalHits} images)`);

    page = pageNum;
    saveState();

    if (page >= totalPages) {
        loadMoreBtn.disabled = true;
        loadMoreBtn.textContent = 'No more images';
    } else {
        loadMoreBtn.disabled = false;
        loadMoreBtn.textContent = 'Load more';
    }
    } catch(err) {
        console.error(err);
        status('Error: ' + err.message);
        loadMoreBtn.disabled = false;
    } finally {
        isLoading = false;
    }
}

loadMoreBtn.addEventListener('click', () => loadPage(page + 1));


window.addEventListener('load', async () => {
    const savedHtml = localStorage.getItem('pixabayGalleryHtml');
        if (savedHtml) {
    gallery.innerHTML = savedHtml;
    status(`Reloaded page ${page}`);

    try {
            const meta = await fetchImages(1);
            totalPages = Math.ceil(meta.totalHits / perPage);
        if (page >= totalPages) {
            loadMoreBtn.disabled = true;
            loadMoreBtn.textContent = 'No more images';
        }
    } catch(e){ }
    } else {
        await loadPage(1, {replace: true});
    }
});
