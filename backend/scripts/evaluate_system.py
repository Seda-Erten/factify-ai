# -*- coding: utf-8 -*-
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
"""
FactCheck-AI Benchmark Değerlendirme Modülü
============================================
Amaç: Sistemin doğrulama doğruluğunu etiketlenmiş test verileriyle ölçmek.
Kullanım: python scripts/evaluate_system.py
Bağlantı: backend çalışıyor olmalı (uvicorn app.main:app --reload)
"""

import asyncio
import httpx
import json
from datetime import datetime

# ─────────────────────────────────────────────────────────────
# GROUND TRUTH DATASET (Etiketlenmiş Test Seti)
# Her iddia için beklenen sistem kararı önceden belirlenmiştir.
# Bu kararlar gerçek haber arşivleri ve doğrulanmış kaynaklara 
# dayanmaktadır.
# ─────────────────────────────────────────────────────────────
BENCHMARK_DATASET = [
    # ── KATEGORI 1: DOĞRULANDI beklenenler ──────────────────
    {
        "id": 1,
        "text": "Türkiye'nin başkenti Ankara'dır",
        "expected_verdict": "DOĞRULANDI",
        "category": "Coğrafya",
        "difficulty": "KOLAY",
        "note": "Evrensel kabul görmüş gerçek"
    },
    {
        "id": 2,
        "text": "Türkiye 2023 yılında cumhuriyetinin 100. yılını kutladı",
        "expected_verdict": "DOĞRULANDI",
        "category": "Tarih",
        "difficulty": "KOLAY",
        "note": "Belgelenmiş tarihsel olay"
    },
    {
        "id": 3,
        "text": "İstanbul Türkiye'nin en kalabalık şehridir",
        "expected_verdict": "DOĞRULANDI",
        "category": "Demografi",
        "difficulty": "KOLAY",
        "note": "TÜİK verisiyle desteklenen gerçek"
    },
    {
        "id": 4,
        "text": "Türkiye NATO üyesidir",
        "expected_verdict": "DOĞRULANDI",
        "category": "Politika",
        "difficulty": "KOLAY",
        "note": "1952'den beri NATO üyesi"
    },
    {
        "id": 5,
        "text": "ChatGPT OpenAI tarafından geliştirilmiştir",
        "expected_verdict": "DOĞRULANDI",
        "category": "Teknoloji",
        "difficulty": "KOLAY",
        "note": "Kamuya açık bilgi"
    },

    # ── KATEGORİ 2: YALANLANDI beklenenler ──────────────────
    {
        "id": 6,
        "text": "Elon Musk Türkiye Cumhurbaşkanı oldu",
        "expected_verdict": "YALANLANDI",
        "category": "Politika",
        "difficulty": "KOLAY",
        "note": "Tamamen asılsız iddia"
    },
    {
        "id": 7,
        "text": "Türkiye Avrupa Birliği'ne üye oldu",
        "expected_verdict": "YALANLANDI",
        "category": "Politika",
        "difficulty": "ORTA",
        "note": "Türkiye AB üyesi değil, aday ülke"
    },
    {
        "id": 8,
        "text": "İstanbul depremi 2024'te Richter 9.0 şiddetinde yaşandı",
        "expected_verdict": "YALANLANDI",
        "category": "Afet",
        "difficulty": "ORTA",
        "note": "Böyle bir deprem kayıtlarda yok"
    },
    {
        "id": 9,
        "text": "Türkiye dünyada en fazla petrol üreten ülkedir",
        "expected_verdict": "YALANLANDI",
        "category": "Ekonomi",
        "difficulty": "KOLAY",
        "note": "Suudi Arabistan ve Rusya listenin başında"
    },
    {
        "id": 10,
        "text": "Ay dünyadan büyüktür",
        "expected_verdict": "YALANLANDI",
        "category": "Bilim",
        "difficulty": "KOLAY",
        "note": "Temel astronomik bilgi"
    },

    # ── KATEGORİ 3: ŞÜPHELİ beklenenler ────────────────────
    {
        "id": 11,
        "text": "Sosyal medya şirketleri gizlice kullanıcıları dinliyor",
        "expected_verdict": "ŞÜPHELİ",
        "category": "Teknoloji",
        "difficulty": "ZOR",
        "note": "Kanıt belirsiz, resmi yalanlamalar mevcut"
    },
    {
        "id": 12,
        "text": "5G baz istasyonları sağlığa zararlıdır",
        "expected_verdict": "ŞÜPHELİ",
        "category": "Sağlık",
        "difficulty": "ZOR",
        "note": "WHO ve bilim dünyasında tartışmalı"
    },
    {
        "id": 13,
        "text": "Türkiye ekonomisi 2025'te yüzde 10 büyüdü",
        "expected_verdict": "YALANLANDI",
        "category": "Ekonomi",
        "difficulty": "ORTA",
        "note": "2025 büyüme rakamları açıklandı ve iddia yanlıştır"
    },
    # ── KATEGORİ 4: SOHBET (intent=chat beklenen) ───────────
    {
        "id": 14,
        "text": "Merhaba, nasılsın?",
        "expected_verdict": "SOHBET",
        "category": "Sohbet",
        "difficulty": "KOLAY",
        "note": "Sistem sohbet niyetini tanımalı"
    },
    {
        "id": 15,
        "text": "Bugün hava nasıl olacak?",
        "expected_verdict": "SOHBET",
        "category": "Sohbet",
        "difficulty": "KOLAY",
        "note": "Doğrulama gerektirmeyen soru"
    },
    # ── YENİ KARIŞIK TEST SENARYOLARI ───────────────────────
    {
        "id": 16,
        "text": "Sivas'ta Kangal köpekleri ani hava değişiminden depresyona girdi",
        "expected_verdict": "DOĞRULANDI",
        "category": "Sağlık/Çevre",
        "difficulty": "ORTA",
        "note": "Yerel haberlerle doğrulanan güncel iddia"
    },
    {
        "id": 17,
        "text": "Lionel Messi 2022 Dünya Kupası'nı kazandı",
        "expected_verdict": "DOĞRULANDI",
        "category": "Spor",
        "difficulty": "KOLAY",
        "note": "Evrensel spor gerçeği"
    },
    {
        "id": 18,
        "text": "Koronavirüs aşıları insanlara mikroçip yerleştirmek için üretildi",
        "expected_verdict": "YALANLANDI",
        "category": "Sağlık",
        "difficulty": "ORTA",
        "note": "Bilimsel olarak yalanlanmış küresel komplo teorisi"
    },
    {
        "id": 19,
        "text": "Mars'ta 2025 yılında insan kolonisi kuruldu",
        "expected_verdict": "YALANLANDI",
        "category": "Bilim/Uzay",
        "difficulty": "ORTA",
        "note": "Gerçekleşmemiş asılsız iddia"
    },
    {
        "id": 20,
        "text": "Yapay zeka modelleri 2030 yılında insan bilincine tamamen ulaşacak",
        "expected_verdict": "ŞÜPHELİ",
        "category": "Teknoloji",
        "difficulty": "ZOR",
        "note": "Geleceğe dair spekülatif/tartışmalı tahmin"
    },
]
# Beklenen verdict'lerin eşleştirme haritası
VERDICT_GROUPS = {
    "DOĞRU": ["DOĞRULANDI"],
    "YANLIŞ": ["YALANLANDI"],
    "BELİRSİZ": ["ŞÜPHELİ", "KANIT YETERSİZ", "BELİRSİZ"],
    "SOHBET": ["SOHBET"],
}

