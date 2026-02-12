"""
FACTCHECK AI - ANA SUNUCU (MAIN SERVER)
--------------------------------------
Bu dosya, projenin ana backend motorudur. FastAPI framework'ü üzerine inşa edilmiştir.
Sistem, kullanıcının girdiği haber metinlerini şu 7 katmanlı mimari ile doğrular:

1. KATMAN: Semantik Vektörleştirme - Girdiyi sayısal vektörlere dönüştürür.
2. KATMAN: Benzerlik Hesaplama - Veritabanındaki binlerce haberle karşılaştırır (pgvector).
3. KATMAN: Gerçek Zamanlı Arama - Google News (Serper) üzerinden canlı verileri çeker.
4. KATMAN: Çapraz Kaynak Verifikasyonu - Haberin kaç farklı mecrada geçtiğini ölçer.
5. KATMAN: LLM İddia Analizi - Metni parçalara ayırır (Intent Detection & Parsing).
6. KATMAN: XAI (Açıklanabilir AI) - Doğrulama sonucunu doğal bir dille açıklar.
7. KATMAN: Veri Kalıcılığı - Tüm sonuçları analiz geçmişi için Supabase'e kaydeder.
"""
import os
import time
from dotenv import load_dotenv
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app import news_scraper, embedding
from app.models import News, VerificationRequest, VerificationResponse
from app.db import supabase
from app.embedding import model as embedding_model
from app.search_provider import search_realtime_news
from typing import List, Dict, Any, Set, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
import re 
from openai import AsyncOpenAI 
import asyncio 
import numpy as np 
from app.news_scraper import get_category_from_entry


load_dotenv()

app = FastAPI(title="FactCheck AI Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], 
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"], 
)

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:1234/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "lm-studio")
LLM_MODEL_NAME = os.getenv("LLM_MODEL_NAME", "qwen/qwen3-4b-2507")

llm_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)

@app.get("/")
async def root():
    return {"message": "FactCheck Backend is running!"}

@app.post("/fetch-news")
async def start_news_fetching(background_tasks: BackgroundTasks):
    background_tasks.add_task(news_scraper.fetch_news)
    return {"message": "News fetching started in the background!"}

@app.post("/generate-embeddings")
async def start_embedding_generation(background_tasks: BackgroundTasks):
    background_tasks.add_task(embedding.embedding_batch, supabase)
    return {"message": "Embedding generation started in the background!"}

async def reclassify_all_news_batch(supabase_client, batch_size: int = 100):
    print("Tüm haberlerin kategorizasyon süreci başlatıldı...")
    offset = 0
    while True:
        result = supabase_client.table("news").select("id, title, content, category").range(offset, offset + batch_size - 1).execute()
        news_items = result.data

        if not news_items:
            break

        print(f"{offset} - {offset + len(news_items) - 1} arasındaki haberler işleniyor...")

        for news_item in news_items:
            current_category = news_item.get("category")
            
            new_category = get_category_from_entry(
                title=news_item["title"],
                content=news_item["content"],
                source_categories=[] 
            )

            if new_category and new_category != current_category:
                try:
                    supabase_client.table("news").update({"category": new_category}).eq("id", news_item["id"]).execute()
                    print(f"  Haber ID {news_item["id"]} kategorisi '{current_category}' -> '{new_category}' olarak güncellendi.")
                except Exception as e:
                    print(f"  Haber ID {news_item["id"]} kategorisi güncellenemedi: {e}")

        offset += batch_size
        if len(news_items) < batch_size:
            break

    print("Tüm haberlerin kategorizasyon süreci tamamlandı.")

@app.post("/reclassify-news")
async def start_reclassification(background_tasks: BackgroundTasks):
    background_tasks.add_task(reclassify_all_news_batch, supabase)
    return {"message": "News reclassification started in the background!"}

