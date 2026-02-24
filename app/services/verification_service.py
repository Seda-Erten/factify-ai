import time
import asyncio
import numpy as np
from datetime import datetime
from app.services import llm_service
from app.utils import extract_dates_from_text, calculate_temporal_score, calculate_verification_metrics
from app.search_provider import search_realtime_news
from app.embedding import model as embedding_model

async def verify_single_claim(claim: str, supabase_client) -> dict:
    """
    Tek bir iddianın tüm doğrulama adımlarını yönetir.
    """
    try:
        query_embedding = embedding_model.encode(claim, convert_to_numpy=True).tolist()
        rpc_result = supabase_client.rpc(
            "match_news_embeddings",
            {"query_embedding": query_embedding, "match_threshold": 0.4, "match_count": 10}
        ).execute()
        
        similar_news = rpc_result.data if rpc_result.data else []
        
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
        
        unique_sources = set(item["source_id"] for item in similar_news)
        source_diversity_score = min(len(unique_sources) / 3.0, 1.0)
        
        claim_dates = extract_dates_from_text(claim)
        temporal_scores = [calculate_temporal_score(claim_dates, item["published_at"]) for item in similar_news]
        avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
        
        avg_similarity = 1 - (sum(item.get('distance', 0.5) for item in similar_news) / len(similar_news))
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

