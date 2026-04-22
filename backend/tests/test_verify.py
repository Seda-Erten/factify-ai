import asyncio
import httpx
import json

async def test_verify():
    url = "http://localhost:8000/verify"
    
    test_cases = [
        {"text": "Selam, nasılsın?", "expected_intent": "chat"},
        {"text": "Bugün altın fiyatları ne kadar?", "expected_intent": "question"},
        {"text": "Kante Fenerbahçe ile resmi olarak anlaştı.", "expected_intent": "claim"}
    ]
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        for case in test_cases:
            print(f"\n--- Testing: {case['text']} ---")
            try:
                response = await client.post(url, json={"text": case["text"]})
                if response.status_code == 200:
                    data = response.json()
                    print(f"Intent: {data.get('intent')}")
                    print(f"Verdict: {data.get('verdict')}")
                    print(f"Score: {data.get('confidence_score')}")
                    print(f"Explanation Preview: {data.get('xai_explanation')[:100]}...")
                else:
                    print(f"Error: {response.status_code} - {response.text}")
            except Exception as e:
                print(f"Connection Error (is server running?): {e}")

if __name__ == "__main__":
    asyncio.run(test_verify())
