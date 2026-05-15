"""
NEWS SCRAPER MODÜLÜ (DATA COLLECTION)
------------------------------------
Bu dosya, sistemin "yakıt ikmal birimi"dir.
Neden Var?: Yapay zekanın doğrulama yapabilmesi için elinde bir veri havuzu olmalıdır. Bu dosya, haber ajanslarından (Hürriyet, TRT vb.) RSS kanalları üzerinden sürekli taze haber çeker.
Nereyle Bağlantılı?: app/embedding.py (haberleri kategorize etmek için kullanır) ve app/db.py (haberleri veritabanına kaydeder).
"""
import sys
import os

# Import yollarını düzelt (ModuleNotFoundError hatasını önler)
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import feedparser
from datetime import datetime
import hashlib
import re
import html
from urllib.parse import urlparse
import time
import numpy as np
from app.embedding import model as embedding_model
from app.db import supabase

# Sistemin desteklediği ana kategoriler listesi
STANDARD_CATEGORIES = [
    'ekonomi', 'politika', 'spor', 'teknoloji', 'saglik', 'dunya',
    'gundem', 'yasam', 'kultur', 'sanat', 'egitim', 'genel'
]

# Kategori tayini için yapay zekanın kullanacağı "anahtar cümleler"
# Bu cümlelerin vektörleri ile haberlerin vektörleri karşılaştırılır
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

# Kategori açıklamalarını uygulama başlarken vektöre çevirip belleğe alır (hız için)
CATEGORY_EMBEDDINGS = {}
print("Kategori embedding'leri yükleniyor...")
for cat, description in CATEGORY_DESCRIPTIONS.items():
    CATEGORY_EMBEDDINGS[cat] = embedding_model.encode(description, convert_to_numpy=True)
print("Kategori embedding'leri yüklendi.")


def get_category_from_entry(title, content, source_categories):
    """
    Haberi en uygun kategoriye atar.
    Neden?: Haber siteleri bazen haberin kategorisini yanlış gönderir veya hiç göndermez.
    Bağlantı: app/embedding.py içindeki yapay zeka modelini kullanır.
    """
    combined_text = f"{title} {content}".strip()
    if not combined_text:
        return "genel"

    # Haberin içeriğinden bir anlam vektörü üretir
    news_embedding = embedding_model.encode(combined_text, convert_to_numpy=True)

    max_sim = -1.0
    best_cat = "genel"
    # Haberin vektörünü, 12 ana kategorinin vektörleriyle karşılaştırır (Cosine Similarity)
    for cat, cat_emb in CATEGORY_EMBEDDINGS.items():
        sim = np.dot(news_embedding, cat_emb) / (np.linalg.norm(news_embedding) * np.linalg.norm(cat_emb))
        if sim > max_sim:
            max_sim = sim
            best_cat = cat

    # Eğer benzerlik çok düşükse (karışık bir haber) varsayılan kategorilere döner
    if max_sim < 0.1:
        if source_categories and len(source_categories) > 0 and source_categories[0] in STANDARD_CATEGORIES:
            return source_categories[0]
        return "genel"

    return best_cat


def create_content_hash(title, content):
    """Haber içeriğinden benzersiz bir parmak izi (MD5) oluşturur; aynı haberin tekrar eklenmesini önler."""
    combined_text = (title or "") + (content or "")
    return hashlib.md5(combined_text.encode("utf-8")).hexdigest()


def clean_html(raw_html):
    """RSS'den gelen kirli HTML etiketlerini temizler; geriye sadece saf metin bırakır."""
    if not raw_html:
        return ""
    decoded = html.unescape(raw_html)
    without_tags = re.sub(r"<[^>]+>", " ", decoded)
    cleaned = re.sub(r"\s+", " ", without_tags).strip()
    return cleaned


def get_or_create_source(name, base_url=None, rss_url=None, categories=None, scraper_type=None):
    """Veritabanında haber kaynağı yoksa oluşturur, varsa mevcut ID'yi döndürür."""
    try:
        # Önce isim veya RSS linkiyle kontrol et
        query = supabase.table("sources").select("*").or_(f'name.eq."{name}",rss_url.eq."{rss_url}"').execute()
        
        if query.data and len(query.data) > 0:
            return query.data[0]["id"]
        
        new_source = {
            "name": name, 
            "url": base_url, 
            "rss_url": rss_url, 
            "categories": categories, 
            "scraper_type": scraper_type or "RSS"
        }
        
        # Insert dene, hata alırsan (çakışma gibi) sessizce geç
        insert_result = supabase.table("sources").insert(new_source).execute()
        return insert_result.data[0]["id"] if insert_result.data else None
    except Exception as e:
        # Eğer id çakışması varsa, tekrar sorgula (belki o arada eklendi)
        res = supabase.table("sources").select("id").eq("name", name).execute()
        if res.data:
            return res.data[0]["id"]
        print(f"Kaynak oluşturma uyarısı (id çakışması olabilir): {name}")
        return None


def extract_entry_content(entry):
    """RSS verisindeki farklı alanlardan (content, summary, description) en zengin metni bulup çıkarır."""
    content = ""
    if "content" in entry and entry.content:
        content = entry.content[0].get("value", "")
    elif "content:encoded" in entry:
        content = entry.get("content:encoded", "")
    else:
        content = entry.get("summary", entry.get("description", ""))
    return clean_html(content)


