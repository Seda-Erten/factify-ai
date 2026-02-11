// app/api-client.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function fetchNews(limit = 10, offset = 0) {
    try {
        const response = await fetch(`${API_URL}/news?limit=${limit}&offset=${offset}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            // CORS için bazen cache ayarları gerekebilir
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error('Haberler çekilirken bir hata oluştu');
        }

        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return [];
    }
}

export async function verifyClaim(text: string) {
    try {
        const response = await fetch(`${API_URL}/verify`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            throw new Error('Doğrulama işlemi başarısız');
        }

        return await response.json();
    } catch (error) {
        console.error('Verification Error:', error);
        throw error;
    }
}
