import os
from dotenv import load_dotenv
from supabase import create_client, Client

# .env dosyalarını sırayla yükle
load_dotenv(".env.local")
load_dotenv()

# Veritabanı bağlantı bilgilerini esnek şekilde oku
SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("[WARNING] Supabase bağlantı bilgileri (.env veya .env.local) içinde bulunamadı!")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
