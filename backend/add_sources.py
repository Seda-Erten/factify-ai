
import os
from app.db import supabase

# Eklenecek Prestijli Haber Kaynakları
NEW_SOURCES = [
    {
        "name": "Hurriyet",
        "url": "https://www.hurriyet.com.tr",
        "rss_url": "https://www.hurriyet.com.tr/rss/anasayfa",
        "categories": ["gundem", "ekonomi", "dunya"],
        "scraper_type": "rss"
    },
    {
        "name": "TRT Haber",
        "url": "https://www.trthaber.com",
        "rss_url": "https://www.trthaber.com/manset_resimli.rss",
        "categories": ["gundem", "politika", "yasam"],
        "scraper_type": "rss"
    },
    {
        "name": "NTV",
        "url": "https://www.ntv.com.tr",
        "rss_url": "https://www.ntv.com.tr/gundem.rss",
        "categories": ["teknoloji", "saglik", "egitim"],
        "scraper_type": "rss"
    },
    {
        "name": "BloombergHT",
        "url": "https://www.bloomberght.com",
        "rss_url": "https://www.bloomberght.com/rss",
        "categories": ["ekonomi", "finans", "borsa"],
        "scraper_type": "rss"
    },
    {
        "name": "Cumhuriyet",
        "url": "https://www.cumhuriyet.com.tr",
        "rss_url": "https://www.cumhuriyet.com.tr/rss/son_dakika.xml",
        "categories": ["politika", "kultur", "sanat"],
        "scraper_type": "rss"
    },
    {
        "name": "BBC Turkce",
        "url": "https://www.bbc.com/turkce",
        "rss_url": "https://feeds.bbci.co.uk/turkce/rss.xml",
        "categories": ["dunya", "analiz", "bilim"],
        "scraper_type": "rss"
    },
    {
        "name": "Anadolu Ajansi",
        "url": "https://www.aa.com.tr",
        "rss_url": "https://www.aa.com.tr/tr/rss/default?cat=guncel",
        "categories": ["gundem", "politika", "ekonomi"],
        "scraper_type": "rss"
    }
]

def add_sources():
    print("Haber kaynaklari veritabanina isleniyor...")
    for src in NEW_SOURCES:
        try:
            # Mevcut mu kontrol et
            existing = supabase.table("sources").select("id").eq("name", src["name"]).execute()
            if not existing.data:
                supabase.table("sources").insert(src).execute()
                print(f"Eklendi: {src['name']}")
            else:
                print(f"Zaten mevcut: {src['name']}")
        except Exception as e:
            print(f"Hata ({src['name']}): {e}")
    print("Islem tamamlandi. Artik news_scraper.py ile haber cekmeye baslayabilirsin!")

if __name__ == "__main__":
    add_sources()
