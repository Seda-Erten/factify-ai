# embedding.py
from sentence_transformers import SentenceTransformer
from supabase import create_client
from dotenv import load_dotenv
import os
import numpy as np

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise SystemExit(" SUPABASE_URL veya SUPABASE_KEY bulunamadı!")

print(" Supabase'e bağlanılıyor...")
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# 768 boyutlu model (mpnet-base)
print(" Model yükleniyor (768 boyutlu)...")
model = SentenceTransformer('sentence-transformers/paraphrase-multilingual-mpnet-base-v2')
print("Model yüklendi\n")

# Model boyutunu doğrula
test_embedding = model.encode("test")
print(f"Model embedding boyutu: {len(test_embedding)} boyut\n")

def embedding_batch(supabase_client=None, batch_size: int = 50):
    client = supabase_client or supabase
    total_processed = 0
    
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
    
    while True:
        print(f"Haberler çekiliyor (offset: {offset})...")
        
        try:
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
        
        for i, news in enumerate(result.data, 1):
            news_id = news["id"]
            title = news.get("title", "")
            content = news.get("content", "")
            
            if not title and not content:
                print(f"    ID {news_id}: Boş içerik, atlanıyor")
                continue
            
            text = f"{title} {content}"
            
            try:
                # Embedding üret
                embedding = model.encode(text, convert_to_numpy=True)
                embedding_list = embedding.tolist()
                
                # Boyut kontrolü
                if len(embedding_list) != 768:
                    print(f" ID {news_id}: Yanlış boyut {len(embedding_list)}")
                    continue
                
                # Veritabanına kaydet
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
        
        offset += batch_size
    
    print(f"\n{'='*60}")
    print(f" TAMAMLANDI: {total_processed} haberin embedding'i oluşturuldu")
    print(f"{'='*60}\n")

if __name__ == "__main__":
    try:
        embedding_batch()
    except KeyboardInterrupt:
        print("\n\n İşlem kullanıcı tarafından durduruldu")
    except Exception as e:
        print(f"\nKritik hata: {e}")