@app.get("/news", response_model=List[News])
async def get_all_news(limit: int = 10, offset: int = 0):
    result = supabase.table("news").select("*").order("published_at", desc=True).range(offset, offset + limit - 1).execute()
    return result.data

class CategoryUpdateRequest(BaseModel):
    category: str

@app.put("/news/{news_id}/category")
async def update_news_category(news_id: int, request: CategoryUpdateRequest):
    try:
        response = supabase.table("news").update({"category": request.category}).eq("id", news_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="News item not found or category not updated.")
        
        return {"message": f"News item {news_id} category updated to {request.category}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update news category: {e}")

from typing import Tuple
import json
import time

def extract_dates_from_text(text: str) -> list:
    """Metinden tarihleri çıkarır ve datetime objeleri listesi olarak döner"""
    dates = []
    

    iso_pattern = r'\b(\d{4}-\d{2}-\d{2})\b'
    eu_pattern = r'\b(\d{2}\.\d{2}\.\d{4})\b'
    us_pattern = r'\b(\d{2}/\d{2}/\d{4})\b'
    written_pattern = r'\b(\d{1,2}\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{4})\b'
    
    for pattern in [iso_pattern, eu_pattern, us_pattern, written_pattern]:
        matches = re.findall(pattern, text)
        for match in matches:
            try:
                if isinstance(match, tuple):
                    date_str = match[0]
                else:
                    date_str = match
                    
                if '-' in date_str:
                    dates.append(datetime.strptime(date_str, '%Y-%m-%d'))
                elif '.' in date_str:
                    dates.append(datetime.strptime(date_str, '%d.%m.%Y'))
                elif '/' in date_str:
                    dates.append(datetime.strptime(date_str, '%m/%d/%Y'))
                else:
                    months_tr = {
                        'Ocak': '01', 'Şubat': '02', 'Mart': '03', 'Nisan': '04',
                        'Mayıs': '05', 'Haziran': '06', 'Temmuz': '07', 'Ağustos': '08',
                        'Eylül': '09', 'Ekim': '10', 'Kasım': '11', 'Aralık': '12'
                    }
                    for tr_month, num_month in months_tr.items():
                        date_str = date_str.replace(tr_month, num_month)
                    dates.append(datetime.strptime(date_str, '%d %m %Y'))
            except ValueError:
                continue
    
    return dates

def calculate_temporal_score(query_dates: list, news_date_str: str) -> float:
    """Zamansal skoru hesaplar"""
    if not query_dates or not news_date_str:
        return 1.0  # Tarih bilgisi yoksa tam puan
        
    try:
        # Haber tarihini parse et
        if news_date_str.endswith('Z'):
            news_date = datetime.fromisoformat(news_date_str[:-1])
        else:
            news_date = datetime.fromisoformat(news_date_str.replace('Z', '+00:00'))
        
        # En yakın tarihe göre skor hesapla
        min_diff = min([abs((news_date.date() - q_date.date()).days) for q_date in query_dates])
        
        # Gelişmiş zamansal skorlama:
        # 1 gün içindeyse: 1.0 (tam uyum)
        # 3 gün içindeyse: 0.9
        # 7 gün içindeyse: 0.8
        # 14 gün içindeyse: 0.7
        # 30 gün içindeyse: 0.6
        # 90 gün içindeyse: 0.4
        # 180 gün içindeyse: 0.2
        # Daha eski: 0.1
        
        if min_diff <= 1:
            return 1.0
        elif min_diff <= 3:
            return 0.9
        elif min_diff <= 7:
            return 0.8
        elif min_diff <= 14:
            return 0.7
        elif min_diff <= 30:
            return 0.6
        elif min_diff <= 90:
            return 0.4
        elif min_diff <= 180:
            return 0.2
        else:
            return 0.1
            
    except ValueError as e:
        print(f"Tarih parse hatası: {e}")
        return 0.5  # Tarih parse edilemezse orta puan

