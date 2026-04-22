"""
SEARCH PROVIDER MODÜLÜ (REAL-TIME SEARCH)
----------------------------------------
Bu dosya, Serper.dev API kullanarak Google News üzerinde canlı arama yapar.
Veritabanında bulunmayan güncel haberleri internetten çekerek 
doğrulama sürecine (RAG) dahil eder.
"""
import os
import requests
import json
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()

SERPER_API_KEY = os.getenv("SERPER_API_KEY")
SERPER_URL = "https://google.serper.dev/news"

def search_realtime_news(query: str, limit: int = 5) -> List[Dict[str, Any]]:
    """
    Serper.dev API kullanarak Google News üzerinden canlı arama yapar.
    """
    if not SERPER_API_KEY:
        print("Warning: SERPER_API_KEY not found in environment variables.")
        return []

    payload = json.dumps({
        "q": query,
        "gl": "tr",
        "hl": "tr",
        "num": limit
    })
    headers = {
        'X-API-KEY': SERPER_API_KEY,
        'Content-Type': 'application/json'
    }

    try:
        response = requests.request("POST", SERPER_URL, headers=headers, data=payload)
        response.raise_for_status()
        data = response.json()
        
        results = []
        news_items = data.get("news", [])
        
        for item in news_items:
            results.append({
                "id": f"live_{item.get('link')[:20]}", 
                "title": item.get("title", ""),
                "url": item.get("link", ""),
                "content": item.get("snippet", ""),
                "category": "Live Web",
                "published_at": item.get("date", ""),
                "source_id": item.get("source", "Unknown"),
                "is_live": True
            })
            
        return results
    except Exception as e:
        print(f"Serper Search Error: {e}")
        return []
