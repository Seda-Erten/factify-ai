import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def check_tables():
    tables = ["profiles", "user_interactions", "news", "fact_checks"]
    for table in tables:
        try:
            res = supabase.table(table).select("*", count="exact").limit(1).execute()
            print(f"Table '{table}': {res.count} rows")
        except Exception as e:
            print(f"Table '{table}' error: {e}")

if __name__ == "__main__":
    print(f"Checking Supabase at: {SUPABASE_URL}")
    check_tables()