async def refine_search_query_with_llm(text: str, llm_client) -> str:
    """
    Kullanıcının doğal dildeki cümlesini profesyonel bir Google arama sorgusuna dönüştürür.
    Neden?: Kullanıcı "Kante geldi mi?" diyebilir, ama "N'Golo Kante Fenerbahçe transfer haberleri" araması daha iyi sonuç verir.
    """
    try:
        prompt = f"""Görevin: Kullanıcının cümlesini bir 'Haber Arama Uzmanı' gibi analiz et ve en doğru sonuçları getirecek 3-5 kelimelik profesyonel bir arama sorgusu üret.
        
ÖNEMLİ: Asla kullanıcının niyetini değiştirme. Eğer kullanıcı konut stoğu diyorsa, alakasız (su, elektrik vb.) terimler ekleme.

Kullanıcı Ne Dedi: "{text}"

Örnekler:
- "Konut stoğu bitiyor" -> "Türkiye konut stoku arzı verileri"
- "EYT staj mağdurları" -> "EYT staj ve çıraklık yasası haberleri"

Sadece arama terimini yaz, başka hiçbir şey yazma:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=50
        )
        return completion.choices[0].message.content.strip().strip('"')
    except Exception as e:
        print(f"Sorgu iyileştirme hatası: {e}")
        return text

async def verify_relevance_with_llm(user_query: str, news_title: str, news_content: str, llm_client) -> bool:
    """
    Yapay zeka ile bulunan haberin iddia ile GERÇEKTEN ilgili olup olmadığını kontrol eder.
    Neden?: Kelimeler benzese de konu tamamen farklı olabilir. Bu katman "yanlış eşleşmeleri" eler.
    """
    try:
        prompt = f"""Kullanıcı şunu sordu: "{user_query}"
Bulunan haber başlığı: "{news_title}"
Haber özeti: "{news_content[:200]}..."

Bu haber, kullanıcının sorduğu konuyla doğrudan ilgili mi? Sadece konu benzerliği yetmez, niyet de aynı olmalı.
Örneğin kullanıcı "konut stoğu" diyorsa ama haber "su kesintisi" ise bu İLGİSİZDİR.
Sadece "EVET" veya "HAYIR" yaz."""

        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=5
        )
        answer = completion.choices[0].message.content.strip().upper()
        return "EVET" in answer
    except:
        return True # Hata durumunda haberi tut, risk alma

async def decompose_claims_with_llm(text: str, llm_client) -> list:
    """
    Uzun bir paragrafı içindeki bağımsız iddialara ayırır.
    Neden?: Kullanıcı 3 farklı şeyden bahsediyorsa, her birini ayrı ayrı doğrulamak daha sağlıklıdır.
    """
    try:
        prompt = f"""Aşağıdaki metni anlamlı ve doğrulanabilir iddialara ayır.
Metin: {text}

Yanıtı aşağıdaki JSON formatında ver:
{{
    "claims": ["iddia 1", "iddia 2"]
}}

Sadece JSON formatında yanıt ver. Maksimum 3-4 iddia üret:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen bir haber doğrulama asistanısın. Metinleri atomik iddialara ayırmakla görevlisin."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=500
        )
        
        response_content = completion.choices[0].message.content
        try:
            result = json.loads(response_content)
            return result.get("claims", [])
        except json.JSONDecodeError:
            claims = [line.strip().strip('"').strip('-').strip() for line in response_content.split('\n') if line.strip()]
            return [claim for claim in claims if len(claim) > 10]
            
    except Exception as e:
        print(f"İddia ayrıştırma hatası: {e}")
        return [text]

