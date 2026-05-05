/**
 * API CLIENT MODÜLÜ (FRONTEND-BACKEND İLETİŞİMİ)
 * --------------------------------------------------
 * Bu dosya, Next.js uygulamamızın Python (FastAPI) backend servisimiz ile 
 * konuşmasını sağlayan bir "haberci" görevi görür.
 */

// Backend servisimizin adresi (Docker veya yerel çalıştırma için .env dosyasından gelir)
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Ana sayfadaki haber akışını çekmek için kullanılır.
 * @param limit Kaç tane haber getirilecek?
 * @param offset Nereden başlanacak? (Sayfalama için)
 */
export async function fetchNews(limit = 10, offset = 0) {
    try {
        const response = await fetch(`${API_URL}/news?limit=${limit}&offset=${offset}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store' // Verilerin her zaman taze olması için cache'i kapatıyoruz
        });

        if (!response.ok) throw new Error('Haberler çekilemedi.');
        return await response.json();
    } catch (error) {
        console.error('FetchNews Hatası:', error);
        return [];
    }
}

/**
 * Kullanıcının girdiği metni veya iddiayı doğrulamak için backend'e gönderir.
 * Neden POST?: Gönderilen metin uzun olabilir, bu yüzden body içinde göndermek daha güvenlidir.
 */
export async function verifyClaim(text: string, userId?: string) {
    try {
        const response = await fetch(`${API_URL}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, user_id: userId }),
        });

        if (!response.ok) throw new Error('Doğrulama yapılamadı.');

        // Backend'den gelen 7 katmanlı analiz sonucunu geri döner
        return await response.json();
    } catch (error) {
        console.error('VerifyClaim Hatası:', error);
        throw error;
    }
}
