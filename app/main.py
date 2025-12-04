from fastapi import FastAPI, BackgroundTasks, HTTPException
from app import news_scraper, embedding
from app.models import News, VerificationRequest, VerificationResponse # VerificationRequest ve VerificationResponse eklendi
from app.db import supabase
from typing import List, Dict, Any, Set, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
import re # Tarih çekmek için basit regex
from openai import OpenAI # OpenAI kütüphanesini import ediyoruz
import numpy as np # Numpy kullanımı için
from app.news_scraper import get_category_from_entry, STANDARD_CATEGORIES # Yeni import

# embedding.py dosyasındaki yüklü modeli doğrudan kullanıyoruz
embedding_model = embedding.model

app = FastAPI(title="FactCheck AI Backend", version="0.1.0")

# LM Studio istemcisini yapılandır
LLM_BASE_URL = "http://localhost:1234/v1"
LLM_API_KEY = "lm-studio"
LLM_MODEL_NAME = "lm-studio"

llm_client = OpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)

@app.get("/")
async def root():
    return {"message": "FactCheck Backend is running!"}

@app.post("/fetch-news")
async def start_news_fetching(background_tasks: BackgroundTasks):
    background_tasks.add_task(news_scraper.fetch_news, supabase)
    return {"message": "News fetching started in the background!"}

@app.post("/generate-embeddings")
async def start_embedding_generation(background_tasks: BackgroundTasks):
    background_tasks.add_task(embedding.embedding_batch, supabase)
    return {"message": "Embedding generation started in the background!"}

async def reclassify_all_news_batch(supabase_client, batch_size: int = 100):
    print("🤖 Tüm haberlerin kategorizasyon süreci başlatıldı...")
    offset = 0
    while True:
        # Haberleri parti parti çek
        result = supabase_client.table("news").select("id, title, content, category").range(offset, offset + batch_size - 1).execute()
        news_items = result.data

        if not news_items:
            break # Haber kalmadıysa döngüden çık

        print(f"🔍 {offset} - {offset + len(news_items) - 1} arasındaki haberler işleniyor...")

        for news_item in news_items:
            current_category = news_item.get("category")
            
            # get_category_from_entry fonksiyonu news_scraper'dan alınmıştır
            # news_scraper'da model zaten yüklü olduğu için burada tekrar yüklemeye gerek yok
            new_category = get_category_from_entry(
                title=news_item["title"],
                content=news_item["content"],
                source_categories=[] # Bu işlemde kaynak kategorisi yerine metin bazlı kategori belirleme öncelikli
            )

            if new_category and new_category != current_category:
                try:
                    supabase_client.table("news").update({"category": new_category}).eq("id", news_item["id"]).execute()
                    print(f"  ✓ Haber ID {news_item["id"]} kategorisi '{current_category}' -> '{new_category}' olarak güncellendi.")
                except Exception as e:
                    print(f"  ❌ Haber ID {news_item["id"]} kategorisi güncellenemedi: {e}")

        offset += batch_size
        if len(news_items) < batch_size:
            break # Son partide batch_size'dan az haber varsa döngüden çık

    print("✅ Tüm haberlerin kategorizasyon süreci tamamlandı.")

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
        # Supabase'de haberi güncelle
        response = supabase.table("news").update({"category": request.category}).eq("id", news_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="News item not found or category not updated.")
        
        return {"message": f"News item {news_id} category updated to {request.category}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update news category: {e}")

# Basit tarih çekme fonksiyonu (geliştirilmesi gerekiyor)
def extract_date_from_text(text: str) -> Optional[datetime]:
    # YYYY-MM-DD veya DD.MM.YYYY formatında bir tarih ararız.
    match = re.search(r'\b(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})\b', text)
    if match:
        try:
            date_str = match.group(0)
            if '-' in date_str:
                return datetime.strptime(date_str, '%Y-%m-%d')
            elif '.' in date_str:
                return datetime.strptime(date_str, '%d.%m.%Y')
        except ValueError:
            pass
    return None

