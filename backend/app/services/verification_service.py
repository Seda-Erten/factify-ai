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
    
    # KATMAN 1 & 2: BİRLEŞİK GİRİŞ ANALİZİ
    print("[1/7] Giriş analizi ve niyet belirleme yapılıyor...")
    unified_input = await llm_service.get_intent_and_search_query(request_text, current_date)
    intent = unified_input.get("intent", "verify")
    refined_query = unified_input.get("search_query", request_text)
    print(f"    > Niyet: {intent.upper()} | Rafine Sorgu: {refined_query}")

    if intent == "chat":
        print("[!] Sohbet niyeti tespit edildi, doğrudan yanıt dönülüyor.")
        return {"intent": "chat", "verdict": "SOHBET", "xai_explanation": "Merhaba! Size nasıl yardımcı olabilirim?", "confidence_score": 0.0, "similar_news": [], "category": "Sohbet", "findings": [], "metrics": {"processing_time_ms": int((time.time()-start_time)*1000)}}

    # KATMAN 3: PARALEL ARAMA VE VEKTÖRLEŞTİRME
    print("[2/7] Vektörel embedding oluşturuluyor ve kaynaklar taranıyor...")
    query_embedding = await asyncio.to_thread(embedding_model.encode, refined_query, convert_to_numpy=True)
    query_embedding_list = query_embedding.tolist()

    async def fetch_db():
        try: 
            print("    > Arşiv veritabanı sorgulanıyor (Supabase RPC)...")
            return await asyncio.to_thread(supabase_client.rpc("match_news_embeddings", {"query_embedding": query_embedding_list, "match_threshold": 0.4, "match_count": 8}).execute)
        except Exception as e: 
            print(f"    [!] DB Hatası: {e}")
            return type('obj', (object,), {'data': []})
    
    async def fetch_live():
        try: 
            print("    > Canlı haber ağı taranıyor (Global News API)...")
            return await asyncio.to_thread(search_realtime_news, refined_query, 4)
        except Exception as e: 
            print(f"    [!] Live News Hatası: {e}")
            return []

    rpc_result, live_news = await asyncio.gather(fetch_db(), fetch_live())
    print(f"    > Toplam Kaynak: {len(rpc_result.data if rpc_result.data else [])} Arşiv, {len(live_news)} Canlı.")
    
    # Haberleri birleştir
    combined_news = []
    for n in (rpc_result.data if rpc_result.data else []):
        n["semantic_similarity_score"] = 1.0 - n.get("distance", 0.5)
        n["source_name"] = "Arşiv Kaynağı"
        combined_news.append(n)
    for n in live_news:
        n["semantic_similarity_score"] = 0.85
        n["source_name"] = n.get("source_id", "Güncel Kaynak")
        combined_news.append(n)

    # KATMAN 4 & 5: OTORİTE ANALİZİ
    print("[3/7] Kaynak otoritesi ve semantik ağırlıklandırma hesaplanıyor...")
    weighted_summary = sorted(combined_news, key=lambda x: x.get("semantic_similarity_score", 0), reverse=True)[:5]
    for n in weighted_summary:
        n["authority_score"] = get_source_credibility(n.get("source_name", ""))

    # KATMAN 6 & 7: NLI VE BİRLEŞİK RAPORLAMA (TEK LLM ÇAĞRISI)
    print("[4/7] Çelişki analizi (NLI) ve kanıt çapraz kontrolü başlatıldı...")
    max_contradiction = 0.0
    max_entailment = 0.0
    if weighted_summary:
        nli_results = await asyncio.gather(*[get_nli_score(request_text, n.get("content", "")) for n in weighted_summary[:3]])
        for scores in nli_results:
            if scores:
                max_contradiction = max(max_contradiction, scores.get("contradiction", 0))
                max_entailment = max(max_entailment, scores.get("entailment", 0))

    precomputed_verdict = "DOĞRULANDI" if max_entailment > 0.80 else "YALANLANDI" if max_contradiction > 0.75 else None
    print(f"    > NLI Sonucu: Entailment: {max_entailment:.2f}, Contradiction: {max_contradiction:.2f}")

    print("[5/7] Yapay zeka sentez raporu oluşturuluyor...")
    # TANI: Analiz ve Özet artık tek çağrıda üretiliyor
    report = await llm_service.generate_final_report_with_llm(
        weighted_summary, request_text, current_date, precomputed_verdict
    )

    processing_time = int((time.time() - start_time) * 1000)
    print(f"[✅] ANALİZ TAMAMLANDI | Süre: {processing_time}ms | Karar: {report.get('verdict')}\n")
    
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
