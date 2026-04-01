/**
 * POPUP SCRIPT
 * ------------
 * Eklenti popup'ındaki butonları ve etkileşimleri yönetir.
 */

const FACTCHECK_URL = 'http://localhost:3000'

document.addEventListener('DOMContentLoaded', () => {
    const textInput = document.getElementById('textInput')
    const analyzeBtn = document.getElementById('analyzeBtn')
    const grabBtn = document.getElementById('grabBtn')
    const statusBox = document.getElementById('statusBox')

    // Sayfa açılır açılmaz seçili metni kontrol et
    chrome.runtime.sendMessage({ action: 'getSelectedText' }, (response) => {
        if (response?.text) {
            textInput.value = response.text
            statusBox.innerHTML = '✅ Seçili metin alındı! <strong>Analiz Et</strong> ile devam edin.'
        }
    })

    // "Analiz Et" butonuna tıkla
    analyzeBtn.addEventListener('click', () => {
        const text = textInput.value.trim()
        if (!text) {
            statusBox.innerHTML = '⚠️ Lütfen bir metin girin veya <strong>Sayfadaki İçeriği Al</strong> butonunu kullanın.'
            return
        }

        const encoded = encodeURIComponent(text)
        chrome.tabs.create({
            url: `${FACTCHECK_URL}/verify?text=${encoded}&auto=true`
        })
    })

    // "Sayfadaki İçeriği Al" butonuna tıkla
    grabBtn.addEventListener('click', () => {
        statusBox.innerHTML = '⏳ Sayfa içeriği alınıyor...'

        chrome.runtime.sendMessage({ action: 'getPageContent' }, (response) => {
            if (response?.text) {
                textInput.value = response.text
                statusBox.innerHTML = `✅ İçerik alındı: <strong>${response.title || 'Bilinmeyen sayfa'}</strong>`
            } else {
                statusBox.innerHTML = '❌ Sayfa içeriği alınamadı. Metni manuel yapıştırabilirsiniz.'
            }
        })
    })
})
