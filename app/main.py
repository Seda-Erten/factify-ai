#main.py
from fastapi import FastAPI, BackgroundTasks, HTTPException
from app import news_scraper, embedding
from app.models import News, VerificationRequest, VerificationResponse # VerificationRequest ve VerificationResponse eklendi
from app.db import supabase
from typing import List, Dict, Any, Set, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
import re # Tarih çekmek için basit regex
from openai import OpenAI # OpenAI kütüphanesini import ediyoruz
import numpy as np # Numpy kullanımı için
from app.news_scraper import get_category_from_entry

# embedding.py dosyasındaki yüklü modeli doğrudan kullanıyoruz
embedding_model = embedding.model

app = FastAPI(title="FactCheck AI Backend", version="0.1.0")

# LM Studio istemcisini yapılandır
LLM_BASE_URL = "http://localhost:1234/v1"
LLM_API_KEY = "lm-studio"
LLM_MODEL_NAME = "lm-studio"

llm_client = OpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)

@app.get("/")
async def root():
    return {"message": "FactCheck Backend is running!"}

@app.post("/fetch-news")
async def start_news_fetching(background_tasks: BackgroundTasks):
    background_tasks.add_task(news_scraper.fetch_news)
    return {"message": "News fetching started in the background!"}

@app.post("/generate-embeddings")
async def start_embedding_generation(background_tasks: BackgroundTasks):
    background_tasks.add_task(embedding.embedding_batch, supabase)
    return {"message": "Embedding generation started in the background!"}

async def reclassify_all_news_batch(supabase_client, batch_size: int = 100):
    print("Tüm haberlerin kategorizasyon süreci başlatıldı...")
    offset = 0
    while True:
        # Haberleri parti parti çek
        result = supabase_client.table("news").select("id, title, content, category").range(offset, offset + batch_size - 1).execute()
        news_items = result.data

        if not news_items:
            break # Haber kalmadıysa döngüden çık

        print(f"{offset} - {offset + len(news_items) - 1} arasındaki haberler işleniyor...")

        for news_item in news_items:
            current_category = news_item.get("category")
            
            # get_category_from_entry fonksiyonu news_scraper'dan alınmıştır
            # news_scraper'da model zaten yüklü olduğu için burada tekrar yüklemeye gerek yok
            new_category = get_category_from_entry(
                title=news_item["title"],
                content=news_item["content"],
                source_categories=[] # Bu işlemde kaynak kategorisi yerine metin bazlı kategori belirleme öncelikli
            )

            if new_category and new_category != current_category:
                try:
                    supabase_client.table("news").update({"category": new_category}).eq("id", news_item["id"]).execute()
                    print(f"  Haber ID {news_item["id"]} kategorisi '{current_category}' -> '{new_category}' olarak güncellendi.")
                except Exception as e:
                    print(f"  Haber ID {news_item["id"]} kategorisi güncellenemedi: {e}")

        offset += batch_size
        if len(news_items) < batch_size:
            break # Son partide batch_size'dan az haber varsa döngüden çık

    print("Tüm haberlerin kategorizasyon süreci tamamlandı.")

@app.post("/reclassify-news")
async def start_reclassification(background_tasks: BackgroundTasks):
    background_tasks.add_task(reclassify_all_news_batch, supabase)
    return {"message": "News reclassification started in the background!"}

@app.get("/news", response_model=List[News])
async def get_all_news(limit: int = 10, offset: int = 0):
    result = supabase.table("news").select("*").order("published_at", desc=True).range(offset, offset + limit - 1).execute()
    return result.data

class CategoryUpdateRequest(BaseModel):
    category: str

@app.put("/news/{news_id}/category")
async def update_news_category(news_id: int, request: CategoryUpdateRequest):
    try:
        # Supabase'de haberi güncelle
        response = supabase.table("news").update({"category": request.category}).eq("id", news_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=404, detail="News item not found or category not updated.")
        
        return {"message": f"News item {news_id} category updated to {request.category}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update news category: {e}")

from typing import Tuple # Tuple tipi için
import json # JSON işlemleri için
import time # Zaman ölçümü için

