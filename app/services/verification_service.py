import time
import asyncio
import numpy as np
from datetime import datetime
from app.services import llm_service
from app.services.nli_service import get_nli_score
from app.utils import extract_dates_from_text, calculate_temporal_relevance, calculate_verification_metrics
from app.search_provider import search_realtime_news
from app.embedding import model as embedding_model

async def verify_single_claim(claim: str, supabase_client) -> dict:
    """
    Tek bir iddianın tüm doğrulama adımlarını yönetir.
    """
    try:
        query_embedding = embedding_model.encode(claim, convert_to_numpy=True).tolist()
        try:
            rpc_result = await asyncio.to_thread(
                supabase_client.rpc(
                    "match_news_embeddings",
                    {"query_embedding": query_embedding, "match_threshold": 0.4, "match_count": 10}
                ).execute
            )
            similar_news = rpc_result.data if rpc_result.data else []
        except Exception as e:
            print(f"verify_single_claim RPC Error: {e}")
            similar_news = []
        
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
        temporal_scores = [calculate_temporal_relevance(item.get("published_at"), claim) for item in similar_news]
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
    ULTRA OPTİMİZE EDİLMİŞ VERSİYON
    """
    start_time = time.time()
    
    # Katman 1: Niyet Tespiti
    print(f"Layer 1: Intent Detection...")
    intent = await llm_service.detect_intent_with_llm(request_text)
    print(f"Detected Intent: {intent}")

    current_date = datetime.now().strftime("%d %B %Y")

    if intent == "chat":
        chat_response = await llm_service.generate_xai_explanation_with_llm(
            [], 0.0, intent="chat", verdict="SOHBET", user_query=request_text, current_date=current_date
        )
        return {
            "message": "Verification completed",
            "intent": intent,
            "verdict": "SOHBET",
            "xai_explanation": chat_response,
            "confidence_score": 0.0,
            "llm_truth_score": 0.0,
            "query_embedding": [],
            "similar_news": [],
            "source_diversity_score": 0.0,
            "temporal_penalty_score": 0.0,
            "llm_claim_analysis_score": 0.0,
            "metrics": {
                "precision": 0, "recall": 0, "f1_score": 0, "accuracy": 0,
                "processing_time_ms": int((time.time() - start_time) * 1000)
            }
        }

    # Katman 2: Sorgu İyileştirme
    if len(request_text.split()) > 4:
        print(f"Layer 2: Query Refinement (Tarih: {current_date})...")
        refined_query = await llm_service.refine_search_query_with_llm(request_text, current_date=current_date)
    else:
        refined_query = request_text
    print(f"Refined Query: '{refined_query}'")

    # Katman 3: Vektörleştirme ve Arama
    print("Layer 3: Vectorization & Search...")
    query_embedding = embedding_model.encode(refined_query, convert_to_numpy=True).tolist()
    similar_news_items = []
    
    async def fetch_db_news():
        try:
            # supabase-py execute() is synchronous, so we run it in a thread
            return await asyncio.to_thread(
                supabase_client.rpc(
                    "match_news_embeddings",
                    {"query_embedding": query_embedding, "match_threshold": 0.42, "match_count": 10}
                ).execute
            )
        except Exception as e:
            print(f"Supabase RPC Error: {e}")
            class MockRPCResult:
                data = []
            return MockRPCResult()

    async def fetch_live_news():
        try:
            return await asyncio.to_thread(search_realtime_news, refined_query, 5)
        except Exception as e:
            print(f"Live News Fetch Error: {e}")
            return []

    db_task = fetch_db_news()
    live_task = fetch_live_news()
    rpc_result, live_news_items = await asyncio.gather(db_task, live_task)
    
    raw_db_news = getattr(rpc_result, "data", []) if hasattr(rpc_result, "data") else (rpc_result.data if rpc_result and hasattr(rpc_result, "data") else [])
    
    # Get all unique source IDs from DB news to fetch names in batch
    db_source_ids = list(set(item.get("source_id") for item in raw_db_news if item.get("source_id")))
    source_map = {}
    if db_source_ids:
        sources_res = supabase_client.table("sources").select("id, name").in_("id", db_source_ids).execute()
        if sources_res.data:
            source_map = {s["id"]: s["name"] for s in sources_res.data}

    for item in raw_db_news:
        distance = item.get('distance', 1.0)
        item["semantic_similarity_score"] = 1 - distance
        item["source_name"] = source_map.get(item.get("source_id"), "Bilinmeyen Kaynak")
        similar_news_items.append(item)
    
    if live_news_items:
        live_texts = [item["title"] + " " + item["content"] for item in live_news_items]
        live_embeddings = embedding_model.encode(live_texts, convert_to_numpy=True)
        from sentence_transformers import util
        query_emb_tensor = np.array(query_embedding, dtype=np.float32)
        for i, item in enumerate(live_news_items):
            sim = util.cos_sim(query_emb_tensor, live_embeddings[i]).item()
            if sim >= 0.42:
                item["semantic_similarity_score"] = float(sim)
                item["source_name"] = item.get("source", "Global Kaynak")
                similar_news_items.append(item)

    # Katman 4: Filtreleme ve Yeniden Sıralama
    if similar_news_items:
        print(f"Layer 4: Ultra-Fast Filtering...")
        # 1. Aşama: Bariz eşleşmeleri direkt onayla (>0.85)
        top_items = sorted(similar_news_items, key=lambda x: x.get("semantic_similarity_score", 0), reverse=True)[:10]
        verified_items = [n for n in top_items if n.get("semantic_similarity_score", 0) > 0.85]
        for n in verified_items: n["semantic_similarity_score"] += 0.50
        
        # 2. Aşama: Geri kalanları TOPLU kontrol et (1 LLM Çağrısı)
        to_verify = [n for n in top_items if 0.45 <= n.get("semantic_similarity_score", 0) <= 0.85]
        if to_verify:
            verifications = await llm_service.batch_verify_relevance_with_llm(request_text, to_verify)
            for i, is_relevant in enumerate(verifications):
                if is_relevant:
                    to_verify[i]["semantic_similarity_score"] += 0.50
                    verified_items.append(to_verify[i])
        
        similar_news_items = sorted(verified_items, key=lambda x: x.get("semantic_similarity_score", 0), reverse=True)
        for n in similar_news_items:
            if n["semantic_similarity_score"] > 1.0: n["semantic_similarity_score"] -= 0.50

    # Katman 5: Bilimsel Veri Analizi (Kaynak Otoritesi ve Zamansal Uyumluluk)
    print("Layer 5: Scientific Data Analysis (Source Authority & Temporal Context)...")
    from app.utils import get_source_credibility, calculate_temporal_relevance
    
    total_weighted_sim = 0.0
    total_weights = 0.0
    weighted_news_summary = []
    
    for item in similar_news_items:
        # 1. Kaynak Otoritesi (SRI)
        cred_weight = get_source_credibility(item.get("source_name", "unknown"))
        # 2. Zamansal Uyumluluk (Temporal Context Matching)
        temp_relevance = calculate_temporal_relevance(item.get("published_at"), request_text)
        
        # Birleşik Ağırlık
        item_weight = cred_weight * temp_relevance
        sim = item.get("semantic_similarity_score", 0.0)
        
        total_weighted_sim += sim * item_weight
        total_weights += item_weight
        
        # LLM'e göndermek için veriyi zenginleştir
        item["authority_score"] = cred_weight
        weighted_news_summary.append({
            **item,
            "authority_tier": "KRİTİK" if cred_weight > 1.1 else "ANA AKIM" if cred_weight >= 1.0 else "YEREL / DİJİTAL",
            "temporal_relevance": temp_relevance
        })

    # EN GÜVENİLİRDEN EN DÜŞÜĞE SIRALAMA (Otorite Skoru ve Benzerlik Kombinasyonu)
    weighted_news_summary.sort(key=lambda x: (x.get("authority_score", 0), x.get("semantic_similarity_score", 0)), reverse=True)
    similar_news_items = weighted_news_summary # Ön yüze bu sıralı listeyi gönder

    avg_weighted_similarity = total_weighted_sim / total_weights if total_weights > 0 else 0.0
    source_diversity_score = 1.0 if len(set(i.get("source_name") for i in similar_news_items)) >= 3 else 0.7 if similar_news_items else 0.0

    # Katman 6: Yapay Zeka ile Alt İddia Doğrulama
    print("Layer 6: AI-Based Claim Verification...")
    decomposed = await llm_service.decompose_claims_with_llm(request_text)
    if not decomposed or (len(decomposed) == 1 and decomposed[0] == request_text):
        llm_claim_score = avg_weighted_similarity
        claim_verifications = []
    else:
        claim_verifications = await asyncio.gather(*[verify_single_claim(c, supabase_client) for c in decomposed])
        scores = [v.get("confidence_score", 0.0) for v in claim_verifications] if claim_verifications else [0.3]
        llm_claim_score = (sum(scores) / len(scores) * 0.7) + (min(scores) * 0.3)

    # Katman 7: Nihai Karar ve XAI Üretimi (Ağırlıklı Haberlerle)
    print("Layer 7: Scientific Decision & XAI Generation...")
    
    precomputed_verdict = None
    final_nli_score = 0.0

    # NLI Çelişki Analizi sadece "claim" (iddia) intent'inde çalışır.
    # Sorular (question) için NLI devreye girmez, LLM doğrudan cevaplar.
    if intent == "claim":
        print("-> NLI Çelişki Analizi Yapılıyor (Sadece İddia Modu)...")
        max_contradiction = 0.0
        max_entailment = 0.0
        
        for item in weighted_news_summary:
            content = item.get("content", "")
            scores = await get_nli_score(request_text, content)
            if scores:
                if scores.get("contradiction", 0) > max_contradiction:
                    max_contradiction = scores.get("contradiction", 0)
                if scores.get("entailment", 0) > max_entailment:
                    max_entailment = scores.get("entailment", 0)

        print(f"-> NLI Skorları - Çelişki: {max_contradiction:.2f}, Doğrulama: {max_entailment:.2f}")

        # Python Algoritmik Karar
        # BUG FIX: Doğruluk oranı daha yüksekse, çelişkiyi ezmesi gerekir!
        if max_entailment > 0.70 and max_entailment >= max_contradiction:
            precomputed_verdict = "DOĞRULANDI"
            final_nli_score = max_entailment
        elif max_contradiction > 0.65 and max_contradiction > max_entailment:
            precomputed_verdict = "YALANLANDI"
            final_nli_score = max_contradiction
        elif max_entailment > 0.40 and max_contradiction > 0.40:
            precomputed_verdict = "TARTIŞMALI"
            final_nli_score = max(max_entailment, max_contradiction)
        else:
            precomputed_verdict = None  # Belirsizse LLM'e bırak
            final_nli_score = max(max_contradiction, max_entailment)

        if precomputed_verdict:
            print(f"-> Sistem Kararı Kilitlendi: {precomputed_verdict}")
        else:
            print("-> NLI kesin karar veremedi, LLM devreye giriyor...")
    else:
        print(f"-> Intent '{intent}' - NLI atlanıyor, LLM doğrudan cevaplıyor.")

    unified_result = await llm_service.generate_unified_analysis_with_llm(
        weighted_news_summary, intent, request_text, current_date,
        precomputed_verdict=precomputed_verdict,
        nli_score=final_nli_score
    )
    
    # Eğer NLI kesin karar verdiyse onu kullan, yoksa LLM'inkini al
    verdict = precomputed_verdict if precomputed_verdict else unified_result.get("verdict", "KANIT YETERSİZ")
    xai_explanation = unified_result.get("explanation", "Analiz yapılamadı.")
    llm_truth_score = unified_result.get("truth_score", 0.5)
    
    # Bilimsel Güven Skoru Hesaplama (Evidence Fusion)
    # Formül: AI Doğruluk (%60) + Ağırlıklı Benzerlik (%30) + Kaynak Çeşitliliği (%10)
    confidence_score = (llm_truth_score * 0.6 + avg_weighted_similarity * 0.3 + source_diversity_score * 0.1) * 100
    
    # Skor Çapalama (Anchoring): Sadece matematiksel kesinlikleri uca çek
    if llm_truth_score <= 0.01:
        confidence_score = 0.0
    elif llm_truth_score >= 0.99:
        confidence_score = 100.0
    elif llm_truth_score <= 0.10:
        confidence_score = min(confidence_score, 15.0)
        
    avg_temporal_score = sum(i.get("temporal_relevance", 1.0) for i in weighted_news_summary) / len(weighted_news_summary) if weighted_news_summary else 1.0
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
        "llm_claim_analysis_score": llm_claim_score,
        "llm_truth_score": llm_truth_score
    }
