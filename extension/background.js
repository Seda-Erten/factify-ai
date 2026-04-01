/**
 * BACKGROUND SERVICE WORKER
 * -------------------------
 * Sağ tık menüsüne "FactCheck-AI ile Doğrula" seçeneğini ekler.
 * Kullanıcı bir metni seçip sağ tıklayınca, seçili metni alıp
 * FactCheck-AI /verify sayfasına yönlendirir.
 */

const FACTCHECK_URL = 'http://localhost:3000'

// Extension yüklendiğinde sağ tık menüsünü oluştur
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'factcheck-verify',
        title: '🛡️ FactCheck-AI ile Doğrula',
        contexts: ['selection']  // Sadece metin seçildiğinde görünsün
    })

    chrome.contextMenus.create({
        id: 'factcheck-page',
        title: '🛡️ Bu Sayfayı FactCheck-AI ile Analiz Et',
        contexts: ['page']  // Sayfa üzerinde sağ tıklandığında
    })
})

// Sağ tık menüsüne tıklandığında
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'factcheck-verify' && info.selectionText) {
        // Seçili metni al ve /verify sayfasına gönder
        const text = encodeURIComponent(info.selectionText.trim())
        chrome.tabs.create({
            url: `${FACTCHECK_URL}/verify?text=${text}&auto=true`
        })
    }

    if (info.menuItemId === 'factcheck-page' && tab?.id) {
        // Sayfanın başlığını al ve gönder
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => document.title
        }).then(results => {
            if (results[0]?.result) {
                const text = encodeURIComponent(results[0].result)
                chrome.tabs.create({
                    url: `${FACTCHECK_URL}/verify?text=${text}`
                })
            }
        })
    }
})

// Popup'tan gelen mesajları dinle
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getSelectedText') {
        // Aktif sekmedeki seçili metni al
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id) {
                chrome.scripting.executeScript({
                    target: { tabId: tabs[0].id },
                    func: () => window.getSelection()?.toString() || ''
                }).then(results => {
                    sendResponse({ text: results[0]?.result || '' })
                })
            }
        })
        return true // async response
    }

    if (message.action === 'getPageContent') {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]?.id) {
                chrome.scripting.executeScript({
                    target: { tabId: tabs[0].id },
                    func: () => {
                        // Tweet, Reddit post vs. içeriğini bulmaya çalış
                        // X/Twitter
                        const tweet = document.querySelector('[data-testid="tweetText"]')
                        if (tweet) return tweet.textContent

                        // Reddit
                        const redditPost = document.querySelector('[data-test-id="post-content"]')
                            || document.querySelector('.Post h3')
                            || document.querySelector('[slot="title"]')
                        if (redditPost) return redditPost.textContent

                        // Genel: sayfa başlığı
                        return document.title
                    }
                }).then(results => {
                    sendResponse({
                        text: results[0]?.result || '',
                        url: tabs[0]?.url || '',
                        title: tabs[0]?.title || ''
                    })
                })
            }
        })
        return true
    }
})
