import os
from supabase import create_client, Client
from dotenv import load_dotenv
from datetime import datetime

load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def test_insert():
    print("Testing insert into user_interactions...")
    # Get a valid user_id and news_id
    try:
        user = supabase.table("profiles").select("id").limit(1).execute().data[0]
        news = supabase.table("news").select("id").limit(1).execute().data[0]
        
        test_data = {
            "user_id": user["id"],
            "news_id": news["id"],
            "action": "like",
            "created_at": datetime.now().isoformat()
        }
        print(f"Data to insert: {test_data}")
        
        res = supabase.table("user_interactions").insert(test_data).execute()
        print("Insert Success!")
        print(res.data)
    except Exception as e:
        print(f"Insert FAILED: {e}")

if __name__ == "__main__":
    test_insert()
