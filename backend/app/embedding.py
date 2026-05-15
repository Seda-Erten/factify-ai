"""
EMBEDDING MODÜLÜ (VECTOR GENERATION)
-----------------------------------
Bu dosya, projenin "anlamlandırma motoru"dur.
Neden Var?: Bilgisayarlar kelimeleri anlamaz, sayıları anlar. Bu dosya, bir haberi 768 adet sayıdan oluşan bir vektöre dönüştürür. İki haberin bu sayıları birbirine ne kadar yakınsa, o haberler o kadar "benzer" demektir.
Nereyle Bağlantılı?: main.py (kullanıcı sorusunu vektöre çevirir) ve news_scraper.py (yeni haberleri veritabanına kaydederken vektörlerini üretir).
"""
from sentence_transformers import SentenceTransformer
import os
import numpy as np
from app.db import supabase

# 'paraphrase-multilingual-mpnet-base-v2' modeli seçildi. 
# Bu model Türkçe dahil 50+ dilde cümlelerin anlamını anlayabilir.
# 768 Boyut: Her cümle 768 farklı "anlam özelliğine" göre puanlanır.
MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'factcheck-tr-model')
print(f" Model yükleniyor → {MODEL_PATH}")
model = SentenceTransformer(MODEL_PATH)
print("FactCheck-TR Modeli yüklendi (Türkçe Haber Domain Adaptation)\n")

# Modelin doğru çalıştığını ve 768 boyut ürettiğini test ediyoruz.
test_embedding = model.encode("test")
print(f"Model embedding boyutu: {len(test_embedding)} boyut\n")

def embedding_batch(supabase_client=None, batch_size: int = 50):
    """
    Veritabanındaki vektörü (embedding'i) olmayan haberleri bulur ve topluca vektör üretir.
    Neden Batch?: Haberleri tek tek işlemek yavaştır, 50'şerli gruplar halinde işlemek performansı artırır.
    """
    client = supabase_client or supabase
    total_processed = 0
    
    # Henüz embedding'i (content_embedding alanı boş) olmayan haber sayısını sayar
    count_result = client.table("news")\
        .select("id", count="exact")\
        .is_("content_embedding", "null")\
        .execute()
    
    total_count = count_result.count if hasattr(count_result, 'count') else 0
    print(f" Embedding oluşturulacak haber sayısı: {total_count}\n")
    
    if total_count == 0:
        print("Tüm haberlerin embedding'i zaten mevcut!")
        return
    
    offset = 0
    
    # Tüm haberler bitene kadar döngü devam eder
    while True:
        print(f"Haberler çekiliyor (offset: {offset})...")
        
        try:
            # Belirlenen aralıkta (offset) haberleri veritabanından çeker
            result = client.table("news")\
                .select("id, title, content")\
                .is_("content_embedding", "null")\
                .range(offset, offset + batch_size - 1)\
                .execute()
        except Exception as e:
            print(f" Veri çekme hatası: {e}")
            break
        
        if not result.data or len(result.data) == 0:
            print("Tüm haberler işlendi!")
            break
        
        print(f"   {len(result.data)} haber alındı, işleniyor...\n")
        
        # Alınan haberleri tek tek vektöre dönüştürürüz
        for i, news in enumerate(result.data, 1):
            news_id = news["id"]
            title = news.get("title", "")
            content = news.get("content", "")
            
            if not title and not content:
                continue
            
            # Başlık ve içeriği birleştirerek daha zengin bir anlam vektörü elde ederiz
            text = f"{title} {content}"
            
            try:
                # Yapay zeka modelimiz metni 768 adet sayıya (liste) dönüştürür
                embedding = model.encode(text, convert_to_numpy=True)
                embedding_list = embedding.tolist()
                
                # Boyut kontrolü: Vektörün tam olarak 768 boyutlu olduğunu teyit ederiz (pgvector için şart)
                if len(embedding_list) != 768:
                    print(f" ID {news_id}: Yanlış boyut {len(embedding_list)}")
                    continue
                
                # Oluşturulan vektörü veritabanındaki ilgili haber kaydına geri yazarız
                update_result = client.table("news")\
                    .update({"content_embedding": embedding_list})\
                    .eq("id", news_id)\
                    .execute()
                
                total_processed += 1
                
                if total_processed % 10 == 0:
                    print(f"✓ {total_processed}/{total_count} haber işlendi")
                
            except Exception as e:
                print(f" ID {news_id} işlenirken hata: {e}")
                continue
        
        # Bir sonraki batch (grup) için offset'i artırırız
        offset += batch_size
    
    print(f"\n{'='*60}")
    print(f" TAMAMLANDI: {total_processed} haberin embedding'i oluşturuldu")
    print(f"{'='*60}\n")

# Bu dosya doğrudan çalıştırıldığında (python app/embedding.py) batch işlemini başlatır
if __name__ == "__main__":
    try:
        embedding_batch()
    except KeyboardInterrupt:
        print("\n\n İşlem kullanıcı tarafından durduruldu")
    except Exception as e:
        print(f"\nKritik hata: {e}")