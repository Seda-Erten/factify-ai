import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def find_users_table():
    try:
        res = supabase.table("users").select("*", count="exact").limit(1).execute()
        print(f"Table 'users' exists and has {res.count} rows")
    except Exception as e:
        print(f"Table 'users' does NOT exist or error: {e}")

if __name__ == "__main__":
    find_users_table()
