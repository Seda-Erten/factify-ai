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
            statusBox.innerHTML = '> SEÇİLİ_VERİ_ALINDI // <strong>Sorguyu Başlat</strong> ile devam edin.'
        }
    })

    // "Analiz Et" butonuna tıkla
    analyzeBtn.addEventListener('click', () => {
        const text = textInput.value.trim()
        if (!text) {
            statusBox.innerHTML = '> HATA: METİN_BULUNAMADI // Lütfen bir iddia girin.'
            return
        }

        const encoded = encodeURIComponent(text)
        chrome.tabs.create({
            url: `${FACTCHECK_URL}/verify?text=${encoded}&auto=true`
        })
    })

    // "Sayfadaki İçeriği Al" butonuna tıkla
    grabBtn.addEventListener('click', () => {
        statusBox.innerHTML = '> İŞLEM: VERİ_AYIKLANIYOR...'

        chrome.runtime.sendMessage({ action: 'getPageContent' }, (response) => {
            if (response?.text) {
                textInput.value = response.text
                statusBox.innerHTML = `> BAŞARILI: VERİ_PAKETİ_YAKALANDI // <strong>${response.title || 'Bilinmeyen sayfa'}</strong>`
            } else {
                statusBox.innerHTML = '> HATA: SAYFA_ERİŞİMİ_REDDEDİLDİ // Manuel giriş yapın.'
            }
        })
    })
})
