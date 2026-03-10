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


load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
