import asyncio
import os
import sys
from app.services import verification_service
from app.main import supabase

async def test():
    query = sys.argv[1] if len(sys.argv) > 1 else "Deepseek yeni modelini çıkardı mı?"
    print(f"Testing query: {query}")
    res = await verification_service.process_verification(query, supabase)
    print(f"Intent: {res.get('intent')}")
    print(f"Similar news count: {len(res.get('similar_news', []))}")
    live_items = [n for n in res.get('similar_news', []) if n.get('is_live')]
    print(f"Live items found: {len(live_items)}")
    for item in live_items:
        print(f" - {item.get('title')} (is_live: {item.get('is_live')})")

if __name__ == "__main__":
    asyncio.run(test())
