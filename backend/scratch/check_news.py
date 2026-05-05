import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def check_news_columns():
    try:
        res = supabase.table("news").select("*").limit(1).execute()
        if res.data:
            print("News table columns:", res.data[0].keys())
            print("Sample news data:", res.data[0])
    except Exception as e:
        print(f"Error checking news columns: {e}")

if __name__ == "__main__":
    check_news_columns()
