"""
MODELS MODÜLÜ (DATA MODELS)
--------------------------
Bu dosya, projenin "sözlük" veya "protokol" yapısıdır.
Neden Var?: Backend ve Frontend'in birbiriyle aynı dilde konuşmasını sağlar. Verilerin hangi tipte (yazı, sayı, liste vb.) geleceğini belirler.
Nereyle Bağlantılı?: Frontend'deki api-client.ts ve Backend'deki main.py/news_scraper.py ile doğrudan ilişkilidir.
"""
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

# Haber kaynaklarını (Hürriyet, TRT vb.) temsil eden yapı
class Source(BaseModel):
    id: Optional[int] = None
    name: str # Kaynağın adı
    url: Optional[str] = None # Ana web sayfası
    rss_url: Optional[str] = None # Haberlerin çekildiği RSS linki
    categories: Optional[List[str]] = None # Kaynağın kendi kategorileri
    scraper_type: Optional[str] = None # Kazıma yöntemi (RSS/HTML)

# Tek bir haberin veritabanındaki şemasını temsil eder
class News(BaseModel):
    id: Optional[int] = None
    source_id: int # Hangi kaynaktan geldiği
    title: str # Haber başlığı
    content: str # Haber içeriği
    published_at: datetime # Yayınlanma tarihi
    url: str # Haberin orjinal linki
    category: str # Yapay zekanın atadığı kategori
    image_url: Optional[str] = None # Varsa haberin görseli
    content_hash: str # Aynı haberi tekrar kaydetmemek için benzersiz kimlik
    content_embedding: Optional[List[float]] = None # Haberin 768 boyutlu sayısal vektörü

# Analiz sonuçlarının performans metriklerini tutar (Jüri için önemli teknik veriler)
class VerificationMetrics(BaseModel):
    processing_time_ms: int # Analizin ne kadar sürdüğü (milisaniye)

# Frontend'den Backend'e gönderilen doğrulama isteği
class VerificationRequest(BaseModel):
    text: str # Kullanıcının sorgu metni (iddia veya soru)
    user_id: Optional[str] = None

# Backend'den Frontend'e dönen zengin doğrulama yanıtı
class VerificationResponse(BaseModel):
    message: str
    verdict: str
    confidence_score: float
    xai_explanation: str
    similar_news: List[dict]
    intent: str
    category: str
    findings: List[str]

# Profil güncelleme isteği
class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None