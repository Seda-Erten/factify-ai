
import os
from supabase import create_client, Client
from dotenv import load_dotenv

# .env dosyalarını yükle
load_dotenv(".env.local")
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def export_data():
    print("🚀 Veritabanından haberler çekiliyor...")
    
    # Tüm haberleri çek (Başlık ve İçerik)
    # Not: Supabase bir seferde max 1000 satır verebilir, bu yüzden loop ile çekeceğiz
    all_text = []
    offset = 0
    batch_size = 1000
    
    while True:
        res = supabase.table("news").select("title, content").range(offset, offset + batch_size - 1).execute()
        if not res.data:
            break
        
        for row in res.data:
            title = row.get("title", "")
            content = row.get("content", "")
            if title: all_text.append(title)
            if content: all_text.append(content[:500]) # Cümle bazlı eğitim için ilk 500 karakter yeterli
            
        print(f"✅ {len(all_text)} satır metin toplandı...")
        if len(res.data) < batch_size:
            break
        offset += batch_size

    # Dosyaya yaz
    output_file = "egitim_verisi.txt"
    with open(output_file, "w", encoding="utf-8") as f:
        for line in all_text:
            # Temizlik: Yeni satırları kaldır, boşlukları düzenle
            clean_line = line.replace("\n", " ").strip()
            if len(clean_line) > 20: # Çok kısa satırları alma
                f.write(clean_line + "\n")
                
    print(f"\n🎉 İŞLEM TAMAMLANDI!")
    print(f"📁 '{output_file}' dosyası oluşturuldu.")
    print(f"📊 Toplam {len(all_text)} satır veri eğitim için hazır.")

if __name__ == "__main__":
    export_data()
