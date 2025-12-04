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
from app.embedding import model as embedding_model # Embedding modelini import ediyoruz
import numpy as np # Embedding karşılaştırması için

# app.db'den supabase istemcisini import etme satırını kaldırıyoruz,
# çünkü istemciyi fonksiyonlara parametre olarak geçireceğiz.
# from app.db import supabase # Bu satır kaldırıldı


# load_dotenv()
# 
# SUPABASE_URL = os.getenv("SUPABASE_URL")
# SUPABASE_KEY = os.getenv("SUPABASE_KEY")
# 
# if not SUPABASE_URL or not SUPABASE_KEY:
#     raise SystemExit("SUPABASE_URL veya SUPABASE_KEY bulunamadi")
# 
# supabase = create_client(SUPABASE_URL, SUPABASE_KEY) # Bu satırlar kaldırıldı


# Standart kategori listesi
STANDARD_CATEGORIES = [
    'ekonomi', 'politika', 'spor', 'teknoloji', 'saglik', 'dunya',
    'gundem', 'yasam', 'kultur', 'sanat', 'egitim', 'genel'
]

# Kategori isimlerine ek olarak daha açıklayıcı metinler kullan
CATEGORY_DESCRIPTIONS = {
    'ekonomi': 'ekonomi, finans, piyasalar, borsa, yatırım, enflasyon, faiz, döviz kurları, şirket haberleri',
    'politika': 'politika, siyaset, seçimler, hükümet, parlamento, partiler, dış ilişkiler, diplomasi, kanunlar',
    'spor': 'spor, futbol, basketbol, voleybol, tenis, sporcu haberleri, maç sonuçları, transferler, olimpiyatlar',
    'teknoloji': 'teknoloji, bilim, uzay, internet, yazılım, donanım, yapay zeka, inovasyon, dijital gelişmeler',
    'saglik': 'sağlık, tıp, hastalıklar, tedavi, ilaç, beslenme, diyet, spor, wellness, yaşam tarzı',
    'dunya': 'dünya, uluslararası ilişkiler, dış haberler, küresel olaylar, savaş, barış, ülkeler, kıtalar',
    'gundem': 'gündem, güncel olaylar, toplumsal gelişmeler, önemli haberler, genel kamuoyu konuları, suç, adliye, doğal afetler, kazalar',
    'yasam': 'yaşam, kültür, sanat, magazin, insan hikayeleri, çevre, gezi, hobi, evcil hayvanlar, kişisel gelişim',
    'kultur': 'kültür, sanat, edebiyat, müzik, sinema, tiyatro, sergi, konser, tarihi eserler, antropoloji',
    'sanat': 'sanat, resim, heykel, mimari, müzik, sinema, tiyatro, dans, görsel sanatlar',
    'egitim': 'eğitim, okul, üniversite, öğrenci, öğretmen, ders, sınav, pedagoji, bilimsel araştırmalar, okul öncesi eğitim',
    'genel': 'genel, çeşitli konular, bilinmeyenler, ilginç bilgiler, her şeyden biraz, farklı bakış açıları'
}

# Kategori embedding'lerini hesapla
CATEGORY_EMBEDDINGS = {}
print("Kategori embedding'leri yükleniyor...")
for cat, description in CATEGORY_DESCRIPTIONS.items():
    CATEGORY_EMBEDDINGS[cat] = embedding_model.encode(description, convert_to_numpy=True)
print("Kategori embedding'leri yüklendi.")


def get_category_from_entry(title, content, source_categories):
    """Haber metninin embedding'ini kullanarak veya source'tan kategori belirle"""
    
    # Haber metni embedding'ini oluştur
    combined_text = f"{title} {content}"
    if not combined_text.strip():
        # Eğer başlık ve içerik boşsa, doğrudan kaynak kategorilerine veya varsayılan genele git
        if source_categories and len(source_categories) > 0 and source_categories[0] in STANDARD_CATEGORIES:
            return source_categories[0]
        return "genel"

    news_embedding = embedding_model.encode(combined_text, convert_to_numpy=True)

    # Kategori embedding'leri ile benzerliği hesapla
    max_similarity = -1
    best_category = "genel"

    for cat, cat_embedding in CATEGORY_EMBEDDINGS.items():
        # Kosinüs benzerliği hesapla (numpy dot product ve norm kullanarak)
        similarity = np.dot(news_embedding, cat_embedding) / (np.linalg.norm(news_embedding) * np.linalg.norm(cat_embedding))
        
        if similarity > max_similarity:
            max_similarity = similarity
            best_category = cat
    
    # Eğer en iyi benzerlik belirli bir eşiğin altındaysa, kaynak kategorilerine veya varsayılan genele dön
    # Eşik değeri deneysel olarak belirlenmeli
    if max_similarity < 0.1: # Eşik değeri 0.3'ten 0.1'e düşürüldü
        if source_categories and len(source_categories) > 0 and source_categories[0] in STANDARD_CATEGORIES:
            return source_categories[0]
        return "genel"

    return best_category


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


def get_or_create_source(supabase_client, name, base_url=None, rss_url=None, categories=None, scraper_type=None):
    result = supabase_client.table("sources").select("*").eq("name", name).limit(1).execute()
    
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
            supabase_client.table("sources").update(updates).eq("id", source_id).execute()
        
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
        
        insert_result = supabase_client.table("sources").insert(new_source).execute()
        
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


def save_news(supabase_client, source_id, title, content, published, url, category, image_url=None):
    content_hash = create_content_hash(title, content)

    existing_by_hash = supabase_client.table("news").select("id").eq("content_hash", content_hash).limit(1).execute()
    if existing_by_hash.data and len(existing_by_hash.data) > 0:
        print(f"  Atlandi (duplicate icerik): {title[:70]}")
        return False
    
    if url:
        existing_by_url = supabase_client.table("news").select("id").eq("url", url).limit(1).execute()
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
        result = supabase_client.table("news").insert(news_data).execute()
        
        if result.data and len(result.data) > 0:
            return True
        else:
            print(f"  Kayit basarisiz: {title[:50]}")
            return False
            
    except Exception as e:
        print(f"  Veritabani hatasi: {e}")
        return False


def fetch_news(supabase_client):
    print("\n" + "="*60)
    print("HABER TOPLAMA SISTEMI")
    print("="*60 + "\n")
    
    saved_count = 0
    skipped_count = 0
    category_stats = {}
    
    print("Kaynaklar cekiliyor...")
    sources_result = supabase_client.table("sources").select("*").execute()
    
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
            category = get_category_from_entry(title, content, categories)
            
            is_saved = save_news(
                supabase_client=supabase_client,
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
    # __main__ içinde çalıştırıldığında, supabase istemcisini oluşturur ve fetch_news'e iletir
    from supabase import create_client
    from dotenv import load_dotenv
    import os

    load_dotenv()
    SUPABASE_URL = os.getenv("SUPABASE_URL")
    SUPABASE_KEY = os.getenv("SUPABASE_KEY")
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise SystemExit("SUPABASE_URL veya SUPABASE_KEY bulunamadi")
    supabase_client_main = create_client(SUPABASE_URL, SUPABASE_KEY)
    fetch_news(supabase_client_main)