# Gelişmiş tarih çekme fonksiyonu
def extract_dates_from_text(text: str) -> list:
    """Metinden tarihleri çıkarır ve datetime objeleri listesi olarak döner"""
    dates = []
    
    # YYYY-MM-DD formatı
    iso_pattern = r'\b(\d{4}-\d{2}-\d{2})\b'
    # DD.MM.YYYY formatı
    eu_pattern = r'\b(\d{2}\.\d{2}\.\d{4})\b'
    # MM/DD/YYYY formatı
    us_pattern = r'\b(\d{2}/\d{2}/\d{4})\b'
    # Yazılı tarihler (örneğin: 5 Mayıs 2024)
    written_pattern = r'\b(\d{1,2}\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{4})\b'
    
    # Tüm patternleri kontrol et
    for pattern in [iso_pattern, eu_pattern, us_pattern, written_pattern]:
        matches = re.findall(pattern, text)
        for match in matches:
            try:
                if isinstance(match, tuple):
                    date_str = match[0]
                else:
                    date_str = match
                    
                if '-' in date_str:
                    dates.append(datetime.strptime(date_str, '%Y-%m-%d'))
                elif '.' in date_str:
                    dates.append(datetime.strptime(date_str, '%d.%m.%Y'))
                elif '/' in date_str:
                    dates.append(datetime.strptime(date_str, '%m/%d/%Y'))
                else:
                    # Türkçe aylar için özel işleme
                    months_tr = {
                        'Ocak': '01', 'Şubat': '02', 'Mart': '03', 'Nisan': '04',
                        'Mayıs': '05', 'Haziran': '06', 'Temmuz': '07', 'Ağustos': '08',
                        'Eylül': '09', 'Ekim': '10', 'Kasım': '11', 'Aralık': '12'
                    }
                    for tr_month, num_month in months_tr.items():
                        date_str = date_str.replace(tr_month, num_month)
                    dates.append(datetime.strptime(date_str, '%d %m %Y'))
            except ValueError:
                continue
    
    return dates

def calculate_temporal_score(query_dates: list, news_date_str: str) -> float:
    """Zamansal skoru hesaplar"""
    if not query_dates or not news_date_str:
        return 1.0  # Tarih bilgisi yoksa tam puan
        
    try:
        # Haber tarihini parse et
        if news_date_str.endswith('Z'):
            news_date = datetime.fromisoformat(news_date_str[:-1])
        else:
            news_date = datetime.fromisoformat(news_date_str.replace('Z', '+00:00'))
        
        # En yakın tarihe göre skor hesapla
        min_diff = min([abs((news_date.date() - q_date.date()).days) for q_date in query_dates])
        
        # Gelişmiş zamansal skorlama:
        # 1 gün içindeyse: 1.0 (tam uyum)
        # 3 gün içindeyse: 0.9
        # 7 gün içindeyse: 0.8
        # 14 gün içindeyse: 0.7
        # 30 gün içindeyse: 0.6
        # 90 gün içindeyse: 0.4
        # 180 gün içindeyse: 0.2
        # Daha eski: 0.1
        
        if min_diff <= 1:
            return 1.0
        elif min_diff <= 3:
            return 0.9
        elif min_diff <= 7:
            return 0.8
        elif min_diff <= 14:
            return 0.7
        elif min_diff <= 30:
            return 0.6
        elif min_diff <= 90:
            return 0.4
        elif min_diff <= 180:
            return 0.2
        else:
            return 0.1
            
    except ValueError as e:
        print(f"Tarih parse hatası: {e}")
        return 0.5  # Tarih parse edilemezse orta puan

def decompose_claims_with_llm(text: str, llm_client) -> list:
    """LLM kullanarak metni atomik iddialara ayırır"""
    try:
        prompt = f"""Aşağıdaki metni anlamlı ve doğrulanabilir iddialara ayır. ÖNEMLİ: İlgili bilgileri birleştir, çok küçük parçalara bölme. Örneğin "X olayı Y yerde oldu ve Z ekipleri sevk edildi" gibi birleşik cümleler tek bir iddia olabilir. Sadece birbirinden tamamen bağımsız, farklı konuları içeren iddiaları ayır.
        
Metin: {text}

Yanıtı aşağıdaki JSON formatında ver:
{{
    "claims": [
        "iddia 1",
        "iddia 2",
        ...
    ]
}}

Sadece JSON formatında yanıt ver. Maksimum 3-4 iddia üret, çok fazla parçalama. İlgili bilgileri birleştir:"""
        
        completion = llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen bir haber doğrulama asistanısın. Metinleri atomik iddialara ayırmakla görevlisin."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=500
        )
        
        response_content = completion.choices[0].message.content
        # JSON parse etmeyi dene
        try:
            result = json.loads(response_content)
            return result.get("claims", [])
        except json.JSONDecodeError:
            # Eğer JSON parse edilemezse, satır satır ayır
            claims = [line.strip().strip('"').strip('-').strip() for line in response_content.split('\n') if line.strip()]
            return [claim for claim in claims if len(claim) > 10]  # Kısa olanları filtrele
            
    except Exception as e:
        print(f"LLM iddia ayrıştırmasında hata: {e}")
        return [text]  # Hata durumunda orijinal metni tek iddia olarak döndür

