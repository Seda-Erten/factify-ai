
import os
import sys

# Add current directory to path
sys.path.append(os.getcwd())

from app.search_provider import search_realtime_news
import json

query = "üniversitelerde staj süreleri artırılacak mı"
results = search_realtime_news(query, limit=5)

for i, res in enumerate(results):
    print(f"--- Result {i+1} ---")
    print(f"Title: {res['title']}")
    print(f"Source: {res['source_id']}")
    print(f"URL: {res['url']}")
    print(f"Content: {res['content']}")
    print("\n")
