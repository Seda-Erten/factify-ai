/**
 * CONTENT SCRIPT
 * --------------
 * Sosyal medya sayfalarına enjekte olan script.
 * Tweet/post'ların yanına küçük "Doğrula" butonu ekler.
 */

const FACTCHECK_URL = 'http://localhost:3000'

// Sayfaya FactCheck butonlarını ekle
function addFactCheckButtons() {
    // X/Twitter tweet'lerine buton ekle
    if (window.location.hostname === 'x.com' || window.location.hostname === 'twitter.com') {
        document.querySelectorAll('[data-testid="tweetText"]').forEach(tweet => {
            if (tweet.parentElement?.querySelector('.factcheck-btn')) return

            const btn = createFactCheckButton(tweet.textContent || '')
            tweet.parentElement?.appendChild(btn)
        })
    }

    // Reddit post'larına buton ekle
    if (window.location.hostname === 'www.reddit.com') {
        document.querySelectorAll('[slot="title"], .Post h3').forEach(title => {
            if (title.parentElement?.querySelector('.factcheck-btn')) return

            const btn = createFactCheckButton(title.textContent || '')
            title.parentElement?.appendChild(btn)
        })
    }
}

function createFactCheckButton(text) {
    const btn = document.createElement('button')
    btn.className = 'factcheck-btn'
    btn.innerHTML = '<span style="opacity: 0.7;">[🛡️]</span> ANALİZ_ET'
    btn.title = 'FactCheck-AI ile bu iddiayı doğrula'

    btn.addEventListener('click', (e) => {
        e.stopPropagation()
        e.preventDefault()
        const encoded = encodeURIComponent(text.trim())
        window.open(`${FACTCHECK_URL}/verify?text=${encoded}&auto=true`, '_blank')
    })

    return btn
}

// Sayfa yüklendiğinde ve DOM değiştiğinde butonları ekle
// (Sosyal medya sayfaları dinamik olduğu için MutationObserver kullanıyoruz)
const observer = new MutationObserver(() => {
    addFactCheckButtons()
})

// Sayfa hazır olunca başlat
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        addFactCheckButtons()
        observer.observe(document.body, { childList: true, subtree: true })
    })
} else {
    addFactCheckButtons()
    observer.observe(document.body, { childList: true, subtree: true })
}
