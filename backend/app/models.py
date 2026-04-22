"""
MODELS MODÜLÜ (DATA MODELS)
--------------------------
Bu dosya, projenin "sözlük" veya "protokol" yapısıdır.
Neden Var?: Backend ve Frontend'in birbiriyle aynı dilde konuşmasını sağlar. Verilerin hangi tipte (yazı, sayı, liste vb.) geleceğini belirler.
Nereyle Bağlantılı?: Frontend'deki api-client.ts ve Backend'deki main.py/news_scraper.py ile doğrudan ilişkilidir.
"""
from pydantic import BaseModel, HttpUrl
from typing import List, Optional, Dict, Any
from datetime import datetime

# Haber kaynaklarını (Hürriyet, TRT vb.) temsil eden yapı
class Source(BaseModel):
    id: Optional[int] = None
    name: str # Kaynağın adı
    url: Optional[HttpUrl] = None # Ana web sayfası
    rss_url: Optional[HttpUrl] = None # Haberlerin çekildiği RSS linki
    categories: Optional[List[str]] = None # Kaynağın kendi kategorileri
    scraper_type: Optional[str] = None # Kazıma yöntemi (RSS/HTML)

# Tek bir haberin veritabanındaki şemasını temsil eder
class News(BaseModel):
    id: Optional[int] = None
    source_id: int # Hangi kaynaktan geldiği
    title: str # Haber başlığı
    content: str # Haber içeriği
    published_at: datetime # Yayınlanma tarihi
    url: HttpUrl # Haberin orjinal linki
    category: str # Bizim yapay zekamızın atadığı kategori
    image_url: Optional[HttpUrl] = None # Varsa haberin görseli
    content_hash: str # Aynı haberi tekrar kaydetmemek için benzersiz kimlik
    content_embedding: Optional[List[float]] = None # Haberin 768 boyutlu sayısal vektörü

# Analiz sonuçlarının performans metriklerini tutar (Jüri için önemli teknik veriler)
class VerificationMetrics(BaseModel):
    precision: float # Hassasiyet
    recall: float # Duyarlılık
    f1_score: float # Karma başarı skoru
    accuracy: float # Doğruluk
    processing_time_ms: int # Analizin ne kadar sürdüğü (milisaniye)

# Frontend'den Backend'e gönderilen doğrulama isteği
class VerificationRequest(BaseModel):
    text: str # Kullanıcının sorgu metni (iddia veya soru)

# Backend'den Frontend'e dönen zengin doğrulama yanıtı
class VerificationResponse(BaseModel):
    message: str # İşlem durumu mesajı
    query_embedding: List[float] # Kullanıcı sorusunun vektör hali
    similar_news: List[Dict[str, Any]] # Bulunan benzer haberlerin listesi
    source_diversity_score: float # Kaynak çeşitliliği puanı
    temporal_penalty_score: float # Tarihsel tutarlılık puanı
    llm_claim_analysis_score: float # Yapay zeka analiz puanı
    llm_truth_score: float # Yeni: Doğrudan LLM'den gelen doğruluk puanı (0-1)
    confidence_score: float # Genel GÜVEN SKORU (%0-100)
    verdict: str = "BELİRSİZ" # Yeni: Evet, Hayır, Tartışmalı, Belirsiz, Cevaplandı, Sohbet
    xai_explanation: str # Yapay zekanın doğal dildeki XAI açıklaması
    intent: str = "claim" # Kullanıcının niyeti (soru mu, iddia mı?)
    metrics: Optional[VerificationMetrics] = None # Başarı metrikleri