def verify_single_claim(claim: str, supabase_client) -> dict:
    """Tek bir iddianın doğrulanmasını yapar"""
    try:
        # Katman 1: Semantik Vektörleştirme
        query_embedding = embedding_model.encode(claim, convert_to_numpy=True).tolist()
        
        # Katman 2: Benzerlik Hesaplama
        rpc_result = supabase_client.rpc(
            "match_news_embeddings",
            {"query_embedding": query_embedding, "match_threshold": 0.4, "match_count": 10}
        ).execute()
        
        similar_news = rpc_result.data if rpc_result.data else []
        
        if not similar_news:
            return {
                "claim": claim,
                "confidence_score": 0.3,  # Düşük güven skoru
                "explanation": "Bu iddia ile ilgili benzer haber bulunamadı.",
                "similar_news_count": 0,
                "source_diversity": 0,
                "temporal_score": 0.0
            }
        
        # Katman 3: Çapraz Kaynak Doğrulama
        unique_sources = set(item["source_id"] for item in similar_news)
        source_diversity_score = min(len(unique_sources) / 3.0, 1.0)  # 3+ kaynak ideal
        
        # Katman 4: Zamansal Tutarlılık Analizi
        claim_dates = extract_dates_from_text(claim)
        temporal_scores = []
        for news_item in similar_news:
            temporal_scores.append(calculate_temporal_score(claim_dates, news_item["published_at"]))
        
        avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
        
        # Benzerlik skoru
        avg_similarity = 1 - (sum(item.get('distance', 0.5) for item in similar_news) / len(similar_news))
        
        # Ağırlıklı skor hesaplama
        confidence_score = (
            avg_similarity * 0.4 +  # Benzerlik etkisi
            source_diversity_score * 0.3 +  # Kaynak çeşitliliği etkisi
            avg_temporal_score * 0.3  # Zamansal tutarlılık etkisi
        )
        
        return {
            "claim": claim,
            "confidence_score": min(confidence_score, 1.0),
            "explanation": f"Benzer haber sayısı: {len(similar_news)}, Kaynak çeşitliliği: {len(unique_sources)}, Ortalama benzerlik: {avg_similarity:.2f}",
            "similar_news_count": len(similar_news),
            "source_diversity": len(unique_sources),
            "temporal_score": avg_temporal_score
        }
        
    except Exception as e:
        print(f"Tek iddia doğrulamasında hata: {e}")
        return {
            "claim": claim,
            "confidence_score": 0.2,
            "explanation": f"Doğrulama sırasında hata oluştu: {str(e)}",
            "similar_news_count": 0,
            "source_diversity": 0,
            "temporal_score": 0.0
        }

def calculate_verification_metrics(similar_news_items: list, source_diversity_score: float, 
                                temporal_score: float, llm_score: float) -> dict:
    """Doğrulama metriklerini hesaplar"""
    # Gelişmiş metrik hesaplama
    
    # True positives: Benzer haberlerin sayısı
    tp = len(similar_news_items)
    
    # False positives: Yüksek benzerlikli ama düşük kaynak çeşitliliği olan haberler
    fp = max(0, int(tp * (1 - source_diversity_score)))
    
    # False negatives: Düşük benzerlikli ama yüksek kaynak çeşitliliği olan haberler
    fn = max(0, int(tp * (1 - temporal_score)))
    
    # True negatives: Doğru reddedilen iddialar (düşük LLM skoru olanlar)
    tn = max(0, int(tp * (1 - llm_score)))
    
    # Precision: Doğru pozitifler / (Doğru pozitifler + Yanlış pozitifler)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    
    # Recall: Doğru pozitifler / (Doğru pozitifler + Yanlış negatifler)
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    
    # F1 Score: Harmonik ortalama
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    
    # Accuracy: (TP + TN) / (TP + TN + FP + FN)
    accuracy = (tp + tn) / (tp + tn + fp + fn) if (tp + tn + fp + fn) > 0 else 0
    
    # Specificity: TN / (TN + FP)
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0
    
    # Matthews Correlation Coefficient (MCC) - Dengeli metrik
    mcc_numerator = (tp * tn) - (fp * fn)
    mcc_denominator = ((tp + fp) * (tp + fn) * (tn + fp) * (tn + fn)) ** 0.5
    mcc = mcc_numerator / mcc_denominator if mcc_denominator > 0 else 0
    
    return {
        "precision": round(precision, 3),
        "recall": round(recall, 3),
        "f1_score": round(f1_score, 3),
        "accuracy": round(accuracy, 3),
        "specificity": round(specificity, 3),
        "mcc": round(mcc, 3)  # Matthews Correlation Coefficient
    }