def extract_image_url(entry, entry_link=None):
    """
    RSS içinde görsel bulamazsa doğrudan haberin linkine gidip 
    OpenGraph (og:image) etiketinden orijinal görseli çeker.
    """
    # 1. RSS içindeki hazır alanları kontrol et
    if hasattr(entry, "media_content") and entry.media_content:
        return entry.media_content[0].get("url")
    if hasattr(entry, "enclosures") and entry.enclosures:
        for enc in entry.enclosures:
            if enc.get("type", "").startswith("image/"):
                return enc.get("href")

    # 2. Eğer link varsa, haberin sitesine gidip "og:image" ara
    if entry_link:
        try:
            import requests
            # Bot gibi görünmemek için User-Agent ekliyoruz
            headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'}
            response = requests.get(entry_link, headers=headers, timeout=5)
            if response.status_code == 200:
                html_content = response.text
                # OpenGraph image etiketini bul
                og_match = re.search(r'<meta [^>]*property="og:image" [^>]*content="([^"]+)"', html_content)
                if not og_match:
                    og_match = re.search(r'<meta [^>]*content="([^"]+)" [^>]*property="og:image"', html_content)
                
                if og_match:
                    return og_match.group(1)
        except:
            pass

    # 3. Son çare: İçerik içindeki ilk img etiketi
    raw_text = getattr(entry, "summary", "") + str(getattr(entry, "content", [{}])[0].get("value", ""))
    img_match = re.search(r'<img [^>]*src="([^"]+)"', raw_text)
    if img_match:
        return img_match.group(1)

    return None


def save_news(source_id, title, content, published, url, category, image_url=None):
    """
    Haberi veritabanındaki 'news' tablosuna kaydeder.
    Neden?: Daha sonra hızlı arama yapabilmek için haberleri saklamalıyız.
    Bağlantı: app/db.py üzerinden Supabase'e yazar.
    """
    content_hash = create_content_hash(title, content)
    
    # Mükerrer kayıt kontrolü
    existing = supabase.table("news").select("id").eq("content_hash", content_hash).limit(1).execute()
    if existing.data:
        return False
    
    # Haber metnini vektöre çevir (Semantik arama için kritik!)
    combined_text = f"{title} {content[:1000]}"
    embedding = embedding_model.encode(combined_text, convert_to_numpy=True).tolist()
    
    news_data = {
        "source_id": source_id,
        "title": title,
        "content": content[:5000], # Çok uzun içerikleri kırpar
        "published_at": published.isoformat() if isinstance(published, datetime) else published,
        "url": url,
        "category": category,
        "content_hash": content_hash,
        "image_url": image_url,
        "content_embedding": embedding
    }
    
    try:
        supabase.table("news").insert(news_data).execute()
        return True
    except Exception as e:
        print(f"Hata: {e}")
        return False


def fetch_news():
    """
    ANA GÖREV: Tüm kaynakları tek tek tarar ve yeni haberleri toplar.
    Bağlantı: main.py başlatıldığında bu fonksiyon belirli aralıklarla çalışabilir.
    """
    # Yerli ve Milli Küresel Haber Akışı (Tamamı Türkçe)
    global_sources = [
        {"name": "AA Dünya", "rss_url": "https://www.aa.com.tr/tr/rss/default?cat=dunya", "base_url": "https://www.aa.com.tr", "categories": ["dunya"]},
        {"name": "TRT Dünya", "rss_url": "https://www.trthaber.com/dunya_articles.rss", "base_url": "https://www.trthaber.com", "categories": ["dunya"]},
        {"name": "Hürriyet Dünya", "rss_url": "https://www.hurriyet.com.tr/rss/dunya", "base_url": "https://www.hurriyet.com.tr", "categories": ["dunya"]},
        {"name": "AA Teknoloji", "rss_url": "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji", "base_url": "https://www.aa.com.tr", "categories": ["teknoloji"]},
        {"name": "TRT Ekonomi", "rss_url": "https://www.trthaber.com/ekonomi_articles.rss", "base_url": "https://www.trthaber.com", "categories": ["ekonomi"]}
    ]
    
    for g_source in global_sources:
        get_or_create_source(
            g_source["name"], 
            base_url=g_source["base_url"], 
            rss_url=g_source["rss_url"], 
            categories=g_source["categories"],
            scraper_type="RSS"
        )

    sources_result = supabase.table("sources").select("*").execute()
    if not sources_result.data: return
    
    for source in sources_result.data:
        print(f"Taranıyor: {source['name']}")
        feed = feedparser.parse(source['rss_url'])
        
        for entry in feed.entries[:50]: # Kaynak başına son 20 haber
            title = entry.get("title", "").strip()
            content = extract_entry_content(entry)
            if not title or not content: continue
            
            published = datetime.now() # Varsayılan tarih
            category = get_category_from_entry(title, content, source.get("categories"))
            
            save_news(source["id"], title, content, published, entry.get("link"), category, extract_image_url(entry, entry.get("link")))

if __name__ == "__main__":
    fetch_news()