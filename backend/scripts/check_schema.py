
import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()
url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase = create_client(url, key)

def check_columns():
    # We can't directly get schema easily without RPC or psql, 
    # but we can try to select one row and see the keys.
    res = supabase.table("fact_checks").select("*").limit(1).execute()
    if res.data:
        print("Columns in fact_checks:", res.data[0].keys())
    else:
        print("fact_checks table is empty, trying news table...")
        res = supabase.table("news").select("*").limit(1).execute()
        if res.data:
            print("Columns in news:", res.data[0].keys())

check_columns()