def calculate_single_claim_metrics(similar_news: list, source_diversity: int, 
                                temporal_score: float, confidence_score: float) -> dict:
    """Tek iddia için metrik hesaplar"""
    # Basit metrik hesaplama
    tp = len(similar_news)
    fp = max(0, 3 - tp)
    fn = max(0, 1 - source_diversity)
    
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    accuracy = confidence_score
    
    return {
        "precision": round(precision, 3),
        "recall": round(recall, 3),
        "f1_score": round(f1_score, 3),
        "accuracy": round(accuracy, 3)
    }

def generate_xai_explanation_with_llm(claim_verifications: list, confidence_score: float, llm_client, duplicate_info: dict = None) -> str:
    """LLM kullanarak detaylı XAI açıklaması üretir"""
    try:
        # İddia doğrulama sonuçlarını özetle
        claim_summaries = []
        for verification in claim_verifications:
            claim_summaries.append(
                f"İddia: '{verification.get('claim', '')[:50]}...', "
                f"Güven Skoru: {verification.get('confidence_score', 0.0):.2f}, "
                f"Benzer Haber Sayısı: {verification.get('similar_news_count', 0)}, "
                f"Kaynak Çeşitliliği: {verification.get('source_diversity', 0)}"
            )
        
        claims_text = "\n".join(claim_summaries)
        
        duplicate_warning = ""
        if duplicate_info:
            duplicate_warning = f"\n\nÖNEMLİ: Bu haber, veritabanında bulunan bir haberle neredeyse birebir aynıdır (benzerlik: {duplicate_info['similarity']:.1%}). Haber ID: {duplicate_info['news_id']}, Başlık: '{duplicate_info['title']}'. Bu durum, haberin daha önce yayınlanmış olabileceğini veya çok benzer bir versiyonunun mevcut olduğunu gösterir."
        
        prompt = f"""Aşağıdaki genel güven skoru ve iddiaların doğrulanma sonuçlarını kullanarak, bu haberin güvenilirliğini açıklayan, anlaşılır ve akıcı Türkçe bir metin oluştur. Herhangi bir giriş cümlesi kullanmadan doğrudan konuya gir. Max 300 kelime.
        
Genel Güven Skoru: {confidence_score:.2f}/100{duplicate_warning}

İddia Doğrulama Sonuçları:
{claims_text}

Lütfen şu unsurlara odaklanarak açıklayıcı bir metin üret:
1. Genel güven skorunun ne anlama geldiğini
2. Hangi iddiaların daha güvenilir olduğunu ve nedenini (benzer haber sayısı, kaynak çeşitliliği gibi metrikleri kullanarak)
3. Sistemin hangi kaynaklara ve tarihlere dayandığını (varsa)
4. Kullanıcının dikkat etmesi gereken noktaları (örneğin, düşük kaynak çeşitliliği varsa veya duplicate haber tespit edildiyse)

Yanıtı doğal, akıcı Türkçe dilde ver:"""
        
        completion = llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen bir haber doğrulama sistemi açıklaması yapan yapay zekâsın. Kullanıcıya teknik detayları anlaşılır şekilde aktarmalısın."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=800
        )
        
        return completion.choices[0].message.content.strip()
        
    except Exception as e:
        print(f"LLM ile XAI açıklaması üretilemedi: {e}")
        # LLM çalışmazsa, elimizdeki metriklere göre açıklayıcı bir fallback üret
        pieces = []
        pieces.append(f"Genel güven skoru {confidence_score:.2f}/100; bu değer, haberin genel olarak ne kadar güvenilir görüldüğünü özetler.")
        
        if duplicate_info:
            pieces.append(f"ÖNEMLİ: Bu haber, veritabanında bulunan bir haberle neredeyse birebir aynıdır (benzerlik: {duplicate_info['similarity']:.1%}). Haber ID: {duplicate_info['news_id']}, Başlık: '{duplicate_info['title']}'. Bu durum, haberin daha önce yayınlanmış olabileceğini veya çok benzer bir versiyonunun mevcut olduğunu gösterir.")
        
        if claim_verifications:
            pieces.append(f"Sistem metni {len(claim_verifications)} ayrı iddia olarak analiz etti.")
            # En yüksek ve en düşük skorlu iddiaları bul
            sorted_claims = sorted(
                claim_verifications,
                key=lambda v: v.get('confidence_score', 0.0),
                reverse=True
            )
            best = sorted_claims[0]
            worst = sorted_claims[-1]
            pieces.append(
                f"En güçlü iddia: '{best.get('claim', '')[:60]}...' (güven skoru: {best.get('confidence_score', 0.0):.2f})."
            )
            if best is not worst:
                pieces.append(
                    f"En zayıf iddia: '{worst.get('claim', '')[:60]}...' (güven skoru: {worst.get('confidence_score', 0.0):.2f})."
                )
            # Benzer haber ve kaynak çeşitliliği özeti
            total_similar = sum(v.get('similar_news_count', 0) for v in claim_verifications)
            avg_sources = np.mean([v.get('source_diversity', 0) for v in claim_verifications])
            pieces.append(
                f"Toplam benzer haber sayısı yaklaşık {total_similar} ve iddia başına ortalama kaynak çeşitliliği {avg_sources:.2f} civarındadır."
            )
        else:
            pieces.append("Metinden ayrı iddialar çıkarılamadı; sistem metni tek bir bütün olarak değerlendirdi.")

        pieces.append(
            "Kaynak sayısı ve çeşitliliği arttıkça güven skoru yükselir; benzer haber bulunamayan veya az kaynaktan gelen iddialarda güven skoru düşer."
        )
        return " ".join(pieces)

