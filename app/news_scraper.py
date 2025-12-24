# news_scraper.py
# Veritabanındaki kaynaklardan RSS okur ve haberleri kaydeder

import feedparser
from supabase import create_client
from dotenv import load_dotenv
import os
from datetime import datetime
import hashlib
import re
import html
from urllib.parse import urlparse
import time

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise SystemExit("SUPABASE_URL veya SUPABASE_KEY bulunamadi")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


# Kategori standartizasyon mapping'i
CATEGORY_MAP = {
    # Türkçe
    'ekonomi': 'ekonomi',
    'politika': 'politika',
    'spor': 'spor',
    'teknoloji': 'teknoloji',
    'saglik': 'saglik',
    'dunya': 'dunya',
    'gundem': 'gundem',
    'yasam': 'yasam',
    'kultur': 'kultur',
    'sanat': 'sanat',
    'egitim': 'egitim',
    
    # İngilizce -> Türkçe
    'economy': 'ekonomi',
    'business': 'ekonomi',
    'finance': 'ekonomi',
    'politics': 'politika',
    'sports': 'spor',
    'tech': 'teknoloji',
    'technology': 'teknoloji',
    'health': 'saglik',
    'world': 'dunya',
    'international': 'dunya',
    'news': 'gundem',
    'lifestyle': 'yasam',
    'culture': 'kultur',
    'art': 'sanat',
    'education': 'egitim',
    
    # Yaygın varyasyonlar
    'econ': 'ekonomi',
    'finans': 'ekonomi',
    'futbol': 'spor',
    'football': 'spor',
    'soccer': 'spor',
    'bilim': 'teknoloji',
    'science': 'teknoloji',
    'magazin': 'yasam',
    'entertainment': 'yasam',
}


def normalize_category(raw_category):
    """Kategorileri standartlaştır"""
    if not raw_category:
        return None
    
    clean = raw_category.lower().strip()
    
    # Slash veya tire içeriyorsa ilk kısmı al (örn: "ekonomi/finans" -> "ekonomi")
    if '/' in clean:
        clean = clean.split('/')[0].strip()
    if '-' in clean:
        clean = clean.split('-')[0].strip()
    
    return CATEGORY_MAP.get(clean, None)


def get_category_from_entry(entry, source_categories):
    """RSS entry'den veya source'tan kategori belirle"""
    
    # 1. Önce RSS'in kendi kategori etiketlerine bak
    if hasattr(entry, 'tags') and entry.tags:
        for tag in entry.tags:
            term = tag.get('term', '') or tag.get('label', '')
            if term:
                normalized = normalize_category(term)
                if normalized:
                    return normalized
    
    # 2. Bazı RSS'ler category alanını doğrudan içerir
    if 'category' in entry:
        category = entry.get('category', '')
        if category:
            normalized = normalize_category(category)
            if normalized:
                return normalized
    
    # 3. Bazı RSS'ler categories (çoğul) içerir
    if 'categories' in entry and entry.categories:
        for cat in entry.categories:
            if isinstance(cat, tuple):
                term = cat[0] if cat else ''
            elif isinstance(cat, dict):
                term = cat.get('term', '') or cat.get('label', '')
            else:
                term = str(cat)
            
            if term:
                normalized = normalize_category(term)
                if normalized:
                    return normalized
    
    # 4. RSS'te kategori yoksa, source'un kategorisini kullan
    if source_categories and len(source_categories) > 0:
        return source_categories[0]
    
    # 5. Hiçbiri yoksa varsayılan
    return "genel"


def create_content_hash(title, content):
    # (duplicate kontrolu icin)
    combined_text = (title or "") + (content or "")
    return hashlib.md5(combined_text.encode("utf-8")).hexdigest()


def clean_html(raw_html):
    if not raw_html:
        return ""
    
    decoded = html.unescape(raw_html)
    without_tags = re.sub(r"<[^>]+>", " ", decoded)
    cleaned = re.sub(r"\s+", " ", without_tags).strip()
    
    return cleaned


def get_or_create_source(name, base_url=None, rss_url=None, categories=None, scraper_type=None):
    result = supabase.table("sources").select("*").eq("name", name).limit(1).execute()
    
    if result.data and len(result.data) > 0:
        source = result.data[0]
        source_id = source["id"]
        
        updates = {}
        
        if base_url and not source.get("url"):
            updates["url"] = base_url
            
        if rss_url and not source.get("rss_url"):
            updates["rss_url"] = rss_url
            if not base_url and not source.get("url"):
                try:
                    parsed = urlparse(rss_url)
                    updates["url"] = f"{parsed.scheme}://{parsed.netloc}"
                except:
                    pass
        
        if categories and not source.get("categories"):
            updates["categories"] = categories
            
        if scraper_type and not source.get("scraper_type"):
            updates["scraper_type"] = scraper_type
        
        if updates:
            supabase.table("sources").update(updates).eq("id", source_id).execute()
        
        return source_id
    
    else:

        new_source = {"name": name}
        
        if base_url:
            new_source["url"] = base_url
        if rss_url:
            new_source["rss_url"] = rss_url
        if categories:
            new_source["categories"] = categories
        if scraper_type:
            new_source["scraper_type"] = scraper_type
        
        insert_result = supabase.table("sources").insert(new_source).execute()
        
        if insert_result.data and len(insert_result.data) > 0:
            return insert_result.data[0]["id"]
        
        raise RuntimeError(f"Kaynak eklenemedi: {name}")