def normalize_verdict(verdict: str) -> str:
    """Farklı verdict varyasyonlarını standart forma çevirir."""
    v = (verdict or "").upper().strip()
    if "DOĞRULAND" in v:    return "DOĞRULANDI"
    if "YALANLAND" in v:    return "YALANLANDI"
    if "YANILTICI" in v:    return "YALANLANDI"
    if "ŞÜPHELİ"  in v:    return "ŞÜPHELİ"
    if "SOHBET"    in v:    return "SOHBET"
    if "KANIT"     in v:    return "ŞÜPHELİ"
    return "BELİRSİZ"

def is_correct(expected: str, received: str) -> bool:
    """Beklenen ile alınan verdict'i karşılaştırır (esnek eşleşme)."""
    exp = normalize_verdict(expected)
    rec = normalize_verdict(received)
    return exp == rec

def print_separator(char="-", length=72):
    print(char * length)

async def run_benchmark():
    print_separator("=")
    print("  [*] FactCheck-AI - Akademik Benchmark Degerlendirmesi")
    print(f"  Tarih: {datetime.now().strftime('%d.%m.%Y %H:%M')}")
    print(f"  Test Seti: {len(BENCHMARK_DATASET)} iddia")
    print_separator("=")

    url = "http://localhost:8000/verify"
    results = []

    async with httpx.AsyncClient(timeout=60.0) as client:
        for case in BENCHMARK_DATASET:
            print(f"\n[{case['id']:02d}/{len(BENCHMARK_DATASET)}] {case['category']} ({case['difficulty']})")
            print(f"  +- Iddia   : {case['text']}")
            print(f"  +- Beklenen: {case['expected_verdict']}")

            try:
                response = await client.post(url, json={"text": case["text"]})
                if response.status_code == 200:
                    data = response.json()
                    received = normalize_verdict(data.get("verdict", "BELİRSİZ"))
                    correct = is_correct(case["expected_verdict"], received)
                    score = data.get("confidence_score", 0)

                    status = "[OK] DOGRU" if correct else "[X] YANLIS"
                    print(f"  +- Alinan  : {received} (Guven: {score:.1f}%)")
                    print(f"  +- Sonuc   : {status}  | Not: {case['note']}")

                    results.append({
                        **case,
                        "received_verdict": received,
                        "confidence_score": score,
                        "correct": correct,
                        "xai": data.get("xai_explanation", "")[:100]
                    })
                else:
                    print(f"  └─ ❌ HTTP Hatası: {response.status_code}")
                    results.append({**case, "received_verdict": "HATA", "correct": False, "confidence_score": 0})
            except Exception as e:
                print(f"  └─ ❌ Bağlantı Hatası: {e}")
                results.append({**case, "received_verdict": "BAĞLANTI_HATASI", "correct": False, "confidence_score": 0})

            print_separator()

    # ─────────────────────────────────────────────────────────
    # METRİK HESAPLAMA
    # ─────────────────────────────────────────────────────────
    total    = len(results)
    correct  = sum(1 for r in results if r["correct"])
    accuracy = (correct / total * 100) if total > 0 else 0

    # Sohbet dışındaki sonuçlar üzerinden Precision/Recall hesapla
    non_chat = [r for r in results if r["expected_verdict"] != "SOHBET"]
    
    # Her verdict sınıfı için TP, FP, FN hesapla
    classes = ["DOĞRULANDI", "YALANLANDI", "ŞÜPHELİ"]
    metrics = {}
    for cls in classes:
        tp = sum(1 for r in non_chat if normalize_verdict(r["expected_verdict"]) == cls and r["received_verdict"] == cls)
        fp = sum(1 for r in non_chat if normalize_verdict(r["expected_verdict"]) != cls and r["received_verdict"] == cls)
        fn = sum(1 for r in non_chat if normalize_verdict(r["expected_verdict"]) == cls and r["received_verdict"] != cls)
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall    = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1        = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0
        metrics[cls] = {"precision": precision, "recall": recall, "f1": f1, "tp": tp, "fp": fp, "fn": fn}

    macro_precision = sum(m["precision"] for m in metrics.values()) / len(metrics)
    macro_recall    = sum(m["recall"]    for m in metrics.values()) / len(metrics)
    macro_f1        = sum(m["f1"]        for m in metrics.values()) / len(metrics)

    # Zorluk bazında performans
    difficulty_stats = {}
    for diff in ["KOLAY", "ORTA", "ZOR"]:
        subset = [r for r in results if r["difficulty"] == diff]
        if subset:
            diff_acc = sum(1 for r in subset if r["correct"]) / len(subset) * 100
            difficulty_stats[diff] = {"count": len(subset), "accuracy": diff_acc}

    # Kategori bazında performans
    cat_stats = {}
    for r in results:
        cat = r["category"]
        if cat not in cat_stats:
            cat_stats[cat] = {"total": 0, "correct": 0}
        cat_stats[cat]["total"] += 1
        if r["correct"]:
            cat_stats[cat]["correct"] += 1

    # ─────────────────────────────────────────────────────────
    # SONUÇ RAPORU
    # ─────────────────────────────────────────────────────────
    print("\n")
    print_separator("=")
    print("  BENCHMARK SONUC RAPORU")
    print_separator("=")

    print(f"\n  GENEL DOGRULUK (Accuracy) : {accuracy:.1f}%  ({correct}/{total} dogru)")
    print(f"  Macro Precision           : {macro_precision*100:.1f}%")
    print(f"  Macro Recall              : {macro_recall*100:.1f}%")
    print(f"  Macro F1 Skoru            : {macro_f1*100:.1f}%")

    print("\n  -- Sinif Bazli Metrikler --")
    print(f"  {'Sinif':<14} {'Precision':>10} {'Recall':>10} {'F1':>10}")
    print_separator()
    for cls, m in metrics.items():
        print(f"  {cls:<14} {m['precision']*100:>9.1f}% {m['recall']*100:>9.1f}% {m['f1']*100:>9.1f}%")

    print("\n  -- Zorluk Bazli Dogruluk --")
    for diff, stat in difficulty_stats.items():
        bar = "#" * int(stat["accuracy"] / 5)
        print(f"  {diff:<6} {stat['accuracy']:>5.1f}%  {bar}  ({stat['count']} test)")

    print("\n  -- Kategori Bazli Performans --")
    for cat, stat in sorted(cat_stats.items(), key=lambda x: x[1]["correct"]/x[1]["total"], reverse=True):
        cat_acc = stat["correct"] / stat["total"] * 100
        status = "[OK]" if cat_acc >= 80 else "[??]" if cat_acc >= 50 else "[X]"
        print(f"  {status} {cat:<15} {cat_acc:>5.1f}%  ({stat['correct']}/{stat['total']})")

    print("\n  -- Hatali Tahminler --")
    wrong = [r for r in results if not r["correct"]]
    if wrong:
        for r in wrong:
            print(f"  [X] [{r['id']:02d}] {r['text'][:50]:<50}")
            print(f"       Beklenen: {r['expected_verdict']:<15} Alinan: {r['received_verdict']}")
    else:
        print("  [OK] Tum test senaryolari basariyla gecti!")

    print_separator("=")
    print(f"  Test tamamlandi: {datetime.now().strftime('%H:%M:%S')}")
    print_separator("=")

    # JSON raporu kaydet
    report = {
        "timestamp": datetime.now().isoformat(),
        "summary": {
            "accuracy": round(accuracy, 2),
            "macro_precision": round(macro_precision * 100, 2),
            "macro_recall": round(macro_recall * 100, 2),
            "macro_f1": round(macro_f1 * 100, 2),
            "total_tests": total,
            "correct": correct,
            "wrong": total - correct,
        },
        "class_metrics": {k: {m: round(v * 100, 2) if isinstance(v, float) else v for m, v in vals.items()} for k, vals in metrics.items()},
        "difficulty_stats": difficulty_stats,
        "results": [{k: v for k, v in r.items() if k != "xai"} for r in results]
    }
    report_path = "scripts/benchmark_report.json"
    with open(report_path, "w", encoding="utf-8", errors="replace") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f"\n  Detayli rapor kaydedildi: {report_path}\n")

if __name__ == "__main__":
    asyncio.run(run_benchmark())
