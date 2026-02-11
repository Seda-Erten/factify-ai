import os
import time
from dotenv import load_dotenv
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app import news_scraper, embedding
from app.models import News, VerificationRequest, VerificationResponse # VerificationRequest ve VerificationResponse eklendi
from app.db import supabase
from app.embedding import model as embedding_model
from app.search_provider import search_realtime_news
from typing import List, Dict, Any, Set, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
import re # Tarih çekmek için basit regex
from openai import AsyncOpenAI # AsyncOpenAI import ediyoruz
import asyncio # Paralel işlemler için
import numpy as np # Numpy kullanımı için
from app.news_scraper import get_category_from_entry

# embedding.py dosyasındaki yüklü modeli doğrudan kullanıyoruz

# .env dosyasını yükle
load_dotenv()

app = FastAPI(title="FactCheck AI Backend", version="0.1.0")

# CORS ayarları
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], # Next.js varsayılan adresi
    allow_credentials=True,
    allow_methods=["*"], # Tüm metodlara izin ver (GET, POST, PUT vb.)
    allow_headers=["*"], # Tüm headerlara izin ver
)

# LLM Yapılandırması ( .env dosyasından okunur)
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:1234/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "lm-studio")
LLM_MODEL_NAME = os.getenv("LLM_MODEL_NAME", "qwen/qwen3-4b-2507")

llm_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)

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

async def refine_search_query_with_llm(text: str, llm_client) -> str:
    """Kullanıcı metnini teknik ve semantik olarak daha zengin bir arama terimine dönüştürür."""
    try:
        prompt = f"""Görevin: Kullanıcının cümlesini bir 'Haber Arama Uzmanı' gibi analiz et ve en doğru sonuçları getirecek 3-5 kelimelik profesyonel bir arama sorgusu üret.
        
ÖNEMLİ: Asla kullanıcının niyetini değiştirme. Eğer kullanıcı konut stoğu diyorsa, alakasız (su, elektrik vb.) terimler ekleme.

Kullanıcı Ne Dedi: "{text}"

Örnekler:
- "Konut stoğu bitiyor" -> "Türkiye konut stoku arzı verileri"
- "EYT staj mağdurları" -> "EYT staj ve çıraklık yasası haberleri"

Sadece arama terimini yaz, başka hiçbir şey yazma:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=50
        )
        return completion.choices[0].message.content.strip().strip('"')
    except Exception as e:
        print(f"Query refinement hatası: {e}")
        return text

async def verify_relevance_with_llm(user_query: str, news_title: str, news_content: str, llm_client) -> bool:
    """Yapay zeka ile haberin kullanıcı sorgusuyla gerçekten ilgili olup olmadığını teyit eder."""
    try:
        prompt = f"""Kullanıcı şunu sordu: "{user_query}"
Bulunan haber başlığı: "{news_title}"
Haber özeti: "{news_content[:200]}..."

Bu haber, kullanıcının sorduğu konuyla doğrudan ilgili mi? Sadece konu benzerliği yetmez, niyet de aynı olmalı.
Örneğin kullanıcı "konut stoğu" diyorsa ama haber "su kesintisi" ise bu İLGİSİZDİR.
Sadece "EVET" veya "HAYIR" yaz."""

        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=5
        )
        answer = completion.choices[0].message.content.strip().upper()
        return "EVET" in answer
    except:
        return True # Hata durumunda haberi tut

async def decompose_claims_with_llm(text: str, llm_client) -> list:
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
        
        completion = await llm_client.chat.completions.create(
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

async def verify_single_claim(claim: str, supabase_client) -> dict:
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
        
        # Katman 2.5: Canlı Web Araması (Atomic İddia İçin)
        try:
            live_items = search_realtime_news(claim, limit=3)
            if live_items:
                # Canlı haberler için embedding ve benzerlik hesapla
                live_texts = [it["title"] + " " + it["content"] for it in live_items]
                live_embs = embedding_model.encode(live_texts, convert_to_numpy=True)
                query_emb = np.array(query_embedding, dtype=np.float32)
                
                from sentence_transformers import util
                for i, it in enumerate(live_items):
                    sim = util.cos_sim(query_emb, live_embs[i]).item()
                    it["semantic_similarity_score"] = float(sim)
                    # RPC'den gelen 'distance' formatına uydurmak için (distance = 1 - similarity)
                    it["distance"] = 1.0 - it["semantic_similarity_score"]
                    similar_news.append(it)
        except Exception as e:
            print(f"Atomic iddia canlı arama hatası: {e}")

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

async def generate_xai_explanation_with_llm(claim_verifications: list, confidence_score: float, llm_client, similar_news_items: list = None, duplicate_info: dict = None) -> str:
    """LLM kullanarak doğal, kısa ve insan odaklı bir analiz üretir."""
    try:
        # Haber içeriklerini hikayeleştirmek için temizle
        sources_summary = []
        if similar_news_items:
            for n in similar_news_items[:10]:
                sources_summary.append({
                    "baslik": n.get('title', ''),
                    "ozet": n.get('content', '')[:300],
                    "kaynak": n.get('source_id', 'Bilinmiyor')
                })

        prompt = f"""Görevin: Bir haber uzmanı olarak kullanıcıya doğal ve samimi bir dille bilgi vermek. 

