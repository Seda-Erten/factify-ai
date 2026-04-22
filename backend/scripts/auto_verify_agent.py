import os
import sys
import asyncio
import json
from datetime import datetime, timedelta
import numpy as np
from sentence_transformers import util

# Üst dizine erişim sağla (app modülünü içe aktarabilmek için)
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db import supabase
from app.services import verification_service
from app.embedding import model as embedding_model

async def get_trending_news(limit_days=60, cluster_threshold=0.78):
    """
    Son N gündeki haberleri semantik benzerliklerine göre gruplar ve 
    en popüler (en çok tekrar eden) olanları döner.
    """
    print(f"[{datetime.now()}] Trend analizi başlatılıyor (Pencere: {limit_days} gün)...")
    
    # 1. Son 60 günlük haberleri çek (Demo için pencereyi genişlettik)
    time_window = (datetime.now() - timedelta(days=limit_days)).isoformat()
    res = supabase.table("news").select("id, title, content, content_embedding, category, published_at")\
        .gt("published_at", time_window).not_.is_("content_embedding", "null").execute()
    
    news_items = res.data
    if not news_items or len(news_items) < 2:
        print("Yeterli haber bulunamadı.")
        return []

    print(f"{len(news_items)} haber analiz ediliyor...")

    # 2. Vektörel Benzerlik Matrisi Oluştur
    # Supabase bazen vektörleri string olarak dönebilir, listeye çeviriyoruz.
    parsed_embeddings = []
    for item in news_items:
        emb = item["content_embedding"]
        if isinstance(emb, str):
            emb = json.loads(emb)
        parsed_embeddings.append(emb)

    embeddings = np.array(parsed_embeddings, dtype=np.float32)
    clusters = []
    visited = set()

    # Basit bir kümeleme algoritması (Greedy Clustering)
    for i in range(len(news_items)):
        if i in visited:
            continue
        
        # Mevcut haber ile diğerleri arasındaki benzerlik
        cos_sims = util.cos_sim(embeddings[i], embeddings)[0]
        
        # Eşik değerin üzerindekileri aynı küme (trend) say
        similar_indices = np.where(cos_sims > cluster_threshold)[0]
        
        cluster = [news_items[idx] for idx in similar_indices]
        clusters.append({
            "representative": news_items[i],
            "size": len(cluster),
            "items": cluster
        })
        
        for idx in similar_indices:
            visited.add(idx)

    # 3. Kümeleri boyuta göre sırala (En çok konuşulanlar en üstte)
    trending_clusters = sorted(clusters, key=lambda x: x["size"], reverse=True)
    
    # 4. En popüler 5 trendi seç
    top_trends = trending_clusters[:5]
    print(f"Tespit edilen ilk 5 trend yoğunluğu: {[c['size'] for c in top_trends]}")
    
    return [c["representative"] for c in top_trends]

async def auto_verify():
    trends = await get_trending_news()
    
    if not trends:
        print("Doğrulanacak yeni trend bulunamadı.")
        return

    for news in trends:
        print(f"\n--- OTOMATİK DOĞRULAMA BAŞLATILIYOR: {news['title']} ---")
        
        # Daha önce sistem tarafından doğrulanmış mı kontrol et (Tekrar olmasın)
        check_exists = supabase.table("fact_checks")\
            .select("id")\
            .eq("claim", news["title"])\
            .eq("model_used", "SYSTEM_AGENT")\
            .execute()
        
        if check_exists.data:
            print("Bu haber zaten sistem tarafından doğrulanmış, atlanıyor.")
            continue

        try:
            # 1. Servis üzerinden tam doğrulamayı çalıştır
            result = await verification_service.process_verification(news["title"], supabase)
            
            # 2. Sonucu veritabanına SYSTEM_AGENT olarak kaydet
            insert_data = {
                "claim": news["title"],
                "fact_score": float(result["confidence_score"]),
                "explanation": result["xai_explanation"],
                "model_used": "SYSTEM_AGENT",
                "news_id": news["id"],
                "checked_at": datetime.now().isoformat(),
                "verdict": result["verdict"]
            }
            
            supabase.table("fact_checks").insert(insert_data).execute()
            print(f"BAŞARILI: {news['title']} -> {result['verdict']} (%{result['confidence_score']:.1f})")
            
        except Exception as e:
            print(f"HATA ({news['title']}): {e}")

if __name__ == "__main__":
    asyncio.run(auto_verify())
