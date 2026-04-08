import asyncio
import httpx
import json

test_cases = [
    # 1. YALANLANDI Beklenen İddialar (Zıtlık, Yön)
    {"text": "LGS sınavı milli maç sebebiyle 1 gün ileri alındı", "type": "Claim - Yalan"},
    {"text": "TCMB faizleri %60'a yükseltti", "type": "Claim - Yalan"},
    {"text": "Bodrum'daki göçmen faciasında batan tekneyi Amerika donanması kurtardı", "type": "Claim - Yalan"},
    {"text": "Galatasaray futbol takımı UEFA kupasından elendi", "type": "Claim - Karmaşık/Yalan"},
    
    # 2. DOĞRULANDI Beklenen İddialar
    {"text": "LGS sınavı milli maç sebebiyle 1 gün öne çekildi", "type": "Claim - Doğru"},
    {"text": "Türkiye'nin başkenti Ankara'dır", "type": "Claim - Evrensel Gerçek"},
    
    # 3. SORULAR (NLI Bypass Edilip Doğrudan Yanıtlanmalı)
    {"text": "İran İsrail savaşı bitti mi?", "type": "Question - Güncel"},
    {"text": "Asgari ücret şu an ne kadar?", "type": "Question - Ekonomi"},
    {"text": "Galatasaray'ın son maç skoru nedir?", "type": "Question - Spor"},
    {"text": "İstanbul'da deprem bekleniyor mu?", "type": "Question - Bilim"},
    
    # 4. KANIT YETERSİZ Beklenenler
    {"text": "Elon Musk Türkiye Cumhurbaşkanı oldu", "type": "Claim - Absürt"},
    
    # 5. SOHBET
    {"text": "Merhaba nasılsın sistemin nasıl çalışıyor", "type": "Chat"}
]

async def run_evaluations():
    print("🚀 FACT-CHECK-AI DEĞERLENDİRME TESTİ BAŞLIYOR... (Toplam 12 Senaryo)\n" + "="*70)
    url = "http://localhost:8000/verify"
    
    async with httpx.AsyncClient(timeout=45.0) as client:
        for i, case in enumerate(test_cases):
            print(f"[{i+1}/{len(test_cases)}] Tür: {case['type']} | Girdi: '{case['text']}'")
            try:
                response = await client.post(url, json={"text": case["text"]})
                if response.status_code == 200:
                    data = response.json()
                    print(f"   ↳ Niyet (Intent): {data.get('intent')}")
                    print(f"   ↳ Hüküm (Verdict): {data.get('verdict')}")
                    print(f"   ↳ Güven Skoru: {data.get('confidence_score', 0):.2f}%")
                    print(f"   ↳ XAI Açıklaması: {data.get('xai_explanation', '')[:150]}...")
                else:
                    print(f"   ↳ HATA: {response.status_code} - {response.text}")
            except Exception as e:
                print(f"   ↳ BAĞLANTI HATASI: {e}")
            print("-" * 70)

if __name__ == "__main__":
    asyncio.run(run_evaluations())
