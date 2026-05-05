import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def check_images():
    try:
        res = supabase.table("news").select("id, image_url").execute()
        total = len(res.data)
        with_image = len([n for n in res.data if n.get("image_url")])
        print(f"Total News: {total}")
        print(f"News with Image: {with_image}")
        if with_image > 0:
            sample = [n["image_url"] for n in res.data if n.get("image_url")][0]
            print(f"Sample Image URL: {sample}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_images()