async def process_verification(request_text: str, supabase_client):
    """
    7 katmanlı doğrulama sürecini yöneten ana fonksiyon.
    """
    start_time = time.time()
    
    # Niyet Tespiti
    intent = await llm_service.detect_intent_with_llm(request_text)
    print(f"Detected Intent: {intent}")

    current_date = datetime.now().strftime("%d %B %Y")

    # Chat senaryosu
    if intent == "chat":
        xai_explanation = await llm_service.generate_xai_explanation_with_llm(
            [], 0.0, intent="chat", verdict="SOHBET", user_query=request_text, current_date=current_date
        )
        return {
            "intent": "chat",
            "verdict": "SOHBET",
            "xai_explanation": xai_explanation,
            "confidence_score": 0.0,
            "query_embedding": [],
            "similar_news": [],
            "source_diversity_score": 0.0,
            "temporal_penalty_score": 0.0,
            "llm_claim_analysis_score": 0.0,
            "metrics": {"precision": 0, "recall": 0, "f1_score": 0, "accuracy": 0, "processing_time_ms": int((time.time() - start_time) * 1000)}
        }

    # Katman 1: Sorgu İyileştirme
    print(f"Layer 1: Query Refinement (Tarih: {current_date})...")
    refined_query = await llm_service.refine_search_query_with_llm(request_text, current_date=current_date)
    print(f"Refined Query: '{refined_query}'")

    # Katman 1.1: Vektörleştirme
    query_embedding = embedding_model.encode(refined_query, convert_to_numpy=True).tolist()

    # Katman 2 & 2.5: Arama
    print("Layer 2 & 2.5: Parallel Search...")
    similar_news_items = []
    
    async def fetch_db_news():
        return supabase_client.rpc(
            "match_news_embeddings",
            {"query_embedding": query_embedding, "match_threshold": 0.42, "match_count": 10}
        ).execute()

    async def fetch_live_news():
        return await asyncio.to_thread(search_realtime_news, refined_query, 5)

    db_task = fetch_db_news()
    live_task = fetch_live_news()
    rpc_result, live_news_items = await asyncio.gather(db_task, live_task)
    
    raw_db_news = rpc_result.data if rpc_result.data else []
    print(f"Layer 2: DB - {len(raw_db_news)} haber bulundu.")
    
    for item in raw_db_news:
        distance = item.get('distance', 1.0)
        item["semantic_similarity_score"] = 1 - distance
        similar_news_items.append(item)
    
    if live_news_items:
        print(f"Layer 2.5: Web - {len(live_news_items)} haber bulundu.")
        live_texts = [item["title"] + " " + item["content"] for item in live_news_items]
        live_embeddings = embedding_model.encode(live_texts, convert_to_numpy=True)
        from sentence_transformers import util
        query_emb_tensor = np.array(query_embedding, dtype=np.float32)
        for i, item in enumerate(live_news_items):
            sim = util.cos_sim(query_emb_tensor, live_embeddings[i]).item()
            if sim >= 0.42:
                item["semantic_similarity_score"] = float(sim)
                similar_news_items.append(item)

    # Filtreleme ve Yeniden Sıralama (Zekaya dayalı kesin filtreleme)
    print(f"Layer 2.7: Strict Smart Filtering...")
    if similar_news_items:
        # Daha geniş bir havuzu (15 haber) LLM denetimine sok
        to_verify = similar_news_items[:15]
        verifications = await asyncio.gather(*[
            llm_service.verify_relevance_with_llm(request_text, n["title"], n["content"]) 
            for n in to_verify
        ])
        
        verified_items = []
        for i, n in enumerate(to_verify):
            # SADECE yapay zekanın "EVET" dediği haberleri kabul et
            # Matematiksel puan (Uyum %) ne kadar yüksek olursa olsun, LLM "Hayır" derse elenir.
            if i < len(verifications) and verifications[i]:
                # LLM tarafından onaylananlara ufak bir skor bonusu vererek en başa taşı
                n["semantic_similarity_score"] += 0.50 
                verified_items.append(n)
        
        # Sadece gerçekten ilgili haberler kalsın (Yağış, Resmi Gazete listeleri vb. elendi)
        similar_news_items = sorted(verified_items, key=lambda x: x.get("semantic_similarity_score", 0), reverse=True)
        
        # Skoru normale döndür (Görüntüleme için)
        for n in similar_news_items:
            if n["semantic_similarity_score"] > 1.0: n["semantic_similarity_score"] -= 0.50
            
        print(f"Layer 2.7: Final Verified List - {len(similar_news_items)} gerçek ilgili haber kaldı.")

    # Katman 3-4-5 Analizleri
    print("Layer 3: Cross-Source Verification - Kaynak çeşitliliği analiz ediliyor...")
    unique_sources = set(item["source_id"] for item in similar_news_items)
    source_count = len(unique_sources)
    source_diversity_score = 1.0 if source_count >= 5 else 0.9 if source_count >= 3 else 0.7 if source_count >= 1 else 0.0
    print(f"Layer 3: {source_count} farklı kaynak tespit edildi. Skor: {source_diversity_score}")
    
    print("Layer 4: Temporal Consistency Analysis - Tarih uyumu kontrol ediliyor...")
    query_dates = extract_dates_from_text(request_text)
    temporal_scores = [calculate_temporal_score(query_dates, item.get("published_at")) for item in similar_news_items] if query_dates else []
    avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
    print(f"Layer 4: Zamansal Ortalama Skor: {avg_temporal_score:.2f}")
    
    print("Layer 5: LLM Analysis - Yapay zeka ile derinlemesine analiz başlatılıyor...")
    try:
        decomposed = await llm_service.decompose_claims_with_llm(request_text)
        claim_verifications = await asyncio.gather(*[verify_single_claim(c, supabase_client) for c in decomposed])
        if claim_verifications:
            scores = [v.get("confidence_score", 0.0) for v in claim_verifications]
            llm_claim_score = (sum(scores) / len(scores) * 0.7) + (min(scores) * 0.3)
            print(f"Layer 5: {len(decomposed)} iddia analiz edildi. Ortalama Skor: {llm_claim_score:.2f}")
        else:
            llm_claim_score = 0.3
    except:
        llm_claim_score = 0.3
        claim_verifications = []

    # Katman 6: Verdict & XAI
    print("Layer 6: Final Decision & XAI Generation - Genel güven skoru hesaplanıyor...")
    verdict = await llm_service.determine_verdict_with_llm(request_text, similar_news_items, intent)
    max_sim = max([n["semantic_similarity_score"] for n in similar_news_items]) if similar_news_items else 0.0
    confidence_score = min(100.0, (max_sim * 0.5 + source_diversity_score * 0.2 + llm_claim_score * 0.3) * 100)
    
    print("Layer 6: XAI açıklaması üretiliyor...")
    # Sadece LLM onaylı haberleri XAI'ya gönder
    xai_explanation = await llm_service.generate_xai_explanation_with_llm(
        claim_verifications, float(confidence_score), similar_news_items, intent, verdict, request_text, current_date
    )
    print(f"Bitti, Genel Güven Skoru: {confidence_score:.2f}/100, Hüküm: {verdict}")

    metrics = calculate_verification_metrics(similar_news_items, source_diversity_score, avg_temporal_score, llm_claim_score)
    metrics["processing_time_ms"] = int((time.time() - start_time) * 1000)

    return {
        "intent": intent,
        "verdict": verdict,
        "confidence_score": confidence_score,
        "xai_explanation": xai_explanation,
        "similar_news": similar_news_items,
        "metrics": metrics,
        "query_embedding": query_embedding,
        "source_diversity_score": source_diversity_score,
        "temporal_penalty_score": 1.0 - avg_temporal_score,
        "llm_claim_analysis_score": llm_claim_score
    }
