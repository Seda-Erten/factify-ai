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
import requests
import json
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




def get_category_from_entry(title, content, source_categories):
    """
    Haberi en uygun kategoriye atar.
    Neden?: Haber siteleri bazen haberin kategorisini yanlış gönderir veya hiç göndermez.
    Bağlantı: app/embedding.py içindeki yapay zeka modelini kullanır.
    """
    # 1. RSS'ten Gelen Kategori Önceliği (Kesinlik daha yüksektir)
    if source_categories:
        for cat in source_categories:
            cat_lower = cat.lower().strip()
            # Doğrudan eşleşme
            if cat_lower in STANDARD_CATEGORIES:
                return cat_lower
            
            # Alt kategorileri ana kategorilere bağlama
            if any(x in cat_lower for x in ['piyasa', 'borsa', 'döviz', 'altın', 'faiz']): return 'ekonomi'
            if any(x in cat_lower for x in ['futbol', 'basketbol', 'lig']): return 'spor'
            if any(x in cat_lower for x in ['teknoloji', 'yapay zeka', 'yazılım', 'donanım']): return 'teknoloji'
            if any(x in cat_lower for x in ['sağlık', 'tıp', 'hastalık', 'tedavi']): return 'saglik'
            if any(x in cat_lower for x in ['dünya', 'abd', 'avrupa', 'orta doğu', 'küresel']): return 'dunya'
            if any(x in cat_lower for x in ['siyaset', 'hükümet', 'meclis']): return 'politika'

    # 2. Metin İçi Kesin Eşleşme (Strong Keyword Match)
    # Vektör modeli (embedding) spesifik Türkçe isimleri (Fenerbahçe vb.) bazen yanlış gruplayabiliyor.
    # Bu yüzden çok belirgin kelimelerde doğrudan kategori ataması yapıyoruz.
    combined_lower = f"{title} {content}".lower()
    
    def has_keyword(keywords):
        for k in keywords:
            if re.search(r'\b' + re.escape(k) + r'\b', combined_lower):
                return True
        return False

    if has_keyword(["fenerbahçe", "galatasaray", "beşiktaş", "trabzonspor", "süper lig", "şampiyonlar ligi", "derbi", "tff"]):
        return "spor"
    if has_keyword(["merkez bankası", "enflasyon", "faiz kararı", "tüik", "borsa istanbul", "kripto para"]):
        return "ekonomi"
    if has_keyword(["tbmm", "milletvekili", "chp", "ak parti", "mhp", "iyi parti", "seçim", "cumhurbaşkanı"]):
        return "politika"
    if has_keyword(["kaza", "cinayet", "yaralandı", "devrildi", "polis", "jandarma", "itfaiye", "operasyon", "gözaltı", "tutuklandı", "soruşturma"]):
        return "gundem"
    if has_keyword(["yapay zeka", "apple", "google", "microsoft", "akıllı telefon", "nasa"]):
        return "teknoloji"
    if has_keyword(["kanser", "salgın", "virüs", "aşı"]):
        return "saglik"

    # 3. Kaynaktan kategori gelmediyse veya eşleşmediyse YAPAY ZEKA (LLM) ile kesin tahmin et
    combined_text = f"{title} {content}".strip()
    if not combined_text:
        return "gundem"

    # DeepSeek LLM'e Sor
    llm_cat = get_category_with_llm(title, content)
    if llm_cat:
        return llm_cat

    # LLM Hata verdiğinde veya zaman aşımı olduğunda zeki keyword fallback'ini çalıştır
    return determine_category_fallback(title, content)

