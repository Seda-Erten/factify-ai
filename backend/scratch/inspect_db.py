import sys
sys.path.insert(0, '.')
from app.db import supabase

print("=== FACT_CHECKS TABLE ===")
fc = supabase.table('fact_checks').select('*').limit(3).execute()
if fc.data:
    print("Columns:", list(fc.data[0].keys()))
    for row in fc.data:
        print(row)
else:
    print("EMPTY")

print("\n=== NEWS CATEGORIES ===")
news = supabase.table('news').select('id, category, image_url').limit(15).execute()
for n in news.data:
    cat = n.get('category', 'NONE')
    has_img = bool(n.get('image_url'))
    print(f"id={n['id']}, cat={cat}, has_img={has_img}")

print("\n=== USER_INTERACTIONS SAMPLE ===")
ui = supabase.table('user_interactions').select('*').limit(5).execute()
if ui.data:
    print("Columns:", list(ui.data[0].keys()))
    for row in ui.data:
        print(row)
else:
    print("EMPTY")
