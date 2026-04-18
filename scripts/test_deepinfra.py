import os
import asyncio
from openai import AsyncOpenAI
from dotenv import load_dotenv

async def test_deepinfra():
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    load_dotenv(os.path.join(root_dir, ".env.local"))
    load_dotenv(os.path.join(root_dir, ".env"))
    
    api_key = os.getenv("DEEPINFRA_API_KEY") or os.getenv("LLM_API_KEY")
    base_url = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
    model_name = os.getenv("LLM_MODEL_NAME", "deepseek-ai/DeepSeek-V3")
    
    print(f"DEBUG: Base URL: {base_url}")
    print(f"DEBUG: Model Name: {model_name}")
    print(f"DEBUG: API Key exists: {bool(api_key)}")
    if api_key:
        print(f"DEBUG: API Key starts with: {api_key[:5]}...")
    
    client = AsyncOpenAI(base_url=base_url, api_key=api_key)
    
    try:
        print("DEBUG: Sending test request...")
        completion = await client.chat.completions.create(
            model=model_name,
            messages=[{"role": "user", "content": "Hello"}],
            max_tokens=5
        )
        print("DEBUG: Response received!")
        print(f"DEBUG: Response: {completion.choices[0].message.content}")
    except Exception as e:
        print(f"DEBUG: Connection Error Details: {type(e).__name__}: {e}")

if __name__ == "__main__":
    asyncio.run(test_deepinfra())