@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    start_time = time.time()  # İşlem süresini ölçmeye başla
    if not embedding_model:
        raise HTTPException(status_code=500, detail="Embedding model not loaded.")

    # Katman 1: Semantik Vektörleştirme
    print("Layer 1: Semantic Vectorization - Metin vektörleştiriliyor...")
    query_embedding = embedding_model.encode(request.text, convert_to_numpy=True).tolist()
    print(f"Layer 1: Semantic Vectorization - Embedding boyutu: {len(query_embedding)}")

    # Katman 2: Benzerlik Hesaplama (pgvector kullanarak)
    try:
        rpc_result = supabase.rpc(
            "match_news_embeddings", \
            {"query_embedding": query_embedding, "match_threshold": 0.4, "match_count": 10}\
        ).execute()
        
        raw_similar_news_data = rpc_result.data if rpc_result.data else [] # Yeni değişken tanımlandı
        # Verinin gerçekten bir liste olduğundan emin ol
        if not isinstance(raw_similar_news_data, list):
            raw_similar_news_data = []
        print(f"Layer 2: Similarity Calculation - {len(raw_similar_news_data)} benzer haber bulundu.")

        similar_news_items = [] # Boş liste başlangıçta tanımlandı
        if raw_similar_news_data:
            for item in raw_similar_news_data:
                # item'ın gerçekten bir sözlük olduğundan emin ol
                if isinstance(item, dict):
                    distance = item.get('distance', 1.0)
                    # distance'ın sayısal bir değer olduğundan emin ol
                    if isinstance(distance, (int, float)):
                        similarity_score = 1 - distance
                    else:
                        similarity_score = 0.0
                    similar_news_items.append({
                        "id": item["id"],
                        "title": item["title"],
                        "url": item["url"],
                        "content": item["content"],
                        "category": item["category"],
                        "published_at": item["published_at"],
                        "source_id": item["source_id"],
                        "semantic_similarity_score": similarity_score
                    })
        # else bloğu kaldırıldı, çünkü similar_news_items zaten boş liste olarak başlatıldı.

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Benzer haberler çekilirken hata oluştu: {e}")

    # Katman 3: Çapraz Kaynak Doğrulama
    print("Layer 3: Cross-Source Verification - Kaynak çeşitliliği analiz ediliyor...")
    unique_source_ids: Set[str] = set()
    source_reliability_scores = []
    
    # Kaynakların güvenilirlik skorlarını al
    for news_item in similar_news_items:
        source_id = news_item["source_id"]
        unique_source_ids.add(source_id)
        
        # Kaynağın güvenilirlik skorunu veritabanından al
        try:
            source_result = supabase.table("sources").select("reliability_score").eq("id", source_id).execute()
            if source_result.data and isinstance(source_result.data, list) and len(source_result.data) > 0:
                # source_result.data[0]'ın gerçekten bir sözlük olduğundan emin ol
                if isinstance(source_result.data[0], dict):
                    reliability = source_result.data[0].get("reliability_score", 0.5)
                    # Güvenilirlik skorunu 0-1 aralığına sınırla
                    try:
                        reliability = float(str(reliability))
                        reliability = max(0.0, min(1.0, reliability))
                    except (ValueError, TypeError):
                        reliability = 0.5  # Geçersiz değer durumunda varsayılan
                    source_reliability_scores.append(reliability)
                else:
                    source_reliability_scores.append(0.5)  # Varsayılan değer
            else:
                source_reliability_scores.append(0.5)  # Varsayılan değer
        except Exception as e:
            print(f"Kaynak güvenilirlik skoru alınırken hata: {e}")
            source_reliability_scores.append(0.5)  # Varsayılan değer
    
    # Kaynak çeşitliliği skoru (3+ kaynak ideal)
    source_diversity_score = min(len(unique_source_ids) / 3.0, 1.0)
    
    # Ortalama kaynak güvenilirlik skoru
    avg_source_reliability = sum(source_reliability_scores) / len(source_reliability_scores) if source_reliability_scores else 0.5
    print(f"Layer 3: Cross-Source Verification - {len(unique_source_ids)} farklı kaynak, Kaynak çeşitliliği skoru: {source_diversity_score:.2f}, Ortalama güvenilirlik: {avg_source_reliability:.2f}")

    # Katman 4: Zamansal Tutarlılık Analizi (Geliştirilmiş)
    query_dates = extract_dates_from_text(request.text)
    temporal_scores = []
    
    if query_dates and similar_news_items:
        for news_item in similar_news_items:
            news_published_at_str = news_item.get("published_at")
            temporal_scores.append(calculate_temporal_score(query_dates, news_published_at_str))
    
    # Ortalama zamansal skor
    avg_temporal_score = sum(temporal_scores) / len(temporal_scores) if temporal_scores else 1.0
    temporal_penalty_score = 1.0 - avg_temporal_score
    print(f"Layer 4: Temporal Consistency Analysis - Zamansal Ceza Skoru: {temporal_penalty_score:.2f}")

    # Layer 5: LLM-Based Claim Parsing (Geliştirilmiş)
    llm_claim_analysis_score = 0.5 # Varsayılan değer
    xai_llm_analysis = ""
    decomposed_claims = []
    claim_verifications = []

    try:
        print("Layer 5: LLM-Based Claim Parsing - LLM ile iddia analizi başlatılıyor...")
        
        # Metni atomik iddialara ayır
        decomposed_claims = decompose_claims_with_llm(request.text, llm_client)
        print(f"Layer 5: LLM-Based Claim Parsing - Ayrıştırılan iddia sayısı: {len(decomposed_claims)}")
        
        # Her iddia için ayrı doğrulama yap
        for claim in decomposed_claims:
            verification_result = verify_single_claim(claim, supabase)
            claim_verifications.append(verification_result)
        
        # İddia skorlarını ağırlıklı ortalama ile hesapla (en düşük skor da dikkate alınır ama tek başına belirleyici değil)
        if claim_verifications:
            claim_scores = [v.get("confidence_score", 0.0) for v in claim_verifications]
            min_claim_score = min(claim_scores)
            avg_claim_score = sum(claim_scores) / len(claim_scores) if claim_scores else 0.0
            # Ağırlıklı ortalama: %70 ortalama, %30 minimum (düşük skorlu iddialar da önemli ama tek başına belirleyici değil)
            llm_claim_analysis_score = (avg_claim_score * 0.7) + (min_claim_score * 0.3)
            
            # Detaylı XAI açıklaması
            explanations = []
            for verification in claim_verifications:
                explanations.append(f"'{verification.get('claim', '')[:50]}...' iddiası için güven skoru: {verification.get('confidence_score', 0.0):.2f}")
            
            xai_llm_analysis = "İddia Ayrıştırma Sonuçları: " + "; ".join(explanations)
        else:
            xai_llm_analysis = "LLM analizi yapıldı ancak ayrı ayrı iddialar doğrulanamadı."
            
        print(f"Layer 5: LLM-Based Claim Parsing - Analiz tamamlandı, Skor: {llm_claim_analysis_score:.2f}")

    except Exception as e:
        print(f"Layer 5: LLM-Based Claim Parsing - LLM çağrısında hata oluştu: {e}")
        llm_claim_analysis_score = 0.3 # Hata durumunda düşük skor
        xai_llm_analysis = f"LLM analizi hatası: {e}"

    # Layer 6: Final Decision and XAI Engine (Geliştirilmiş)
    print("Layer 6: Final Decision & XAI Generation - Genel güven skoru hesaplanıyor...")
    # Skorları birleştirerek genel bir güven skoru hesapla (geliştirilmiş ağırlıklar)
    # Kullanıcı metni habere çok benziyorsa benzerliğe daha fazla ağırlık veriyoruz.
    weights = {
        "similarity": 0.4,
        "source_diversity": 0.2,
        "source_reliability": 0.15,
        "temporal_consistency": 0.1,
        "llm_analysis": 0.15
    }

    # Similarity skoru: semantic_similarity_score zaten 0-1 aralığında
    avg_similarity = np.mean([n["semantic_similarity_score"] for n in similar_news_items]) if similar_news_items else 0.0
    similarity_score_normalized = float(avg_similarity)

    confidence_score = (
        similarity_score_normalized * weights["similarity"] +
        source_diversity_score * weights["source_diversity"] +
        avg_source_reliability * weights["source_reliability"] +
        avg_temporal_score * weights["temporal_consistency"] +
        llm_claim_analysis_score * weights["llm_analysis"]
    ) * 100  # 0-100 arası bir skor için

    # Duplicate detection: Eğer kullanıcı metni, bulunan haberlerden birine neredeyse birebir benziyorsa
    duplicate_detected = False
    duplicate_info = None
    if similar_news_items:
        max_similarity = max(n["semantic_similarity_score"] for n in similar_news_items)
        if max_similarity >= 0.95:
            # Çok yüksek benzerlik - muhtemelen aynı haber veya çok benzer bir versiyonu
            duplicate_detected = True
            duplicate_news = next(n for n in similar_news_items if n["semantic_similarity_score"] == max_similarity)
            duplicate_info = {
                "news_id": duplicate_news["id"],
                "title": duplicate_news["title"],
                "url": duplicate_news["url"],
                "similarity": max_similarity
            }
            # Çok yüksek benzerlik durumunda, en az %85 güven tabanı olsun
            boosted_floor = max_similarity * 100 * 0.9  # örn. 0.95 -> 85.5
            confidence_score = max(confidence_score, boosted_floor)
        elif max_similarity >= 0.9:
            # Yüksek benzerlik durumunda, en az %85 güven tabanı olsun
            boosted_floor = max_similarity * 100 * 0.9  # örn. 0.95 -> 85.5
            confidence_score = max(confidence_score, boosted_floor)

    # LLM tabanlı detaylı XAI açıklaması üret
    print("Layer 6: Final Decision & XAI Generation - XAI açıklaması üretiliyor...")
    llm_xai_explanation = generate_xai_explanation_with_llm(claim_verifications, float(confidence_score), llm_client, duplicate_info)
    
    # Geliştirilmiş XAI açıklaması
    xai_explanation = llm_xai_explanation
    print(f"Layer 6: Final Decision & XAI Generation - Tamamlandı, Genel güven skoru: {confidence_score:.2f}/100")

    # Metrikleri hesapla
    processing_time_ms = int((time.time() - start_time) * 1000)
    metrics_data = calculate_verification_metrics(
        similar_news_items, source_diversity_score, 
        avg_temporal_score, llm_claim_analysis_score
    )
    metrics_data["processing_time_ms"] = processing_time_ms

    return {
        "message": "Verification process completed",
        "query_embedding": query_embedding,
        "similar_news": similar_news_items,
        "source_diversity_score": source_diversity_score,
        "temporal_penalty_score": temporal_penalty_score,
        "llm_claim_analysis_score": llm_claim_analysis_score,
        "confidence_score": confidence_score,
        "xai_explanation": xai_explanation,
        "metrics": metrics_data
    }