def extract_entry_content(entry):
    content = ""
    
    if "content" in entry and entry.content:
        try:
            content = entry.content[0].get("value", "")
        except:
            pass
    
    if not content and "content:encoded" in entry:
        content = entry.get("content:encoded", "")
    
    if not content:
        content = entry.get("summary", entry.get("description", ""))
    
    return clean_html(content)


def extract_image_url(entry):
    if hasattr(entry, "media_content") and entry.media_content:
        try:
            return entry.media_content[0].get("url")
        except:
            pass
    
    if hasattr(entry, "media_thumbnail") and entry.media_thumbnail:
        try:
            return entry.media_thumbnail[0].get("url")
        except:
            pass
    
    if hasattr(entry, "enclosures") and entry.enclosures:
        try:
            enclosure = entry.enclosures[0]
            return enclosure.get("href") or enclosure.get("url")
        except:
            pass
    
    if "image" in entry:
        try:
            img = entry.get("image")
            if isinstance(img, dict):
                return img.get("href") or img.get("url")
        except:
            pass
    
    return None


def save_news(source_id, title, content, published, url, category, image_url=None):
    content_hash = create_content_hash(title, content)
    

    existing_by_hash = supabase.table("news").select("id").eq("content_hash", content_hash).limit(1).execute()
    if existing_by_hash.data and len(existing_by_hash.data) > 0:
        print(f"  Atlandi (duplicate icerik): {title[:70]}")
        return False
    

    if url:
        existing_by_url = supabase.table("news").select("id").eq("url", url).limit(1).execute()
        if existing_by_url.data and len(existing_by_url.data) > 0:
            print(f"  Atlandi (duplicate URL): {title[:70]}")
            return False
    
    news_data = {
        "source_id": source_id,
        "title": title,
        "content": content[:5000],
        "published_at": published.isoformat() if isinstance(published, datetime) else published,
        "url": url,
        "category": category,
        "content_hash": content_hash
    }
    
    if image_url:
        news_data["image_url"] = image_url
    
    try:
        result = supabase.table("news").insert(news_data).execute()
        
        if result.data and len(result.data) > 0:
            return True
        else:
            print(f"  Kayit basarisiz: {title[:50]}")
            return False
            
    except Exception as e:
        print(f"  Veritabani hatasi: {e}")
        return False


def fetch_news():
    print("\n" + "="*60)
    print("HABER TOPLAMA SISTEMI")
    print("="*60 + "\n")
    
    saved_count = 0
    skipped_count = 0
    category_stats = {}
    
    print("Kaynaklar cekiliyor...")
    sources_result = supabase.table("sources").select("*").execute()
    
    if not sources_result.data:
        print("Hata: Veritabaninda kaynak bulunamadi")
        return
    
    sources = sources_result.data
    print(f"{len(sources)} kaynak bulundu\n")
    
    for source in sources:
        source_id = source["id"]
        source_name = source["name"]
        rss_url = source.get("rss_url")
        base_url = source.get("url")
        categories = source.get("categories") or []
        
        if not rss_url:
            print(f"{source_name}: RSS URL bulunamadi, atlaniyor\n")
            continue
        
        print(f"Kaynak: {source_name}")
        print(f"URL: {rss_url}")
        
        feed = None
        
        for attempt in range(3):
            try:
                feed = feedparser.parse(rss_url)
                
                if feed.bozo == 0:
                    break
                else:
                    print(f"  Okuma hatasi (deneme {attempt + 1}/3)")
                    
            except Exception as e:
                print(f"  Hata (deneme {attempt + 1}/3): {str(e)[:50]}")
            
            time.sleep(1)
        
        if feed is None or feed.bozo != 0:
            print(f"  3 denemede de okunamadi, atlaniyor\n")
            continue
        
        entries = feed.entries[:40] if hasattr(feed, "entries") else []
        
        if not entries:
            print(f"  Haber bulunamadi\n")
            continue
        
        print(f"  {len(entries)} haber bulundu, isleniyor...")
        
        for entry in entries:
            title = entry.get("title", "").strip()
            if not title:
                continue
            
            content = extract_entry_content(entry)
            if not content or len(content) < 30:
                continue
            
            published = datetime.now()
            if hasattr(entry, "published_parsed") and entry.published_parsed:
                try:
                    published = datetime(*entry.published_parsed[:6])
                except:
                    pass
            
            news_url = entry.get("link", "") or entry.get("id", "")
            image_url = extract_image_url(entry)
            
            # RSS'ten kategori al (yeni mantık)
            category = get_category_from_entry(entry, categories)
            
            is_saved = save_news(
                source_id=source_id,
                title=title,
                content=content,
                published=published,
                url=news_url,
                category=category,
                image_url=image_url
            )
            
            if is_saved:
                saved_count += 1
                category_stats[category] = category_stats.get(category, 0) + 1
                print(f"  ✓ Kaydedildi [{category}]: {title[:60]}")
            else:
                skipped_count += 1
        
        print()
    
    print("="*60)
    print("OZET")
    print("="*60)
    print(f"Kaydedilen: {saved_count}")
    print(f"Atlanan: {skipped_count}")
    print(f"Toplam: {saved_count + skipped_count}")
    print("\nKategorilere Göre Dağılım:")
    for cat, count in sorted(category_stats.items(), key=lambda x: x[1], reverse=True):
        print(f"  {cat}: {count}")
    print("="*60 + "\n")


if __name__ == "__main__":
    fetch_news()