def determine_category_fallback(title, content):
    """LLM API bağlantı hatası veya zaman aşımı aldığında devreye giren yüksek doğruluklu yedek sınıflandırıcı."""
    combined = f"{title} {content}".lower()
    
    if any(x in combined for x in ["spor", "gol", "maç", "takım", "futbol", "basketbol", "şampiyon", "stad", "kulüb", "transfer", "derbi", "olimpiyat"]):
        return "spor"
    if any(x in combined for x in ["ekonomi", "enflasyon", "dolar", "avro", "tl ", "para ", "faiz", "borsa", "ihracat", "vergi", "zam", "asgari ücret", "şirket", "finans"]):
        return "ekonomi"
    if any(x in combined for x in ["politika", "siyaset", "seçim", "parti", "bakan", "hükümet", "tbmm", "cumhurbaşkanı", "milletvekili", "koalisyon"]):
        return "politika"
    if any(x in combined for x in ["teknoloji", "yapay zeka", "akıllı telefon", "yazılım", "robot", "uzay", "nasa", "cihaz", "internet", "siber", "apple", "google"]):
        return "teknoloji"
    if any(x in combined for x in ["sağlık", "hastalık", "tedavi", "kanser", "hastane", "doktor", "virüs", "ilaç", "tıp", "grip", "aşı"]):
        return "saglik"
    if any(x in combined for x in ["eğitim", "okul", "öğrenci", "öğretmen", "üniversite", "sınav", "yks", "lgs", "meb", "müfredat", "ders"]):
        return "egitim"
    if any(x in combined for x in ["kültür", "sanat", "tiyatro", "sinema", "film", "müzik", "sergi", "müze", "ressam", "kitap", "yazar", "yaşam", "moda"]):
        return "kultur"
    if any(x in combined for x in ["dünya", "abd", "rusya", "çin", "savaş", "nato", "avrupa", "küresel", "birleşmiş milletler"]):
        return "dunya"
        
    return "gundem"

def get_category_with_llm(title, content):
    """
    Haberin kategorisini doğrudan DeepSeek modeline sorarak %100'e yakın doğrulukla bulur.
    Bağlantı zaman aşımı durumunda otomatik olarak tekrar dener.
    """
    api_key = os.getenv("LLM_API_KEY") or os.getenv("DEEPINFRA_API_KEY")
    if not api_key:
        return None
        
    prompt = f"""Sen bir haber kategorizasyon asistanısın. Aşağıdaki haberi okuyup, YALNIZCA uygun olan kategorinin adını TEK KELİME olarak yaz.
Geçerli Kategoriler: ekonomi, politika, spor, teknoloji, saglik, dunya, gundem, yasam, kultur, sanat, egitim, genel

Haber Başlığı: {title}
Haber İçeriği: {content[:400]}

Cevabın sadece kategori adı olmalı, nokta bile koyma.
"""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    data = {
        "model": "deepseek-ai/DeepSeek-V4-Flash",
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.0,
        "max_tokens": 10
    }
    
    base_url = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
    url = base_url.rstrip("/") + "/chat/completions"
    
    # 2 Deneme (Retry) ve 12 Saniyelik Zaman Aşımı
    for attempt in range(2):
        try:
            response = requests.post(url, headers=headers, json=data, timeout=12)
            if response.status_code == 200:
                ans = response.json()["choices"][0]["message"]["content"].strip().lower()
                for cat in STANDARD_CATEGORIES:
                    if cat in ans:
                        return cat
            elif response.status_code == 429:
                print(f"LLM Sınır Hatası (Rate Limit), yedek mekanizmaya geçiliyor...")
                break
        except requests.exceptions.Timeout:
            if attempt == 0:
                print("LLM Kategori Zaman Aşımı (1. deneme), tekrar deneniyor...")
            else:
                print("LLM Kategori Zaman Aşımı (2. deneme de başarısız), yedek sınıflandırıcı devrede.")
        except Exception as e:
            print(f"LLM Kategori Hatası: {e}")
            break
            
    return None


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
    try:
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
        
        supabase.table("news").insert(news_data).execute()
        return True
    except Exception as e:
        print(f"Haber kaydedilirken bağlantı hatası oluştu: {e}")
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
            
            # GERÇEK YAYINLANMA TARİHİNİ ÇEK (Fix: AI Critique #1)
            published = datetime.now()
            if hasattr(entry, "published_parsed") and entry.published_parsed:
                published = datetime.fromtimestamp(time.mktime(entry.published_parsed))
            elif hasattr(entry, "published") and entry.published:
                try:
                    # Alternatif: string olarak parse etmeyi dene
                    from dateutil import parser
                    published = parser.parse(entry.published)
                except: pass
            category = get_category_from_entry(title, content, source.get("categories"))
            
            save_news(source["id"], title, content, published, entry.get("link"), category, extract_image_url(entry, entry.get("link")))

if __name__ == "__main__":
    fetch_news()