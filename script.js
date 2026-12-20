const BASE_URL = 'https://strapi.kitek-pg.ru'
const API_URL = `${BASE_URL}/api/mods?populate=*`
const API_TOKEN = 'ВАШ_ТОКЕН' 


const cardsContainer = document.getElementById('cards')
const searchInput = document.getElementById('searchInput')
const sortSelect = document.getElementById('sortSelect')
const statusElem = document.getElementById('status')
const modal = document.getElementById('modal')
const modalClose = document.querySelector('.modal-close')

let mods = []
let currentFilter = 'all'
let currentSearch = ''
let currentSort = 'new'

const PLACEHOLDER = 'https://via.placeholder.com/400x250?text=No+image'

function escapeHtml(value) {
    return String(value ?? '').replace(
        /[&<>"']/g,
        (ch) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[ch],
    )
}

function formatNumber(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1).replace('.', ',') + 'K'
    }
    return String(num ?? 0)
}

function getCategoryName(cat) {
    const names = { cars: 'Транспорт', graphics: 'Графика', utility: 'Утилиты' }
    return names[cat] || 'Разное'
}

function getImageUrl(cover) {
    return cover?.url ? `${BASE_URL}${cover.url}` : PLACEHOLDER
}

function createCard(mod) {
    const { documentId, title, author, category, downloads, rating, cover, releaseDate } = mod

    const formattedDate = releaseDate
        ? new Date(releaseDate).toLocaleDateString('ru-RU')
        : 'Дата не указана'

    return `
        <div class="card" data-id="${escapeHtml(documentId)}">
            <img src="${getImageUrl(cover)}" alt="${escapeHtml(title)}" class="card-thumb">
            <div class="card-body">
                <h3 class="card-title">${escapeHtml(title)}</h3>
                <p class="card-meta">
                    <span>${escapeHtml(author ?? 'Неизвестный автор')}</span>
                    <span>⭐ ${rating ?? '—'}</span>
                </p>
                <p class="card-meta">
                    <span>📥 ${formatNumber(downloads)}</span>
                    <span>${getCategoryName(category)}</span>
                </p>
                <p class="card-meta"><span>${formattedDate}</span></p>
                <button class="btn btn-download" data-open="${escapeHtml(documentId)}">Подробнее</button>
            </div>
        </div>
    `
}

function getVisibleMods() {
    const list = mods.filter((mod) => {
        const matchesSearch =
            (mod.title ?? '').toLowerCase().includes(currentSearch) ||
            (mod.author ?? '').toLowerCase().includes(currentSearch)
        const matchesCategory = currentFilter === 'all' || mod.category === currentFilter
        return matchesSearch && matchesCategory
    })

    const time = (m) => new Date(m.releaseDate ?? m.createdAt).getTime()

    list.sort((a, b) => {
        if (currentSort === 'new') return time(b) - time(a)
        if (currentSort === 'old') return time(a) - time(b)
        if (currentSort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0)
        return 0
    })

    return list
}

function renderCards() {
    const visible = getVisibleMods()

    if (visible.length === 0) {
        cardsContainer.innerHTML = ''
        statusElem.textContent = 'Модов не найдено.'
        statusElem.style.display = 'block'
        return
    }

    cardsContainer.innerHTML = visible.map(createCard).join('')
    statusElem.style.display = 'none'
}

async function loadCards() {
    try {
        statusElem.textContent = 'Загрузка модов...'
        statusElem.style.display = 'block'

        const response = await fetch(API_URL, {
            headers: { Authorization: `Bearer ${API_TOKEN}` },
        })

        if (!response.ok) {
            throw new Error(`Ошибка запроса: ${response.status}`)
        }

        const result = await response.json()
        mods = result.data

        if (mods.length === 0) {
            statusElem.textContent = 'Записей пока нет'
            cardsContainer.innerHTML = ''
            return
        }

        renderCards()
    } catch (error) {
        console.error(error)
        cardsContainer.innerHTML = ''
        statusElem.textContent = `Не удалось загрузить данные: ${error.message}`
        statusElem.classList.add('status--error')
        statusElem.style.display = 'block'
    }
}

function openModal(documentId) {
    const mod = mods.find((m) => m.documentId === documentId)
    if (!mod) return

    document.getElementById('modalTitle').textContent = mod.title
    document.getElementById('modalAuthor').textContent = `Автор: ${mod.author ?? 'неизвестен'}`
    document.getElementById('modalDescription').textContent =
        mod.description ?? 'Описание отсутствует'
    document.getElementById('modalImage').src = getImageUrl(mod.cover)
    document.getElementById('modalDownloads').textContent =
        `Скачиваний: ${formatNumber(mod.downloads)}`
    document.getElementById('modalRating').textContent = `Рейтинг: ${mod.rating ?? '—'}`

    const downloadBtn = document.getElementById('downloadBtn')
    if (mod.file?.url) {
        downloadBtn.href = `${BASE_URL}${mod.file.url}`
        downloadBtn.style.display = ''
    } else {
        downloadBtn.removeAttribute('href')
        downloadBtn.style.display = 'none'
    }

    modal.style.display = 'flex'
    document.body.style.overflow = 'hidden'
}

function closeModal() {
    modal.style.display = 'none'
    document.body.style.overflow = ''
}

cardsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open]')
    if (btn) openModal(btn.dataset.open)
})

modalClose.addEventListener('click', closeModal)
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal()
})

searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value.toLowerCase()
    renderCards()
})

sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value
    renderCards()
})

document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelector('.tab-btn.active').classList.remove('active')
        btn.classList.add('active')
        currentFilter = btn.dataset.tab
        renderCards()
    })
})

loadCards()
