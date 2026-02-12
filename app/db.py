"""
DB MODÜLÜ (DATABASE CONNECTION)
-------------------------------
Bu dosya, projenin veritabanı "santrali" görevini görür.
Neden Var?: Veritabanı bağlantısını her dosyada ayrı ayrı oluşturup sistemi yormamak için tek bir yerden açıyoruz.
Nereyle Bağlantılı?: main.py (kaydetme), news_scraper.py (haber çekme) ve embedding.py (vektör üretme) dosyaları bu nesneyi kullanır.
"""
import os
from dotenv import load_dotenv
from supabase import create_client

# .env dosyasındaki gizli değişkenleri (URL ve KEY) belleğe yükler
load_dotenv()

# Supabase bağlantı bilgilerini çevresel değişkenlerden alır
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Merkezi veritabanı istemcisini oluşturur. 
# Projenin her yerinden 'from app.db import supabase' diyerek bu nesneye ulaşılır.
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