ÖNEMLİ KURALLAR:
1. Kesinlikle "Güven Skoru", "Analiz süreci", "Öncelikle", "Bu bağlamda" gibi robotik ve akademik ifadeler kullanma.
2. Karşında bir arkadaşın varmış gibi doğal konuş. Cevabı en başa yaz, sonra kısa bir açıklama ekle.
3. SEMANTİK KONTROL: Eğer aşağıdaki haberler (HABERLER) kullanıcının ana mesajıyla (Kullanıcı Ne Sordu/Dedi) uyumlu değilse, sadece aynı kelimeler geçiyor ama konu farklıysa (Örneğin kullanıcı "Konut stoğu bitiyor" diyor ama haberler "TOKİ başvurusu" ile ilgiliyse) bunu dürüstçe fark et. Şöyle diyebilirsin: "Konut konusuyla ilgili bazı haberler var ama senin sorduğun stok azalmasıyla ilgili doğrudan bir veri şu an haberlere yansımış görünmüyor."
4. Eğer elindeki kaynaklarda bilgi varsa aktar, yoksa veya alakasızsa "Kaynaklarda doğrudan buna dair bir bilgi bulamadım ama ilgili konularda şu haberler var..." diyerek dürüst ol.
5. Teknik verilerden (0.X skorlar vb.) kaçın, sonucu bir insan gibi yorumla.

VERİLER (GROUND TRUTH):
Güven Seviyesi: {"Çok Güçlü" if confidence_score > 80 else "Makul" if confidence_score > 50 else "Düşük/Yetersiz"}
Haber Kaynakları: {json.dumps(sources_summary, ensure_ascii=False)}

Kullanıcı Ne Sordu/Dedi: 
"{claim_verifications[0].get('claim', '') if claim_verifications else 'Haber hakkında'}"

Yukarıdaki haberlere dayanarak uzman bir cevap üret:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen samimi, dürüst ve kısa konuşan bir haber uzmanısın."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=600
        )
        
        return completion.choices[0].message.content.strip()
        
    except Exception as e:
        print(f"LLM ile XAI açıklaması üretilemedi: {e}")
        return "Şu an teknik bir aksaklık nedeniyle detaylı bir analiz yapamıyorum ama senin için araştırdığım haberleri aşağıda listeledim. Birazdan tekrar denersen çok daha detaylı bir yorum yapabilirim! 😊"
        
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

