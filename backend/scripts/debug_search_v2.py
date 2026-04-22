
import os
import sys
from dotenv import load_dotenv
load_dotenv()

# Add parent directory to path to allow importing 'app'
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.search_provider import search_realtime_news
import json

query = "üniversitelerde staj süreleri artırılacak mı"
print(f"Searching for: {query}")
results = search_realtime_news(query, limit=10)

for i, res in enumerate(results):
    print(f"--- Result {i+1} ---")
    print(f"Title: {res['title']}")
    print(f"Source: {res['source_id']}")
    print(f"Content: {res['content']}")
    print(f"Date: {res['published_at']}")
    print("-" * 20)