@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    if not embedding_model:
        raise HTTPException(status_code=500, detail="Embedding model not loaded.")

    # Katman 1: Semantik Vektörleştirme
    query_embedding = embedding_model.encode(request.text, convert_to_numpy=True).tolist()

    # Katman 2: Benzerlik Hesaplama (pgvector kullanarak)
    try:
        rpc_result = supabase.rpc(
            "match_news_embeddings", \
            {"query_embedding": query_embedding, "match_threshold": 0.2, "match_count": 10}\
        ).execute()
        
        raw_similar_news_data = rpc_result.data # Yeni değişken tanımlandı
        print(f"Layer 2: Similarity Calculation - {len(raw_similar_news_data)} benzer haber bulundu.")

        similar_news_items = [] # Boş liste başlangıçta tanımlandı
        if raw_similar_news_data:
            for item in raw_similar_news_data:
                similarity_score = 1 - item.get('distance', 1.0)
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
        # else bloğu kaldırıldı, çünkü similar_news_items zaten boş liste olarak başlatıldı.

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Benzer haberler çekilirken hata oluştu: {e}")

    # Katman 3: Çapraz Kaynak Doğrulama
    unique_source_ids: Set[str] = set()
    for news_item in similar_news_items:
        unique_source_ids.add(news_item["source_id"])
    
    source_diversity_score = float(len(unique_source_ids))
    # Örneğin, 5 benzersiz kaynak ideal kabul edilirse, 5.0 ile normalize edilebilir.
    # source_diversity_score = min(source_diversity_score / 5.0, 1.0)

    # Katman 4: Zamansal Tutarlılık Analizi
    temporal_penalty_score = 0.0
    query_date = extract_date_from_text(request.text)

    if query_date and similar_news_items:
        for news_item in similar_news_items:
            news_published_at_str = news_item.get("published_at")
            if news_published_at_str:
                try:
                    news_date = datetime.fromisoformat(news_published_at_str.replace('Z', '+00:00'))
                    if abs((news_date.date() - query_date.date()).days) > 30:
                        temporal_penalty_score += 0.1
                except ValueError:
                    pass
        temporal_penalty_score = min(temporal_penalty_score, 1.0)
    print(f"Layer 4: Temporal Consistency Analysis - Zamansal Ceza Skoru: {temporal_penalty_score:.2f}")

    # Layer 5: LLM-Based Claim Parsing
    llm_claim_analysis_score = 0.5 # Varsayılan değer
    xai_llm_analysis = ""

    try:
        print("Layer 5: LLM-Based Claim Parsing - LLM ile iddia analizi başlatılıyor...")
        # LM Studio'daki modele gönderilecek prompt
        prompt = f"Aşağıdaki haber metnini analiz et ve ana iddiayı veya olası gerçeği belirle. Eğer haber net bir iddia içermiyorsa veya doğrulanamayacak bir olaydan bahsediyorsa bunu belirt. Cevabını 50 kelimeyi geçmeyecek şekilde özetle:\n\nHaber Metni: {request.text}\n\nAnaliz:"

        completion = llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen bir haber doğrulama asistanısın ve haber metinlerindeki iddiaları analiz etmekle görevlisin."}, 
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
        )
        llm_response_content = completion.choices[0].message.content
        print(f"  LLM Yanıtı: {llm_response_content[:150]}...")

        # LLM yanıtından bir skor çıkarmak için basit bir heuristik kullanabiliriz
        # Örneğin, yanıtın olumlu, olumsuz veya nötr olup olmadığını analiz edebiliriz.
        # Şimdilik, sadece bir placeholder skor kullanmaya devam edelim
        # Gerçek uygulamada, LLM'den yapısal bir yanıt (JSON gibi) isteyebiliriz.
        llm_claim_analysis_score = 0.7 # Geçici olarak daha yüksek bir skor verelim
        xai_llm_analysis = f"LLM Analizi: {llm_response_content}"
        print(f"Layer 5: LLM-Based Claim Parsing - Skor: {llm_claim_analysis_score:.2f}")

    except Exception as e:
        print(f"Layer 5: LLM-Based Claim Parsing - LLM çağrısında hata oluştu: {e}")
        llm_claim_analysis_score = 0.3 # Hata durumunda düşük skor
        xai_llm_analysis = f"LLM analizi hatası: {e}"

    # Layer 6: Final Decision and XAI Engine
    # Skorları birleştirerek genel bir güven skoru hesapla (örnek ağırlıklar)
    weights = {
        "similarity": 0.3,
        "source_diversity": 0.25,
        "temporal_consistency": 0.2,
        "llm_analysis": 0.25 # LLM entegre edildikten sonra artırıldı
    }

    # Similarity skoru uzaklığın tersi olarak alınır (0-1 arası)
    # distance 0 ise similarity 1, distance 1 ise similarity 0 gibi (kosinüs uzaklığı için geçerli)
    avg_distance = np.mean([n["semantic_similarity_score"] for n in similar_news_items]) if similar_news_items else 1.0
    similarity_score_normalized = avg_distance # Skor zaten normalize edilmiş (0-1 arası)

    confidence_score = (
        similarity_score_normalized * weights["similarity"] +
        source_diversity_score * weights["source_diversity"] +
        (1 - temporal_penalty_score) * weights["temporal_consistency"] +
        llm_claim_analysis_score * weights["llm_analysis"]
    ) * 100 # 0-100 arası bir skor için

    xai_explanation = f"Girilen metin ile {len(similar_news_items)} haber arasında benzerlik bulundu. Kaynak çeşitliliği: {source_diversity_score:.2f}. Zamansal tutarlılık cezası: {temporal_penalty_score:.2f}. {xai_llm_analysis}. Genel Güven Skoru: {confidence_score:.2f}."

    return {
        "message": "Verification process completed",
        "query_embedding": query_embedding,
        "similar_news": similar_news_items,
        "source_diversity_score": source_diversity_score,
        "temporal_penalty_score": temporal_penalty_score,
        "llm_claim_analysis_score": llm_claim_analysis_score,
        "confidence_score": confidence_score,
        "xai_explanation": xai_explanation
    }
