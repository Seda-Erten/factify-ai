import asyncio
import time
from app.db import supabase
from app.services.verification_service import process_verification

test_cases = [
    {"claim": "Türkiye'nin başkenti Ankara'dır", "expected": "DOĞRULANDI"},
    {"claim": "Elon Musk Türkiye Cumhurbaşkanı oldu", "expected": "YANILTICI"},
    {"claim": "Dünya düzdür", "expected": "YANILTICI"},
    {"claim": "TÜİK verilerine göre geçen ay enflasyon yüzde 500 oranında arttı", "expected": "YANILTICI"},
    {"claim": "Türkiye NATO üyesidir", "expected": "DOĞRULANDI"},
    {"claim": "Atatürk 1938 yılında vefat etmiştir", "expected": "DOĞRULANDI"},
    {"claim": "Ay dünyadan büyüktür", "expected": "YANILTICI"},
    {"claim": "Türkiye dünyada en fazla petrol üreten ülkedir", "expected": "YANILTICI"},
    {"claim": "İstanbul'un fethi 1453 yılında gerçekleşmiştir", "expected": "DOĞRULANDI"},
    {"claim": "Milli Savunma Bakanlığı, zorunlu askerlik süresinin 5 yıla çıkarıldığını duyurdu", "expected": "YANILTICI"},
    {"claim": "Dünya Kupası'nı 2022 yılında Arjantin kazandı", "expected": "DOĞRULANDI"},
    {"claim": "İngiltere'nin başkenti Londra'dır", "expected": "DOĞRULANDI"},
    {"claim": "Uzaylılar geçen hafta Beyaz Saray'ı ziyaret etti", "expected": "YANILTICI"},
    {"claim": "Cumhurbaşkanı dün akşam görevinden istifa ettiğini açıkladı", "expected": "YANILTICI"},
    {"claim": "Türkiye ekonomisi 2024 yılında yüzde 100 büyümüştür", "expected": "YANILTICI"},
    {"claim": "Milli Eğitim Bakanlığı tüm okulların süresiz kapatıldığını duyurdu", "expected": "YANILTICI"},
    {"claim": "Sosyal medya şirketleri kullanıcıların mikrofonlarını gizlice dinlemektedir", "expected": "ŞÜPHELİ"},
    {"claim": "5G baz istasyonları sağlığa zararlıdır", "expected": "ŞÜPHELİ"},
    {"claim": "Suyun kaynama noktası deniz seviyesinde 100 derecedir", "expected": "DOĞRULANDI"},
    {"claim": "Galatasaray, UEFA Kupası'nı 2000 yılında kazanmıştır", "expected": "DOĞRULANDI"}
]

async def evaluate_full_system():
    print("=" * 60)
    print("FACTCHECK-AI UÇTAN UCA FÜZYON MOTORU TESTİ (JÜRİ ÖZEL)")
    print("=" * 60)
    print(f"Toplam Test Edilecek İddia: {len(test_cases)}\n")
    
    correct_predictions = 0
    start_time = time.time()
    
    for i, test in enumerate(test_cases, 1):
        claim = test["claim"]
        expected = test["expected"]
        
        print(f"[{i}/{len(test_cases)}] İddia Analiz Ediliyor: '{claim}'")
        
        try:
            # Uçtan uca tüm sistemi (NLI + Yerel Model + Rakam Filtresi) çalıştır
            result = await process_verification(claim, supabase)
            actual_verdict = result.get("verdict", "BİLİNMİYOR")
            confidence = result.get("confidence_score", 0)
            
            if actual_verdict == expected:
                correct_predictions += 1
                print(f"   => SONUÇ: {actual_verdict} (%{confidence:.1f}) | [BAŞARILI] (Beklenen: {expected})")
            else:
                print(f"   => SONUÇ: {actual_verdict} (%{confidence:.1f}) | [HATALI] (Beklenen: {expected})")
                
        except Exception as e:
            print(f"   => [SİSTEM HATASI]: {e}")
            
    end_time = time.time()
    total_time = end_time - start_time
    accuracy = (correct_predictions / len(test_cases)) * 100
    
    print("\n" + "=" * 60)
    print("SİSTEM PERFORMANS RAPORU (UÇTAN UCA)")
    print("=" * 60)
    print(f"Toplam Test Edilen İddia : {len(test_cases)}")
    print(f"Doğru Karar Sayısı       : {correct_predictions}")
    print(f"Geçen Süre               : {total_time:.2f} saniye")
    print("-" * 60)
    print(f"GENEL DOĞRULUK (ACCURACY): %{accuracy:.2f}")
    print("=" * 60)
    print("Not: Bu test sadece XLM-RoBERTa modelini değil; NLI Doğal Dil")
    print("Çıkarımı, Sembolik Rakam Filtresi ve İnternet Kanıt Toplama")
    print("aşamalarının tamamını (Hibrit Füzyon Mimarisini) kapsamaktadır.")
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(evaluate_full_system())