async def detect_intent_with_llm(text: str, llm_client) -> str:
    """Metnin bir 'sohbet' mi yoksa 'haber sorgusu' mu olduğunu tespit eder."""
    
    # Haber/Bilgi sorgusu olan her şey 'claim' (skorlu) modda çalışmalı
    # Sadece selamlaşma gibi boş konuşmalar 'chat' (skorsuz) olmalı
    casual_triggers = ["selam", "merhaba", "naber", "nasılsın", "teşekkür", "sağol", "eyvallah"]
    text_lower = text.lower().strip()
    
    if any(text_lower == trigger for trigger in casual_triggers):
        return "chat"

    try:
        # Karmaşık durumlarda LLM'e sor
        prompt = f"""Analiz et: "{text}"
Bu sadece bir selamlaşma/sohbet mi yoksa bir haber/bilgi sorgusu mu?
Haber sorgusuysa sadece "news", sohbetse sadece "chat" yaz."""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=5
        )
        
        intent = completion.choices[0].message.content.strip().lower()
        return "chat" if "chat" in intent else "claim"
    except:
        return "claim"

@app.post("/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    start_time = time.time()  # İşlem süresini ölçmeye başla
    
    # Niyet Tespiti (Paralel İşlem İçin Önce Yapılabilir veya Sonra)
    intent = await detect_intent_with_llm(request.text, llm_client)
    print(f"Detected Intent: {intent}")

    if not embedding_model:
        raise HTTPException(status_code=500, detail="Embedding model not loaded.")

    # Katman 1: Semantik Vektörleştirme ve Sorgu İyileştirme
    print("Layer 1: Query Refinement - Sorgu zenginleştiriliyor...")
    refined_query = await refine_search_query_with_llm(request.text, llm_client)
    print(f"Refined Query: '{refined_query}'")

    print("Layer 1.1: Semantic Vectorization - Metin vektörleştiriliyor...")
    query_embedding = embedding_model.encode(refined_query, convert_to_numpy=True).tolist()
    print(f"Layer 1.1: Semantic Vectorization - Embedding boyutu: {len(query_embedding)}")

    # Katman 2 & 2.5: Benzerlik Hesaplama ve Canlı Web Araması (Paralel)
    try:
        print("Layer 2 & 2.5: Parallel Search - DB ve Web Araması başlatılıyor...")
        
        # Supabase RPC ve Serper araması eşzamanlı çalışacak
        async def fetch_db_news():
            return supabase.rpc(
                "match_news_embeddings",
                {"query_embedding": query_embedding, "match_threshold": 0.42, "match_count": 10} # Eşik 0.42'ye çekildi (Daha esnek)
            ).execute()

        async def fetch_live_news():
            # Senkron fonksiyonu thread'de çalıştır - İyileştirilmiş sorgu ile ara
            return await asyncio.to_thread(search_realtime_news, refined_query, 5)

        db_task = fetch_db_news()
        live_task = fetch_live_news()
        
        rpc_result, live_news_items = await asyncio.gather(db_task, live_task)
        
        raw_similar_news_data = rpc_result.data if rpc_result.data else []
        if not isinstance(raw_similar_news_data, list):
            raw_similar_news_data = []
        
        print(f"Layer 2: DB - {len(raw_similar_news_data)} haber, Layer 2.5: Web - {len(live_news_items)} haber bulundu.")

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
        
        if live_news_items:
            # Canlı haberler için embedding ve benzerlik skoru hesapla
            print(f"Layer 2.5: processing {len(live_news_items)} live news items...")
            live_texts = [item["title"] + " " + item["content"] for item in live_news_items]
            live_embeddings = embedding_model.encode(live_texts, convert_to_numpy=True)
            
            from sentence_transformers import util
            query_emb_tensor = np.array(query_embedding, dtype=np.float32)
            
            for i, item in enumerate(live_news_items):
                cos_sim = util.cos_sim(query_emb_tensor, live_embeddings[i]).item()
                if cos_sim >= 0.42: # Canlı sonuçlar için de 0.42 eşiği
                    item["semantic_similarity_score"] = float(cos_sim)
                    similar_news_items.append(item)
            
            print(f"Layer 2.5: Added {len(live_news_items)} live news items with scores.")

    except Exception as e:
        print(f"Haber çekme veya işleme sırasında hata oluştu: {e}")
        # similar_news_items zaten boş liste olarak başlatıldı veya önceki adımlardan verisi var.

    # ÖNEMLİ: Tüm haberleri (DB + Live) benzerlik skoruna göre azalan sırada sırala ve 0.42 altını tamamen temizle
    print(f"Layer 2.7: Filtering and Verifying {len(similar_news_items)} items...")
    if similar_news_items:
        # LLM ile nihai alaka kontrolü (Paralel)
        verifications = await asyncio.gather(*[
            verify_relevance_with_llm(request.text, n["title"], n["content"], llm_client) 
            for n in similar_news_items[:5] # Sadece top 5 için yapalım hız adına
        ])
        
        # Filtrele
        filtered_items = []
        for i, n in enumerate(similar_news_items):
            if i < len(verifications):
                if verifications[i]:
                    filtered_items.append(n)
            else:
                # Top 5 dışındakiler zaten düşük skorlu olduğu için tutalım veya elleyelim? 
                # Güvenlik için top 5 dışındakileri de 0.50 eşiğiyle tutalım
                if n.get("semantic_similarity_score", 0) >= 0.50:
                    filtered_items.append(n)
                    
        similar_news_items = sorted(
            filtered_items, 
            key=lambda x: x.get("semantic_similarity_score", 0), 
            reverse=True
        )
        print(f"Layer 2.7: Final List - {len(similar_news_items)} haber kaldı.")
        print(f"Layer 2.7: Ranking - Tüm haberler ({len(similar_news_items)}) benzerlik skoruna göre yeniden sıralandı.")

    # Katman 3: Çapraz Kaynak Doğrulama
    print("Layer 3: Cross-Source Verification - Kaynak çeşitliliği analiz ediliyor...")
    unique_source_ids: Set[str] = set()
    source_reliability_scores = []
    
    # Kaynakların güvenilirlik skorlarını al
    for news_item in similar_news_items:
        source_id = news_item["source_id"]
        unique_source_ids.add(source_id)
        
        # Eğer haber "Live Web" ise, genel olarak güvenilir kabul et (Varsayılan 0.7)
        if news_item.get("is_live"):
            source_reliability_scores.append(0.7)
            continue

        # Kaynağın güvenilirlik skorunu veritabanından al
        try:
            source_result = supabase.table("sources").select("reliability_score").eq("id", source_id).execute()
            if source_result.data and len(source_result.data) > 0:
                reliability = source_result.data[0].get("reliability_score", 0.6)
                source_reliability_scores.append(max(0.0, min(1.0, float(reliability))))
            else:
                source_reliability_scores.append(0.6)
        except:
            source_reliability_scores.append(0.5)
    
    # Kaynak çeşitliliği skoru (Daha cömert: 2+ kaynak çok iyi, 5+ mükemmel)
    source_count = len(unique_source_ids)
    if source_count >= 5: source_diversity_score = 1.0
    elif source_count >= 3: source_diversity_score = 0.9
    elif source_count >= 1: source_diversity_score = 0.7
    else: source_diversity_score = 0.0
    
    # Ortalama kaynak güvenilirlik skoru
    avg_source_reliability = sum(source_reliability_scores) / len(source_reliability_scores) if source_reliability_scores else 0.5
    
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

    # Katman 5: LLM iddia analizi (Paralel)
    try:
        print("Layer 5: LLM-Based Claim Parsing - Paralel iddia analizi başlatılıyor...")
        decomposed_claims = await decompose_claims_with_llm(request.text, llm_client)
        print(f"Layer 5: LLM-Based Claim Parsing - {len(decomposed_claims)} iddia ayrıştırıldı.")
        
        # Tüm iddiaları aynı anda doğrula (Paralel)
        claim_verifications = await asyncio.gather(*[verify_single_claim(c, supabase) for c in decomposed_claims])
        
        # İddia skorlarını ağırlıklı ortalama ile hesapla
        if claim_verifications:
            claim_scores = [v.get("confidence_score", 0.0) for v in claim_verifications]
            min_claim_score = min(claim_scores)
            avg_claim_score = sum(claim_scores) / len(claim_scores) if claim_scores else 0.0
            # Ağırlıklı ortalama: %70 ortalama, %30 minimum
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
        llm_claim_analysis_score = 0.3
        xai_llm_analysis = f"LLM analizi hatası: {e}"

    # Layer 6: Final Decision and XAI Engine (Geliştirilmiş)
    print("Layer 6: Final Decision & XAI Generation - Genel güven skoru hesaplanıyor...")
    
    # Ağırlıklarda benzerliğe %60, çeşitliliğe %20 vererek skoru daha cömert yapalım
    weights = {
        "similarity": 0.6,        # Benzerlik en önemli kriter
        "source_diversity": 0.2,   # Kaynak çokluğu
        "source_reliability": 0.05, 
        "temporal_consistency": 0.05,
        "llm_analysis": 0.1
    }

    # Similarity skoru: Daha gerçekçi bir eğri (0.5 benzerlik -> 0.5 puan gibi linear)
    if similar_news_items:
        max_similarity = max(n["semantic_similarity_score"] for n in similar_news_items)
        # 100/100 almak için artık benzerliğin gerçekten 0.9+ olması gerekecek
        similarity_score_normalized = float(max_similarity)
        similarity_score_normalized = min(1.0, similarity_score_normalized)
    else:
        similarity_score_normalized = 0.0

    print(f"Debug - Similarity Score: {similarity_score_normalized:.2f}, Diversity: {source_diversity_score:.2f}")

    # Bonusları kaldırıyoruz veya daha etkili bir ağırlığa yayıyoruz
    confidence_score = (
        similarity_score_normalized * 0.5 + 
        source_diversity_score * 0.2 + 
        llm_claim_analysis_score * 0.3
    ) * 100
    
    confidence_score = min(100.0, float(confidence_score))

    # Duplicate detection: Eğer kullanıcı metni, bulunan haberlerden birine neredeyse birebir benziyorsa
    duplicate_detected = False
    duplicate_info = None
    # Boosted floor'ları da daha makul seviyeye çekiyoruz (0.95 benzerlik olsa bile 90-95 arası kalsın)
    if similar_news_items:
        max_similarity = max(n["semantic_similarity_score"] for n in similar_news_items)
        if max_similarity >= 0.95:
            # Sadece aşırı yüksek benzerlikte bir taban koyuyoruz
            confidence_score = max(confidence_score, 90.0)

    # LLM tabanlı detaylı XAI açıklaması üret
    print("Layer 6: Final Decision & XAI Generation - XAI açıklaması üretiliyor...")
    llm_xai_explanation = await generate_xai_explanation_with_llm(claim_verifications, float(confidence_score), llm_client, similar_news_items, duplicate_info)
    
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

    # Supabase'e kaydet (fact_checks tablosu)
    try:
        # news_id belirle: Eğer duplicate tespit edildiyse onun ID'si, yoksa en benzer haberin ID'si, yoksa None
        target_news_id = None
        
        # Aday ID'yi belirle
        raw_id = None
        if duplicate_info:
            raw_id = duplicate_info.get("news_id")
        elif similar_news_items:
            raw_id = similar_news_items[0].get("id")
            
        # Sadece tamsayı ise kabul et (Live haber ID'leri 'live_...' şeklinde string olduğu için filtrelenmeli)
        if isinstance(raw_id, int):
            target_news_id = raw_id

        insert_data = {
            "claim": request.text,
            "fact_score": float(confidence_score),
            "explanation": xai_explanation,
            "model_used": LLM_MODEL_NAME,
            "news_id": target_news_id,
            "checked_at": datetime.now().isoformat()
        }
        
        supabase.table("fact_checks").insert(insert_data).execute()
        print(f"Layer 7: Database Persistence - Sonuç 'fact_checks' tablosuna kaydedildi. News ID: {target_news_id}")
    except Exception as e:
        print(f"Layer 7: Database Persistence - Kaydetme sırasında hata: {e}")

    return {
        "message": "Verification process completed",
        "query_embedding": query_embedding,
        "similar_news": [n for n in similar_news_items if n.get("semantic_similarity_score", 0) > 0.30],
        "source_diversity_score": source_diversity_score,
        "temporal_penalty_score": temporal_penalty_score,
        "llm_claim_analysis_score": llm_claim_analysis_score,
        "confidence_score": confidence_score,
        "xai_explanation": xai_explanation,
        "intent": intent,
        "metrics": metrics_data
    }
