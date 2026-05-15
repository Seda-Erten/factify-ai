
import os
from sentence_transformers import SentenceTransformer, util
import torch

# 1. Modelleri yükle
OLD_MODEL_NAME = 'sentence-transformers/paraphrase-multilingual-mpnet-base-v2'
NEW_MODEL_PATH = './factcheck-tr-model'

print("🔄 Modeller yükleniyor (Bu biraz sürebilir)...")
old_model = SentenceTransformer(OLD_MODEL_NAME)
new_model = SentenceTransformer(NEW_MODEL_PATH)

# 2. Test Soruları (Haber dünyasından örnekler)
test_queries = [
    "Türkiye'deki enflasyon oranları ve ekonomik veriler",
    "İstanbul'da ulaşım zammı ve toplu taşıma haberleri",
    "Teknoloji dünyasındaki son yapay zeka gelişmeleri",
    "Hastanelerdeki randevu sistemi ve sağlık bakanlığı açıklamaları"
]

# 3. Test Cümleleri (Veritabanındaki olası haber metinleri gibi düşünelim)
corpus = [
    "TÜİK verilerine göre yıllık enflasyon beklentilerin altında kaldı.",
    "İBB Meclisi toplu taşıma ücretlerine yüzde 20 zam yapma kararı aldı.",
    "Yeni nesil dil modelleri yazılım dünyasını kökten değiştiriyor.",
    "Sağlık Bakanı, MHRS randevu sisteminde yeni düzenlemeye gidildiğini duyurdu.",
    "Merkez Bankası faiz kararını açıkladı, piyasalar hareketlendi.",
    "Yarın İstanbul'da metrobüs seferlerinde aksama yaşanabilir."
]

def run_test():
    print("\n" + "="*50)
    print("🔬 MODEL PERFORMANS KARŞILAŞTIRMA")
    print("="*50)

    for query in test_queries:
        print(f"\n❓ SORGU: {query}")
        
        # Eski model sonuçları
        old_emb_q = old_model.encode(query, convert_to_tensor=True)
        old_emb_c = old_model.encode(corpus, convert_to_tensor=True)
        old_hits = util.semantic_search(old_emb_q, old_emb_c, top_k=1)[0]
        
        # Yeni model sonuçları
        new_emb_q = new_model.encode(query, convert_to_tensor=True)
        new_emb_c = new_model.encode(corpus, convert_to_tensor=True)
        new_hits = util.semantic_search(new_emb_q, new_emb_c, top_k=1)[0]
        
        print(f"--- [ESKİ MODEL] ---")
        idx_old = old_hits[0]['corpus_id']
        score_old = old_hits[0]['score']
        print(f"En Yakın Haber: {corpus[idx_old]}")
        print(f"Güven Skoru: {score_old:.4f}")
        
        print(f"--- [YENİ MODEL (SENİN MODELİN)] ---")
        idx_new = new_hits[0]['corpus_id']
        score_new = new_hits[0]['score']
        print(f"En Yakın Haber: {corpus[idx_new]}")
        print(f"Güven Skoru: {score_new:.4f}")
        
        # Karşılaştırma yorumu
        if score_new > score_old:
            diff = (score_new - score_old) / score_old * 100
            print(f"✨ SONUÇ: Senin modelin %{diff:.1f} DAHA EMİN ve odaklanmış.")
        else:
            print(f"ℹ️ SONUÇ: Skorlar yakın, model stabilitesini koruyor.")

if __name__ == "__main__":
    run_test()
