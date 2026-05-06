import time
import asyncio
import numpy as np
from datetime import datetime
from app.services import llm_service
from app.services.nli_service import get_nli_score
from app.utils import get_source_credibility
from app.search_provider import search_realtime_news
from app.embedding import model as embedding_model

async def process_verification(request_text: str, supabase_client):
    """
    ULTRA OPTİMİZE EDİLMİŞ 7 KATMANLI DOĞRULAMA MOTORU (V2)
    """
    start_time = time.time()
    current_date = datetime.now().strftime("%d %B %Y")
    
    print(f"\n[🔍] ANALİZ BAŞLATILDI: '{request_text[:50]}...'")
    
    # ANALYSIS LAYERS
    unified_input = await llm_service.get_intent_and_search_query(request_text, current_date)
    intent = unified_input.get("intent", "verify")
    refined_query = unified_input.get("search_query", request_text)

    if intent == "chat":
        return {"intent": "chat", "verdict": "SOHBET", "xai_explanation": "Merhaba! Size nasıl yardımcı olabilirim?", "confidence_score": 0.0, "similar_news": [], "category": "Sohbet", "findings": [], "metrics": {"processing_time_ms": int((time.time()-start_time)*1000)}}

    # DATA ACQUISITION
    query_embedding = await asyncio.to_thread(embedding_model.encode, refined_query, convert_to_numpy=True)
    query_embedding_list = query_embedding.tolist()

    async def fetch_db():
        try: return await asyncio.to_thread(supabase_client.rpc("match_news_embeddings", {"query_embedding": query_embedding_list, "match_threshold": 0.4, "match_count": 8}).execute)
        except: return type('obj', (object,), {'data': []})
    
    async def fetch_live_news():
        try: return await asyncio.to_thread(search_realtime_news, refined_query, 3, "news")
        except: return []
            
    async def fetch_live_search():
        try: return await asyncio.to_thread(search_realtime_news, refined_query, 3, "search")
        except: return []

    rpc_result, live_news, live_web = await asyncio.gather(fetch_db(), fetch_live_news(), fetch_live_search())
    raw_sources = (rpc_result.data if rpc_result.data else []) + live_news + live_web
    
    # --- SERT KONTEKST FİLTRESİ (STRICT CONTEXT FILTER) ---
    query_keywords = [k.lower() for k in refined_query.split() if len(k) > 3]
    
    filtered_sources = []
    for src in raw_sources:
        title = src.get("title", "").lower()
        content = src.get("content", "").lower()
        
        title_matches = sum(2 for k in query_keywords if k in title)
        content_matches = sum(1 for k in query_keywords if k in content and k not in title)
        total_score = title_matches + content_matches
        
        unique_matches = sum(1 for k in query_keywords if k in title or k in content)
        match_ratio = unique_matches / len(query_keywords) if query_keywords else 0
        
        if (match_ratio >= 0.5 and title_matches >= 2) or (match_ratio >= 0.7):
            src["relevance_score"] = (total_score / (max(1, len(query_keywords)) * 2)) * 100
            filtered_sources.append(src)
    
    filtered_sources = sorted(filtered_sources, key=lambda x: x.get("relevance_score", 0), reverse=True)
    
    combined_news = []
    for n in filtered_sources:
        n["semantic_similarity_score"] = n.get("semantic_similarity_score", 0.85)
        n["source_name"] = n.get("source_id", n.get("source_name", "İnternet Kaynağı"))
        n["authority_score"] = get_source_credibility(n["source_name"])
        combined_news.append(n)

    def sort_key(x):
        date_str = x.get("published_at", "")
        dt = date_str if date_str else "1900-01-01"
        return (dt, x.get("authority_score", 1.0) * x.get("semantic_similarity_score", 0.8))

    weighted_summary = sorted(combined_news, key=sort_key, reverse=True)[:5]

    # NLI & REPORTING
    max_contradiction = 0.0
    max_entailment = 0.0
    if weighted_summary:
        nli_results = await asyncio.gather(*[get_nli_score(request_text, n.get("content", "")) for n in weighted_summary[:3]])
        for scores in nli_results:
            if scores:
                max_contradiction = max(max_contradiction, scores.get("contradiction", 0))
                max_entailment = max(max_entailment, scores.get("entailment", 0))

    report = await llm_service.generate_final_report_with_llm(
        weighted_summary, request_text, current_date
    )

    processing_time = int((time.time() - start_time) * 1000)
    print(f"[✅] ANALİZ TAMAMLANDI | Karar: {report.get('verdict')} | Süre: {processing_time}ms")
    
    return {
        "intent": intent,
        "verdict": report.get("verdict", "BELİRSİZ"),
        "category": report.get("category", "Gündem"),
        "findings": report.get("findings", []),
        "step_by_step_analysis": report.get("analysis", ""),
        "confidence_score": report.get("truth_score", 0.5) * 100,
        "xai_explanation": report.get("summary", "Analiz tamamlandı."),
        "similar_news": weighted_summary,
        "metrics": {"processing_time_ms": processing_time},
        "query_embedding": query_embedding_list
    }
