import asyncio
import os
import sys

# Add root directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.llm_service import llm_client, LLM_BASE_URL, LLM_MODEL_NAME

async def verify_final():
    print(f"DEBUG FINAL: Final Base URL: {LLM_BASE_URL}")
    print(f"DEBUG FINAL: Final Model: {LLM_MODEL_NAME}")
    
    try:
        print("DEBUG FINAL: Sending request via llm_client...")
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": "Test."}],
            max_tokens=5
        )
        print(f"DEBUG FINAL: Success! Response: {completion.choices[0].message.content}")
    except Exception as e:
        print(f"DEBUG FINAL: Failed: {type(e).__name__}: {e}")

if __name__ == "__main__":
    asyncio.run(verify_final())
