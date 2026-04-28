from fastapi import FastAPI, HTTPException, BackgroundTasks, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from datetime import datetime
from supabase import create_client, Client
from dotenv import load_dotenv
from openai import AsyncOpenAI
import app.services.verification_service as verification_service

# .env dosyalarını yükle
load_dotenv(".env.local")
load_dotenv()

app = FastAPI(title="FactCheck-AI Intelligence Suite")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Veritabanı bağlantı bilgilerini esnek şekilde oku
SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("KRİTİK HATA: Supabase bağlantı bilgileri bulunamadı! .env dosyasını kontrol edin.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# LLM Yapılandırması
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
LLM_API_KEY = os.getenv("LLM_API_KEY") or os.getenv("DEEPINFRA_API_KEY") or "your_deepinfra_key_here"
LLM_MODEL_NAME = "meta-llama/Llama-3.3-70B-Instruct"

llm_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY, timeout=45.0)

# MODELLER
class VerificationRequest(BaseModel):
    text: str

class VerificationResponse(BaseModel):
    message: str
    verdict: str
    confidence_score: float
    xai_explanation: str
    similar_news: List[dict]
    intent: str
    category: str
    findings: List[str]

class ProfileUpdate(BaseModel):
    full_name: Optional[str]
    avatar_url: Optional[str]
    bio: Optional[str]

# ARKA PLAN GÖREVİ: Veritabanı Kayıtları
async def save_persistence_background(result: dict, request_text: str):
    try:
        import hashlib
        # 1. Fact Check Geçmişi
        target_news_id = result["similar_news"][0].get("id") if result.get("similar_news") and isinstance(result["similar_news"][0].get("id"), int) else None
        if result.get("intent") != "chat":
            supabase.table("fact_checks").insert({
                "claim": request_text, "fact_score": float(result["confidence_score"]), 
                "explanation": result["xai_explanation"], "model_used": LLM_MODEL_NAME, 
                "news_id": target_news_id, "checked_at": datetime.now().isoformat(),
            }).execute()

        # 2. Canlı Haberlerin Organik Kaydı
        live_items = [item for item in result.get("similar_news", []) if item.get("is_live")]
        for item in live_items:
            if item.get("url"):
                try:
                    url_hash = hashlib.md5(item["url"].encode()).hexdigest()
                    existing = supabase.table("news").select("id").eq("content_hash", url_hash).execute()
                    if not existing.data:
                        cat = result.get("category", "gundem").lower()
                        pub_date = item.get("published_at", "")
                        if not pub_date or len(pub_date) < 10: pub_date = datetime.now().isoformat()
                        supabase.table("news").insert({
                            "source_id": 1, "title": item["title"], "content": item["content"][:1000],
                            "published_at": pub_date, "url": item["url"], "category": cat, "content_hash": url_hash
                        }).execute()
                except: pass
    except Exception as e: print(f"Background Save Error: {e}")

# ENDPOINTLER
@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest, background_tasks: BackgroundTasks):
    try:
        result = await verification_service.process_verification(request.text, supabase)
        # Kayıt işlemlerini arka plana at
        background_tasks.add_task(save_persistence_background, result, request.text)
        return {"message": "Verification completed", **result}
    except Exception as e:
        print(f"Verify Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/explore")
async def get_explore_news(category: str = "HEPSİ", search: str = None):
    try:
        query = supabase.table("news").select("*")
        if category != "HEPSİ":
            query = query.ilike("category", f"%{category.lower()}%")
        if search:
            query = query.ilike("title", f"%{search}%")
        res = query.order("published_at", desc=True).limit(40).execute()
        return res.data
    except: return []

@app.get("/profile/{user_id}")
async def get_profile(user_id: str):
    res = supabase.table("profiles").select("*").eq("id", user_id).single().execute()
    return res.data

@app.put("/profile/{user_id}")
async def update_profile(user_id: str, profile: ProfileUpdate):
    update_data = {k: v for k, v in profile.dict().items() if v is not None}
    res = supabase.table("profiles").update(update_data).eq("id", user_id).execute()
    return res.data

@app.get("/stats/global")
async def get_global_stats():
    checks = supabase.table("fact_checks").select("id", count="exact").execute()
    users = supabase.table("profiles").select("id", count="exact").execute()
    news = supabase.table("news").select("id", count="exact").execute()
    return {
        "totalVerifications": checks.count or 0,
        "totalUsers": users.count or 0,
        "totalNews": news.count or 0
    }

@app.get("/")
async def root():
    return {"status": "online", "engine": "DeepSeek-V4 Pro & Flash Hybrid (v4.0.1)"}
