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

from datetime import datetime, timedelta
import re

load_dotenv()

SERPER_API_KEY = os.getenv("SERPER_API_KEY")
SERPER_NEWS_URL = "https://google.serper.dev/news"
SERPER_SEARCH_URL = "https://google.serper.dev/search"

def parse_relative_date(date_str: str) -> str:
    if not date_str: return ""
    now = datetime.now()
    s = date_str.lower().strip()
    
    # Try to parse ISO format first
    try:
        return datetime.fromisoformat(s.replace('z', '+00:00')).isoformat()
    except: pass

    # Handle Turkish Month Names
    months = {
        'ocak': 1, 'şubat': 2, 'mart': 3, 'nisan': 4, 'mayıs': 5, 'haziran': 6,
        'temmuz': 7, 'ağustos': 8, 'eylül': 9, 'ekim': 10, 'kasım': 11, 'aralık': 12
    }
    for m_name, m_val in months.items():
        if m_name in s:
            day_match = re.search(r'(\d+)', s)
            day = int(day_match.group(1)) if day_match else 1
            year = now.year # Assume current year if not specified
            try:
                return datetime(year, m_val, day).isoformat()
            except: pass

    # Handle relative dates (English & Turkish)
    val_match = re.search(r'(\d+)', s)
    if not val_match: return ""
    val = int(val_match.group(1))
    
    if any(x in s for x in ['minute', 'dakika', 'dk', 'min']):
        return (now - timedelta(minutes=val)).isoformat()
    if any(x in s for x in ['hour', 'saat', 'sa', 'hr']):
        return (now - timedelta(hours=val)).isoformat()
    if any(x in s for x in ['day', 'gün', 'gn']):
        return (now - timedelta(days=val)).isoformat()
    if any(x in s for x in ['week', 'hafta', 'hf']):
        return (now - timedelta(weeks=val)).isoformat()
    if any(x in s for x in ['month', 'ay']):
        return (now - timedelta(days=val*30)).isoformat()
    
    return ""

def extract_og_image(url: str) -> str:
    """Haber linkine gidip og:image etiketini hızlıca bulmaya çalışır."""
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'}
        # Sadece ilk 5000 byte'ı çekmek yeterli (header'lar burada olur)
        with requests.get(url, headers=headers, timeout=2, stream=True) as r:
            if r.status_code != 200: return None
            chunk = r.raw.read(10000).decode('utf-8', errors='ignore')
            # og:image bul
            match = re.search(r'property="og:image"\s+content="([^"]+)"', chunk)
            if not match:
                match = re.search(r'content="([^"]+)"\s+property="og:image"', chunk)
            if match:
                return match.group(1)
    except:
        pass
    return None

def search_realtime_news(query: str, limit: int = 5, search_type: str = "news") -> List[Dict[str, Any]]:
    """
    Serper.dev API kullanarak arama yapar. 
    search_type: "news" (Haberler) veya "search" (Genel Web) olabilir.
    """
    if not SERPER_API_KEY:
        print("Warning: SERPER_API_KEY not found in environment variables.")
        return []

    url = SERPER_NEWS_URL if search_type == "news" else SERPER_SEARCH_URL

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
        response = requests.request("POST", url, headers=headers, data=payload)
        response.raise_for_status()
        data = response.json()
        
        results = []
        items = data.get("news", []) if search_type == "news" else data.get("organic", [])
        
        for item in items:
            raw_date = item.get("date", "")
            img_url = item.get("imageUrl") or item.get("thumbnail")
            link = item.get("link", "")
            
            # Resim çekme işlemini hız için devre dışı bırakıyoruz (Yavaşlığın ana sebebi)
            # if not img_url and link:
            #     img_url = extract_og_image(link)

            results.append({
                "id": f"live_{str(link)[:20]}", 
                "title": item.get("title", ""),
                "url": link,
                "content": item.get("snippet", ""),
                "category": "Live Web" if search_type == "search" else "Live News",
                "published_at": parse_relative_date(raw_date),
                "source_id": item.get("source", "Web Source"),
                "is_live": True,
                "image_url": img_url
            })
            
        return results
    except Exception as e:
        print(f"Serper Search Error ({search_type}): {e}")
        return []