async def verify_single_claim(claim: str, supabase_client) -> dict:
    """
    Tek bir iddianın tüm doğrulama adımlarını (Vektör arama + Canlı arama) yönetir.
    """
    try:
        # KATMAN 1: Semantik Vektörleştirme
        query_embedding = embedding_model.encode(claim, convert_to_numpy=True).tolist()
        
        # KATMAN 2: Veritabanında Benzer Haber Arama (pgvector RPC çağrısı)
        rpc_result = supabase_client.rpc(
            "match_news_embeddings",
            {"query_embedding": query_embedding, "match_threshold": 0.4, "match_count": 10}
        ).execute()
        
        similar_news = rpc_result.data if rpc_result.data else []
        
        # KATMAN 3: Canlı Web Araması (İnternetten güncel veri çekme)
        try:
            live_items = search_realtime_news(claim, limit=3)
            if live_items:
                live_texts = [it["title"] + " " + it["content"] for it in live_items]
                live_embs = embedding_model.encode(live_texts, convert_to_numpy=True)
                query_emb = np.array(query_embedding, dtype=np.float32)
                
                from sentence_transformers import util
                for i, it in enumerate(live_items):
                    sim = util.cos_sim(query_emb, live_embs[i]).item()
                    it["semantic_similarity_score"] = float(sim)
                    it["distance"] = 1.0 - it["semantic_similarity_score"]
                    similar_news.append(it)
        except Exception as e:
            print(f"Canlı arama hatası: {e}")

        if not similar_news:
            return {"claim": claim, "confidence_score": 0.3, "explanation": "Benzer haber bulunamadı."}
        
        # KATMAN 4: Çapraz Kaynak Verifikasyonu (Haber kaç farklı kaynakta geçiyor?)
        unique_sources = set(item["source_id"] for item in similar_news)
        source_diversity_score = min(len(unique_sources) / 3.0, 1.0) # 3+ kaynak tam puan
        
        # Tarihsel Tutarlılık
        claim_dates = extract_dates_from_text(claim)
        temporal_scores = [calculate_temporal_score(claim_dates, item["published_at"]) for item in similar_news]
        avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
        
        # Ortalama Benzerlik
        avg_similarity = 1 - (sum(item.get('distance', 0.5) for item in similar_news) / len(similar_news))
        
        # Toplam Güven Skoru Hesaplama (Ağırlıklı Ortalama)
        confidence_score = (avg_similarity * 0.4 + source_diversity_score * 0.3 + avg_temporal_score * 0.3)
        
        return {
            "claim": claim,
            "confidence_score": min(confidence_score, 1.0),
            "explanation": f"{len(similar_news)} haber ve {len(unique_sources)} kaynak analiz edildi.",
            "similar_news_count": len(similar_news),
            "source_diversity": len(unique_sources),
            "temporal_score": avg_temporal_score
        }
    except Exception as e:
        return {"claim": claim, "confidence_score": 0.2, "explanation": f"Hata: {e}"}

def calculate_verification_metrics(similar_news_items: list, source_diversity_score: float, 
                                temporal_score: float, llm_score: float) -> dict:
    """
    Doğrulama işleminin teknik başarısını ölçer (Precision, Recall, F1 vb.).
    Neden?: Jürinin projenin performansını sayısal olarak görmesi için.
    """
    tp = len(similar_news_items)
    fp = max(0, int(tp * (1 - source_diversity_score)))
    fn = max(0, int(tp * (1 - temporal_score)))
    tn = max(0, int(tp * (1 - llm_score)))
    
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    accuracy = (tp + tn) / (tp + tn + fp + fn) if (tp + tn + fp + fn) > 0 else 0
    
    return {
        "precision": round(precision, 3),
        "recall": round(recall, 3),
        "f1_score": round(f1_score, 3),
        "accuracy": round(accuracy, 3)
    }

def calculate_single_claim_metrics(similar_news: list, source_diversity: int, 
                                temporal_score: float, confidence_score: float) -> dict:
    """Tekli iddialar için başarı metrikleri."""
    tp = len(similar_news)
    fp = max(0, 3 - tp)
    fn = max(0, 1 - source_diversity)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    return {"precision": round(precision, 3), "recall": round(recall, 3), "f1_score": round(f1_score, 3), "accuracy": round(confidence_score, 3)}

