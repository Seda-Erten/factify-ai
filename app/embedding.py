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
    raise SystemExit("SUPABASE_URL veya SUPABASE_KEY bulunamadı!")

print("Supabase'e bağlanılıyor...")
# supabase = create_client(SUPABASE_URL, SUPABASE_KEY) # Bu satır kaldırıldı

# 768 boyutlu model (mpnet-base)
print("Model yükleniyor (768 boyutlu)...")
model = SentenceTransformer('sentence-transformers/paraphrase-multilingual-mpnet-base-v2')
print("Model yüklendi\n")

# Model boyutunu doğrula
test_embedding = model.encode("test")
print(f"Model embedding boyutu: {len(test_embedding)} boyut\n")

# Çok dilli bir model yükle
# 768 boyutlu embeddingler üretir
# model = SentenceTransformer('paraphrase-multilingual-mpnet-base-v2') # Bu satır kaldırıldı
print("Embedding modeli yüklendi.")

print(f"\nModel embedding boyutu: {model.get_sentence_embedding_dimension()} boyut\n")

async def embedding_batch(supabase_client, batch_size: int = 150): # supabase_client parametresi eklendi
    print(f"Embedding üretimi başlatıldı, batch boyutu: {batch_size}")
    # embedding'i olmayan haberleri çek
    result = supabase_client.table("news")\
        .select("id, title, content")\
        .is_("content_embedding", "null")\
        .limit(batch_size)\
        .execute()

    news_to_embed = result.data

    if not news_to_embed:
        print("Embedding üretilecek yeni haber bulunamadı.")
        return

    print(f"{len(news_to_embed)} adet haber için embedding üretiliyor...")

    # Metinleri hazırla
    texts = [f"{news['title']} {news['content']}" for news in news_to_embed]

    # Embeddingleri üret
    embeddings = model.encode(texts, convert_to_numpy=True)

    # Her haberin embedding'ini Supabase'e kaydet
    for i, news_item in enumerate(news_to_embed):
        try:
            # Supabase'e kaydederken embedding'i string formatına dönüştürüyoruz
            # Çünkü pgvector, Python listesini doğrudan kabul etmeyebilir.
            # Supabase tarafında 'vector' tipiyle eşleşmesi gerekiyor.
            supabase_client.table("news").update({"content_embedding": embeddings[i].tolist()}).eq("id", news_item["id"]).execute()
            # print(f"  ✓ Embedding kaydedildi: ID {news_item['id']}")
        except Exception as e:
            print(f"Hata: ID {news_item['id']} için embedding kaydedilemedi: {e}")

    print("Embedding üretimi tamamlandı.")

if __name__ == "__main__":
    try:
        embedding_batch()
    except KeyboardInterrupt:
        print("\n\nİşlem kullanıcı tarafından durduruldu")
    except Exception as e:
        print(f"\n Kritik hata: {e}")