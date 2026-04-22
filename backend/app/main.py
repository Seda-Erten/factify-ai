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
from app.services import llm_service, verification_service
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


@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    try:
        # Tüm iş mantığı artık servis katmanında yönetiliyor
        result = await verification_service.process_verification(request.text, supabase)
        
        # KATMAN 7: Veri Kalıcılığı (API katmanında kalabilir)
        if result.get("intent") != "chat":
            try:
                target_news_id = result["similar_news"][0].get("id") if result.get("similar_news") and isinstance(result["similar_news"][0].get("id"), int) else None
                supabase.table("fact_checks").insert({
                    "claim": request.text, 
                    "fact_score": float(result["confidence_score"]), 
                    "explanation": result["xai_explanation"],
                    "model_used": LLM_MODEL_NAME, 
                    "news_id": target_news_id, 
                    "checked_at": datetime.now().isoformat(),
                    # "verdict": result["verdict"] # SQL tablosu güncellenince açılabilir
                }).execute()
            except Exception as e:
                print(f"Layer 7 Persistence Error: {e}")

        return {
            "message": "Verification completed",
            **result
        }
    except Exception as e:
        print(f"Verification Endpoint Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
