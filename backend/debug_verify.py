import asyncio
import time
from app.db import supabase
import app.services.verification_service as verification_service

async def main():
    print("Testing verification pipeline locally...")
    start_time = time.time()
    
    query = "Elon Musk Türkiye Cumhurbaşkanı oldu"
    print(f"Sorgu: {query}")
    
    try:
        # Doğrudan python modülü üzerinden çalıştırarak trace/print çıktılarını konsolda görelim
        result = await verification_service.process_verification(query, supabase)
        print("\n--- SONUÇ ---")
        print(f"Verdict: {result.get('verdict')}")
        print(f"Confidence: {result.get('confidence_score')}")
        print(f"Analysis: {result.get('step_by_step_analysis')[:200]}...")
    except Exception as e:
        import traceback
        print("\nHATA OLUŞTU:")
        traceback.print_exc()

    print(f"\nToplam süre: {time.time() - start_time:.2f} saniye")

if __name__ == "__main__":
    asyncio.run(main())