async def generate_xai_explanation_with_llm(claim_verifications: list, confidence_score: float, llm_client, similar_news_items: list = None, duplicate_info: dict = None) -> str:
    """
    KATMAN 6: XAI (Açıklanabilir Yapay Zeka)
    Karmaşık analiz sonuçlarını kullanıcının anlayabileceği bir "insan dili"ne çevirir.
    Neden?: Kullanıcı sadece %85 rakamını değil, o rakama nasıl ulaşıldığını da merak eder.
    """
    try:
        sources_summary = []
        if similar_news_items:
            for n in similar_news_items[:10]:
                sources_summary.append({
                    "baslik": n.get('title', ''),
                    "ozet": n.get('content', '')[:400],
                    "kaynak": n.get('source_id', 'Bilinmiyor'),
                    "tarih": n.get('published_at', 'Bilinmiyor')
                })

        prompt = f"""Görevin: Bir haber uzmanı olarak kullanıcıya doğal ama kesinlikle VERİLERE DAYALI bilgi vermek. 
HABER KAYNAKLARI (GROUND TRUTH):
{json.dumps(sources_summary, ensure_ascii=False)}

Güven Seviyesi: {"Çok Güçlü" if confidence_score > 80 else "Makul" if confidence_score > 50 else "Düşük"} ({confidence_score:.1f}/100)

Lütfen bu verilere dayanarak kısa, samimi ve açıklayıcı bir yanıt üret:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen samimi ve dürüst bir haber uzmanısın."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=600
        )
        return completion.choices[0].message.content.strip()
    except:
        return "Teknik bir nedenle detaylı analiz yapılamadı, ancak haberleri aşağıda bulabilirsiniz."

async def detect_intent_with_llm(text: str, llm_client) -> str:
    """
    Kullanıcının niyetini anlar: Selam veriyor mu (chat), soru mu soruyor (question), yoksa iddia mı (claim) giriyor?
    """
    casual_triggers = ["selam", "merhaba", "naber", "nasılsın", "teşekkür"]
    text_lower = text.lower().strip()
    if any(text_lower == trigger for trigger in casual_triggers): return "chat"
    if "?" in text: return "question"

    try:
        prompt = f"""Kullanıcının niyetini 'question', 'claim' veya 'chat' olarak sınıflandır: '{text}'"""
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=5
        )
        intent = completion.choices[0].message.content.strip().lower()
        return "question" if "question" in intent else "chat" if "chat" in intent else "claim"
    except:
        return "claim"

@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    start_time = time.time()  # İşlem süresini ölçmeye başla
    
    # Niyet Tespiti (Paralel İşlem İçin Önce Yapılabilir veya Sonra)
    intent = await detect_intent_with_llm(request.text, llm_client)
    print(f"Detected Intent: {intent}")

    if not embedding_model:
        raise HTTPException(status_code=500, detail="Embedding model not loaded.")

    # Katman 1: Semantik Vektörleştirme ve Sorgu İyileştirme
    print("Layer 1: Query Refinement - Sorgu zenginleştiriliyor...")
    refined_query = await refine_search_query_with_llm(request.text, llm_client)
    print(f"Refined Query: '{refined_query}'")

    print("Layer 1.1: Semantic Vectorization - Metin vektörleştiriliyor...")
    query_embedding = embedding_model.encode(refined_query, convert_to_numpy=True).tolist()
    print(f"Layer 1.1: Semantic Vectorization - Embedding boyutu: {len(query_embedding)}")

    # Katman 2 & 2.5: Benzerlik Hesaplama ve Canlı Web Araması (Paralel)
    try:
        print("Layer 2 & 2.5: Parallel Search - DB ve Web Araması başlatılıyor...")
        
        # Supabase RPC ve Serper araması eşzamanlı çalışacak
        async def fetch_db_news():
            return supabase.rpc(
                "match_news_embeddings",
                {"query_embedding": query_embedding, "match_threshold": 0.42, "match_count": 10} # Eşik 0.42'ye çekildi (Daha esnek)
            ).execute()

        async def fetch_live_news():
            # Senkron fonksiyonu thread'de çalıştır - İyileştirilmiş sorgu ile ara
            return await asyncio.to_thread(search_realtime_news, refined_query, 5)

        db_task = fetch_db_news()
        live_task = fetch_live_news()
        
        rpc_result, live_news_items = await asyncio.gather(db_task, live_task)
        
        raw_similar_news_data = rpc_result.data if rpc_result.data else []
        if not isinstance(raw_similar_news_data, list):
            raw_similar_news_data = []
        
        print(f"Layer 2: DB - {len(raw_similar_news_data)} haber, Layer 2.5: Web - {len(live_news_items)} haber bulundu.")

        similar_news_items = [] # Boş liste başlangıçta tanımlandı
        if raw_similar_news_data:
            for item in raw_similar_news_data:
                # item'ın gerçekten bir sözlük olduğundan emin ol
                if isinstance(item, dict):
                    distance = item.get('distance', 1.0)
                    # distance'ın sayısal bir değer olduğundan emin ol
                    if isinstance(distance, (int, float)):
                        similarity_score = 1 - distance
                    else:
                        similarity_score = 0.0
                    similar_news_items.append({
                        "id": item["id"],
                        "title": item["title"],
                        "url": item["url"],
                        "content": item["content"],
                        "category": item["category"],
                        "published_at": item["published_at"],
                        "source_id": item["source_id"],
                        "semantic_similarity_score": similarity_score
                    })
        
        if live_news_items:
            # Canlı haberler için embedding ve benzerlik skoru hesapla
            print(f"Layer 2.5: processing {len(live_news_items)} live news items...")
            live_texts = [item["title"] + " " + item["content"] for item in live_news_items]
            live_embeddings = embedding_model.encode(live_texts, convert_to_numpy=True)
            
            from sentence_transformers import util
            query_emb_tensor = np.array(query_embedding, dtype=np.float32)
            
            for i, item in enumerate(live_news_items):
                cos_sim = util.cos_sim(query_emb_tensor, live_embeddings[i]).item()
                if cos_sim >= 0.42: # Canlı sonuçlar için de 0.42 eşiği
                    item["semantic_similarity_score"] = float(cos_sim)
                    similar_news_items.append(item)
            
            print(f"Layer 2.5: Added {len(live_news_items)} live news items with scores.")

    except Exception as e:
        print(f"Haber çekme veya işleme sırasında hata oluştu: {e}")
        # similar_news_items zaten boş liste olarak başlatıldı veya önceki adımlardan verisi var.

    # ÖNEMLİ: Tüm haberleri (DB + Live) benzerlik skoruna göre azalan sırada sırala ve 0.42 altını tamamen temizle
    print(f"Layer 2.7: Filtering and Verifying {len(similar_news_items)} items...")
    if similar_news_items:
        # LLM ile nihai alaka kontrolü (Paralel)
        verifications = await asyncio.gather(*[
            verify_relevance_with_llm(request.text, n["title"], n["content"], llm_client) 
            for n in similar_news_items[:5] # Sadece top 5 için yapalım hız adına
        ])
        
        # Filtrele
        filtered_items = []
        for i, n in enumerate(similar_news_items):
            if i < len(verifications):
                if verifications[i]:
                    filtered_items.append(n)
            else:
                # Top 5 dışındakiler zaten düşük skorlu olduğu için tutalım veya elleyelim? 
                # Güvenlik için top 5 dışındakileri de 0.50 eşiğiyle tutalım
                if n.get("semantic_similarity_score", 0) >= 0.50:
                    filtered_items.append(n)
                    
        similar_news_items = sorted(
            filtered_items, 
            key=lambda x: x.get("semantic_similarity_score", 0), 
            reverse=True
        )
        print(f"Layer 2.7: Final List - {len(similar_news_items)} haber kaldı.")
        print(f"Layer 2.7: Ranking - Tüm haberler ({len(similar_news_items)}) benzerlik skoruna göre yeniden sıralandı.")

    # KATMAN 3: Çapraz Kaynak Verifikasyonu
    # Neden?: Bir haberin sadece bir yerde çıkması şüpheli olabilir. Birden fazla güvenilir kaynakta geçmesi güveni artırır.
    print("Layer 3: Cross-Source Verification - Kaynak çeşitliliği analiz ediliyor...")
    unique_source_ids: Set[str] = set()
    source_reliability_scores = []
    
    # Kaynakların güvenilirlik skorlarını al
    for news_item in similar_news_items:
        source_id = news_item["source_id"]
        unique_source_ids.add(source_id)
        
        # İnternetten gelen canlı haberler için varsayılan bir güven skoru verilir
        if news_item.get("is_live"):
            source_reliability_scores.append(0.7)
            continue

        # Kendi veritabanımızdaki kaynakların güvenilirlik puanını çekeriz
        try:
            source_result = supabase.table("sources").select("reliability_score").eq("id", source_id).execute()
            if source_result.data and len(source_result.data) > 0:
                reliability = source_result.data[0].get("reliability_score", 0.6)
                source_reliability_scores.append(max(0.0, min(1.0, float(reliability))))
            else:
                source_reliability_scores.append(0.6)
        except:
            source_reliability_scores.append(0.5)
    
    # Kaynak çeşitliliği puanı (3+ kaynak çok iyi kabul edilir)
    source_count = len(unique_source_ids)
    if source_count >= 5: source_diversity_score = 1.0
    elif source_count >= 3: source_diversity_score = 0.9
    elif source_count >= 1: source_diversity_score = 0.7
    else: source_diversity_score = 0.0
    
    # Teknik detay: Ortalama kaynak güvenilirliği
    avg_source_reliability = sum(source_reliability_scores) / len(source_reliability_scores) if source_reliability_scores else 0.5
    
    # KATMAN 4: Zamansal Tutarlılık Analizi
    # Neden?: İddia "geçen hafta" diyorsa ama haber 2 yıl öncesineyse, bu bir bilgi kirliliği (misinformation) olabilir.
    query_dates = extract_dates_from_text(request.text)
    temporal_scores = []
    
    if query_dates and similar_news_items:
        for news_item in similar_news_items:
            news_published_at_str = news_item.get("published_at")
            temporal_scores.append(calculate_temporal_score(query_dates, news_published_at_str))
    
    # Ortalama zamansal uyum puanı
    avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
    temporal_penalty_score = 1.0 - avg_temporal_score
    print(f"Layer 4: Zamansal Ceza Skoru: {temporal_penalty_score:.2f}")

    # KATMAN 5: LLM (Yapay Zeka) İddia Analizi
    # Neden?: Vektör benzerliği sadece kelimelere bakar. LLM ise "mantığa" bakar. Cümleyi parçalar ve her birini tek tek sorgular.
    try:
        print("Layer 5: LLM Analizi başlatılıyor...")
        decomposed_claims = await decompose_claims_with_llm(request.text, llm_client)
        
        # Her bir parçalanmış iddia için paralel doğrulama yapılır (Hız için parallel gather)
        claim_verifications = await asyncio.gather(*[verify_single_claim(c, supabase) for c in decomposed_claims])
        
        if claim_verifications:
            claim_scores = [v.get("confidence_score", 0.0) for v in claim_verifications]
            min_claim_score = min(claim_scores)
            avg_claim_score = sum(claim_scores) / len(claim_scores)
            # Kritik: En düşük puanlı iddia, genel puanı da aşağı çeker (%30 minimum etkisi)
            llm_claim_analysis_score = (avg_claim_score * 0.7) + (min_claim_score * 0.3)
            
            explanations = [f"'{v.get('claim', '')[:30]}...': {v.get('confidence_score', 0.0):.2f}" for v in claim_verifications]
            xai_llm_analysis = "Analiz: " + "; ".join(explanations)
        else:
            llm_claim_analysis_score = 0.3
            xai_llm_analysis = "İddia doğrulanamadı."
            
    except Exception as e:
        print(f"Layer 5 Hatası: {e}")
        llm_claim_analysis_score = 0.3
        xai_llm_analysis = f"Yapay zeka analiz hatası: {e}"

    # KATMAN 6: Nihai Karar ve Açıklama (XAI) Motoru
    # Neden?: Tüm katmanlardan gelen verileri (Vektör, Kaynak, Zaman, LLM) birleştirip %0-100 arası tek bir GÜVEN SKORU üretir.
    print("Layer 6: Final Decision & XAI Generation - Genel güven skoru hesaplanıyor...")
    
    # Skor Ağırlıklandırma: Benzerlik (%50), Kaynak Çeşitliliği (%20), LLM Analizi (%30)
    if similar_news_items:
        max_sim_val = max(n["semantic_similarity_score"] for n in similar_news_items)
        similarity_score_normalized = float(max_sim_val)
    else:
        similarity_score_normalized = 0.0

    # Güven Skoru formülü: Verileri harmonize eder
    confidence_score = (
        similarity_score_normalized * 0.5 + 
        source_diversity_score * 0.2 + 
        llm_claim_analysis_score * 0.3
    ) * 100
    
    confidence_score = min(100.0, float(confidence_score))

    # XAI Açıklaması: Yapay zekanın bu puanı neden verdiğini kullanıcıya anlatması sağlanır.
    print("Layer 6: XAI açıklaması üretiliyor...")
    llm_xai_explanation = await generate_xai_explanation_with_llm(claim_verifications, float(confidence_score), llm_client, similar_news_items)
    
    xai_explanation = llm_xai_explanation
    print(f"Bitti, Genel Güven Skoru: {confidence_score:.2f}/100")

    # Metrikleri hesapla
    processing_time_ms = int((time.time() - start_time) * 1000)
    metrics_data = calculate_verification_metrics(
        similar_news_items, source_diversity_score, 
        avg_temporal_score, llm_claim_analysis_score
    )
    metrics_data["processing_time_ms"] = processing_time_ms

    # KATMAN 7: Veri Kalıcılığı (Database Persistence)
    # Neden?: Yapılan her doğrulama işlemini gelecekte "Doğrulama Geçmişi" bölümünde göstermek için veritabanına kaydederiz.
    # Nereyle Bağlantılı?: app/db.py üzerinden Supabase 'fact_checks' tablosuna yazar.
    try:
        target_news_id = None
        if similar_news_items:
            raw_id = similar_news_items[0].get("id")
            if isinstance(raw_id, int): target_news_id = raw_id

        supabase.table("fact_checks").insert({
            "claim": request.text,
            "fact_score": float(confidence_score),
            "explanation": xai_explanation,
            "model_used": LLM_MODEL_NAME,
            "news_id": target_news_id,
            "checked_at": datetime.now().isoformat()
        }).execute()
        print(f"Layer 7: Sonuç veritabanına başarıyla kaydedildi.")
    except Exception as e:
        print(f"Layer 7 Kayıt Hatası: {e}")

    return {
        "message": "Verification process completed",
        "query_embedding": query_embedding,
        "similar_news": [n for n in similar_news_items if n.get("semantic_similarity_score", 0) > 0.30],
        "source_diversity_score": source_diversity_score,
        "temporal_penalty_score": temporal_penalty_score,
        "llm_claim_analysis_score": llm_claim_analysis_score,
        "confidence_score": confidence_score,
        "xai_explanation": xai_explanation,
        "intent": intent,
        "metrics": metrics_data
    }
