import time
import asyncio
import numpy as np
from datetime import datetime
from app.services import llm_service
from app.services.nli_service import get_nli_score
from app.search_provider import search_realtime_news
from app.embedding import model as embedding_model
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
from html.parser import HTMLParser
import httpx
import re

# --- HABER SİTESİ KAZIMA (SCRAPING) ARAÇLARI ---
# İnternetten çekilen haberlerin HTML kodlarını temizleyip sadece başlık ve paragraf 
# metinlerini (text) almak için kullanılan özel bir ayrıştırıcı (parser) sınıfı.
class HTMLTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.recording = False
        self.text_chunks = []
        self.title = ""
        self.in_title = False
        self.in_paragraph = False

    def handle_starttag(self, tag, attrs):
        if tag in ["title", "h1"]:
            self.recording = True
            self.in_title = True
        elif tag == "p":
            self.recording = True
            self.in_paragraph = True

    def handle_endtag(self, tag):
        if tag in ["title", "h1"]:
            self.recording = False
            self.in_title = False
        elif tag == "p":
            self.recording = False
            self.in_paragraph = False

    def handle_data(self, data):
        if self.recording:
            clean_data = data.strip()
            if clean_data:
                if self.in_title:
                    self.title = clean_data
                elif self.in_paragraph:
                    self.text_chunks.append(clean_data)

    def get_text(self):
        return "\n".join(self.text_chunks)

# Kullanıcı sisteme metin yerine bir haber linki (URL) yapıştırdığında çalışır.
# Verilen URL'ye gider, HTML'i indirir ve üstteki HTMLTextExtractor'ı kullanarak
# sitenin başlığını ve içeriğini temiz metin olarak döndürür.
async def scrape_url_content(url: str) -> dict:
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
    }
    async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
        response = await client.get(url, headers=headers)
        if response.status_code != 200:
            raise Exception(f"Haber sitesine bağlanılamadı (Durum Kodu: {response.status_code})")
        
        parser = HTMLTextExtractor()
        parser.feed(response.text)
        
        return {
            "title": parser.title or "Başlıksız Haber",
            "content": parser.get_text()[:4000]
        }

# --- KAYNAK GÜVENİLİRLİK (OTORİTE) KATMANI ---
# Haber kaynaklarını prestij ve güvenilirliklerine göre kademelendirir (Tier sistemi).
# AA, Reuters gibi resmi ajanslar yüksek (1.2) puan alırken, standart siteler (1.0) 
# ve yerel/bilinmeyen kaynaklar düşük (0.7) puan alır. Bu puan, haberin kanıt olarak gücünü etkiler.
def get_source_credibility(source_name: str) -> float:
    """
    Kaynağın otoritesine göre çarpan döner (0.7 - 1.2).
    """
    source_name = str(source_name).lower()
    
    # Tier 1: Resmi Otorite ve Global Ajanslar
    tier1 = ["aa", "anadolu ajansı", "reuters", "ap", "afp", "resmi gazete", "gov.tr", "edu.tr", "who", "nasa", "un", "birleşmiş milletler"]
    # Tier 2: Güvenilir Ana Akım Medya
    tier2 = ["bbc", "dw", "euronews", "ntv", "haberturk", "hurriyet", "milliyet", "sozcu", "cumhuriyet", "halktv", "trthaber"]
    # Tier 3: Teknoloji/Ekonomi Odaklı Prestijli Siteler
    tier3 = ["bigpara", "bloomberg", "webrazzi", "donanimhaber", "chip", "evrensel"]

    if any(t in source_name for t in tier1): return 1.2
    if any(t in source_name for t in tier2): return 1.0
    if any(t in source_name for t in tier3): return 0.9
    
    return 0.7 # Yerel veya bilinmeyen kaynaklar

# KENDİ EĞİTTİĞİMİZ "HAKİM" MODELİ YÜKLÜYORUZ
JUDGE_MODEL_PATH = "app/factcheck-judge-model"
print(f"[INFO] {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} - verification_service - Loading local judge model from: {JUDGE_MODEL_PATH}")
judge_tokenizer = AutoTokenizer.from_pretrained(JUDGE_MODEL_PATH)
judge_model = AutoModelForSequenceClassification.from_pretrained(JUDGE_MODEL_PATH)
judge_model.eval() # Tahmin moduna al
if torch.cuda.is_available():
    judge_model.to("cuda")

# =====================================================================
# TEYİT MOTORUNUN KALBİ: 7 KATMANLI DOĞRULAMA FONKSİYONU
# =====================================================================
# Sistemin ana fonksiyonudur. Kullanıcıdan gelen iddiayı (veya URL'den çekilen iddiayı) alır,
# niyet analizi yapar, veritabanı ve internetten eşzamanlı kanıt toplar, filtreler,
# Yerel XLM-RoBERTa Modeli ve NLI Çapraz kontrolü ile iddiayı test eder,
# Rakam çelişkisi güvenlik duvarından geçirir ve nihai kararı (DOĞRULANDI/YANILTICI/ŞÜPHELİ) verir.
async def process_verification(request_text: str, supabase_client):
    """
    ULTRA OPTİMİZE EDİLMİŞ 7 KATMANLI DOĞRULAMA MOTORU (V2)
    """
    start_time = time.time()
    current_date = datetime.now().strftime("%d %B %Y")
    execution_steps = []
    
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"\n[INFO] {timestamp} - verification_service - Teyit süreci başlatıldı. İddia: '{request_text[:60]}...'")
    
    # URL TESPİT VE HABER KAZIMA KATMANI (FAZ 3)
    # --- FAZ 1: URL TESPİT VE HABER KAZIMA KATMANI ---
    # Kullanıcı sisteme bir metin değil de bir haber sitesi linki (URL) girdiyse,
    # RegEx ile bunu anlarız. URL geçerliyse 'scrape_url_content' ile siteye gider,
    # HTML içinden haberi okuruz. Ardından LLM ile o haberdeki "Ana İddiayı" (Claim)
    # otomatik çıkarırız. Sistemin teyit edeceği metin artık bu iddia olur.
    is_url = False
    original_url = ""
    extracted_claim = ""
    url_pattern = r'^https?://[^\s/$.?#].[^\s]*$'
    if re.match(url_pattern, request_text.strip()):
        is_url = True
        original_url = request_text.strip()
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        print(f"[INFO] {timestamp} - verification_service - URL algılandı. İçerik kazınıyor: {original_url}")
        try:
            scraped = await scrape_url_content(original_url)
            # Haber başlığı ve içeriğinden ana iddiayı çıkar
            extracted_claim = await llm_service.extract_claim_from_news(scraped["title"], scraped["content"])
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            print(f"[INFO] {timestamp} - verification_service - Haberden çıkarılan ana iddia: '{extracted_claim}'")
            
            # Teyit edilecek asıl metni çıkarılan iddiayla değiştiriyoruz!
            request_text = extracted_claim
        except Exception as e:
            print(f"[ERROR] URL kazıma veya iddia çıkarma başarısız: {e}")
    
    # ANALYSIS LAYERS
    # --- FAZ 2: NİYET ANALİZİ (INTENT ANALYSIS) ---
    # LLM kullanarak kullanıcının girdiği metnin türünü anlıyoruz.
    # Kullanıcı sisteme "Merhaba" mı dedi (chat), yoksa "Uzaylılar var mı?" diye 
    # bir iddia mı sordu (verify)? Aynı zamanda veritabanı araması için
    # gereksiz kelimeleri atıp sadeleştirilmiş bir "arama sorgusu" (refined_query) oluşturuyoruz.
    unified_input = await llm_service.get_intent_and_search_query(request_text, current_date)
    intent = unified_input.get("intent", "verify")
    refined_query = unified_input.get("search_query", request_text)

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 1: Sınıflandırma amacı ({intent}) ve arama sorgusu analiz edildi: '{refined_query}'")
    execution_steps.append(f"Adım 1: Sınıflandırma amacı ({intent}) ve arama sorgusu analiz edildi: '{refined_query}'")

    if intent == "chat":
        return {"intent": "chat", "verdict": "SOHBET", "xai_explanation": "Merhaba! Size nasıl yardımcı olabilirim?", "confidence_score": 0.0, "similar_news": [], "category": "Sohbet", "findings": [], "metrics": {"processing_time_ms": int((time.time()-start_time)*1000)}}

    # DATA ACQUISITION
    query_embedding = await asyncio.to_thread(embedding_model.encode, refined_query, convert_to_numpy=True)
    query_embedding_list = query_embedding.tolist()

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 2: 768 boyutlu semantik sorgu vektörü üretildi")
    execution_steps.append("Adım 2: 768 boyutlu semantik sorgu vektörü üretildi")

    # 1. Kanal: Supabase veritabanında (pgvector) 768 boyutlu vektörel (semantik) arama yapar.
    async def fetch_db():
        try: return await asyncio.to_thread(supabase_client.rpc("match_news_embeddings", {"query_embedding": query_embedding_list, "match_threshold": 0.4, "match_count": 8}).execute)
        except: return type('obj', (object,), {'data': []})
    
    # 2. Kanal: Arama motorları üzerinden internetteki "Canlı Haberler" kategorisinde arama yapar.
    async def fetch_live_news():
        try: return await asyncio.to_thread(search_realtime_news, refined_query, 3, "news")
        except: return []
            
    # 3. Kanal: Haber siteleri dışında kalan genel web sonuçlarında (Canlı Web) arama yapar.
    async def fetch_live_search():
        try: return await asyncio.to_thread(search_realtime_news, refined_query, 3, "search")
        except: return []

    rpc_result, live_news, live_web = await asyncio.gather(fetch_db(), fetch_live_news(), fetch_live_search())
    raw_sources = (rpc_result.data if rpc_result.data else []) + live_news + live_web

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 3: Veritabanı ve arama sağlayıcılarından {len(raw_sources)} kaynak veri çekildi")
    execution_steps.append(f"Adım 3: Veritabanı ve arama sağlayıcılarından {len(raw_sources)} kaynak veri çekildi")
    
    # --- KONTEKST FİLTRESİ (STRICT CONTEXT FILTER) ---
    # --- FAZ 4: SERT KONTEKST FİLTRESİ (GEREKSİZ VERİ ELEME) ---
    # İnternetten ve veritabanından dönen kanıtları LLM halüsinasyonundan korumak için filtreleriz.
    # Türkçe'de "Çin", "ABD", "Zam" gibi 3 harfli önemli kelimeleri kaçırmamak için limiti 2 harfe indirdik (len > 2).
    query_keywords = [k.lower() for k in refined_query.split() if len(k) > 2]
    
    filtered_sources = []
    for src in raw_sources:
        title = src.get("title", "").lower()
        content = src.get("content", "").lower()
        
        title_matches = sum(2 for k in query_keywords if k in title)
        content_matches = sum(1 for k in query_keywords if k in content and k not in title)
        total_score = title_matches + content_matches
        
        unique_matches = sum(1 for k in query_keywords if k in title or k in content)
        match_ratio = unique_matches / len(query_keywords) if query_keywords else 0
        
        # Filtreyi rahatlattık: Kelimelerin en az %40'ı eşleşiyorsa VEYA başlıkta en az 1 kelime geçiyorsa kabul et.
        if (match_ratio >= 0.4) or (title_matches >= 2):
            src["relevance_score"] = (total_score / (max(1, len(query_keywords)) * 2)) * 100
            filtered_sources.append(src)
    
    filtered_sources = sorted(filtered_sources, key=lambda x: x.get("relevance_score", 0), reverse=True)

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 4: İçerik anahtar kelime doğrulama filtresiyle {len(filtered_sources)} ilişkili kaynak seçildi")
    execution_steps.append(f"Adım 4: İçerik anahtar kelime doğrulama filtresiyle {len(filtered_sources)} ilişkili kaynak seçildi")
    
    combined_news = []
    for n in filtered_sources:
        n["semantic_similarity_score"] = n.get("semantic_similarity_score", 0.85)
        n["source_name"] = n.get("source_id", n.get("source_name", "İnternet Kaynağı"))
        n["authority_score"] = get_source_credibility(n["source_name"])
        combined_news.append(n)

    # --- FAZ 5: ZAMAN VE OTORİTE ODAKLI SIRALAMA ---
    # Filtreyi geçen sağlam kanıtlar için sıralama algoritması:
    # Haberin yayınlanma tarihi (yeni haber = üstte) BİRİNCİL kriterdir.
    # Kaynağın güvenilirliği (Tier sistemi) ve vektörel benzerlik İKİNCİL kriterdir.
    # En iyi 5 kanıt seçilerek (weighted_summary) asıl karar motoruna gönderilir.
    def sort_key(x):
        # TARİH ODAKLI SIRALAMA (Zaman Faktörü %70 Etkili)
        date_str = x.get("published_at", "")
        # Eğer tarih yoksa çok eski bir tarih ata
        dt_val = date_str if (date_str and len(date_str) > 5) else "2000-01-01"
        
        # Güncellik puanı (Yeni haber her zaman üstte olmalı)
        # Authority ve Similarity sadece ikincil kriter olmalı
        return (dt_val, x.get("authority_score", 1.0) * x.get("semantic_similarity_score", 0.5))

    weighted_summary = sorted(combined_news, key=sort_key, reverse=True)[:5]

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 5: Güncelliğe göre ağırlıklandırılmış kaynaklar sıralandı, en önemli {len(weighted_summary)} veri çıkarıldı")
    execution_steps.append(f"Adım 5: Güncelliğe göre ağırlıklandırılmış kaynaklar sıralandı, en önemli {len(weighted_summary)} veri çıkarıldı")

    # --- HİBRİT KARAR MEKANİZMASI (Yerel Model + NLI Servisi) ---
    final_verdict = "BELİRSİZ"
    truth_score = 0.5
    
    if weighted_summary:
        # 1. Yerel Model Tahmini
        # --- FAZ 6.1: YEREL MODEL TAHMİNİ (XLM-RoBERTa) ---
        # Sadece bizim tarafımızdan Türkçe haber teyidi için eğitilen (fine-tuned) 
        # yerel dil modelimiz (judge_model) iddiayı ve en iyi kanıtı alıp bir sonuç (0 veya 1)
        # ve o sonuca ne kadar güvendiğini (model_conf) üretir.
        best_evidence = weighted_summary[0].get("content", "")
        inputs = judge_tokenizer(request_text, best_evidence, return_tensors="pt", truncation=True, max_length=256)
        if torch.cuda.is_available():
            inputs = {k: v.to("cuda") for k, v in inputs.items()}
        with torch.no_grad():
            outputs = judge_model(**inputs)
            probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
            model_prediction = torch.argmax(probs, dim=-1).item()
            model_conf = probs[0][model_prediction].item()

        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        print(f"[INFO] {timestamp} - verification_service - Adım 6: Factify AI Yerel Hakim Modeli sınıf tahmini: {model_prediction} (güven oranı: {model_conf:.4f})")
        execution_steps.append(f"Adım 6: Factify AI Yerel Hakim Modeli sınıf tahmini: {model_prediction} (güven oranı: {model_conf:.4f})")

        # 2. NLI Servisi ile Çapraz Kontrol (Fix: AI Critique #3) (Parallelized)
        # --- FAZ 6.2: NLI (DOĞAL DİL ÇIKARIMI) ÇAPRAZ KONTROL ---
        # En iyi 3 haberi alıp NLI servisine gönderiyoruz. Bu servis, haber metninin
        # iddiayı DOĞRULUYOR (entailment) mu yoksa ÇELİŞİYOR (contradiction) mu olduğuna
        # bakar. Yeni tarihli haberlerin NLI skorlarına daha yüksek ağırlık (time_weight) verilir.
        tasks = [get_nli_score(request_text, n.get("content", "")) for n in weighted_summary[:3]]
        raw_scores = await asyncio.gather(*tasks)
        
        nli_results = []
        for i, score in enumerate(raw_scores):
            if score:
                # Zaman ağırlığı: En yeni habere tam puan, eskilere daha az etki
                time_weight = 1.0 if i == 0 else (0.5 / i)
                score["weight"] = time_weight
                nli_results.append(score)

        max_entailment = max([res.get("entailment", 0) * res.get("weight", 1) for res in nli_results] or [0])
        max_contradiction = max([res.get("contradiction", 0) * res.get("weight", 1) for res in nli_results] or [0])

        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        print(f"[INFO] {timestamp} - verification_service - Adım 7: Semantik çelişki (NLI) çapraz sorgusu tamamlandı. Maksimum eşleşme: {max_entailment:.4f}, Maksimum çelişki: {max_contradiction:.4f}")
        execution_steps.append(f"Adım 7: Semantik çelişki (NLI) çapraz sorgusu tamamlandı. Maksimum eşleşme: {max_entailment:.4f}, Maksimum çelişki: {max_contradiction:.4f}")

        # 3. Sayısal Çelişki Kontrolü (Rakam Analizi - Sayısal Halüsinasyon Önleyici Güvenlik Duvarı)
        # --- SAYISAL GÜVENLİK DUVARI (Rakam Çelişkisi Yakalayıcı) ---
        # Hem iddiadaki hem de haber kanıtındaki yüzdelik oranları ve rakamları (örn: %10, 3.5) ayıklar.
        # LLM'lerin rakam uydurmasını (halüsinasyon) engellemek için yazılmış kritik bir güvenlik filtresidir.
        # İddiadaki rakam haberde yoksa sistemi direkt YANILTICI konumuna çeker.
        def extract_numbers(s: str):
            # Yüzdeleri ve rakamları çıkarır (örn: %10, yüzde 3.6, 3,6)
            s_clean = s.replace(',', '.')
            pcts = re.findall(r'(?:yüzde\s*|%)\s*(\d+(?:\.\d+)?)', s_clean, re.IGNORECASE)
            nums = re.findall(r'\b(\d+(?:\.\d+)?)\b', s_clean)
            # 2020-2029 arasındaki yılları filtreleriz ki yıl bilgileriyle çelişki yaratmasın
            filtered_nums = [n for n in nums if not (n.startswith('202') or n.startswith('199'))]
            return set(pcts + filtered_nums)

        claim_numbers = extract_numbers(request_text)
        evidence_numbers = extract_numbers(best_evidence)
        
        has_numeric_clash = False
        if claim_numbers and evidence_numbers:
            # İddiada geçen hiçbir rakam kanıt veri setinde yoksa sayısal çelişki vardır
            if not (claim_numbers & evidence_numbers):
                has_numeric_clash = True

        # 4. Gelişmiş Mantıksal Füzyon Karar Mekanizması
        # NLI (Doğrulama ve Çelişki) model ağırlıklarının karşılaştırılması
        # --- FAZ 7: GELİŞMİŞ MANTIKSAL FÜZYON KARAR MEKANİZMASI ---
        # NLI skorları, Yerel Model skoru ve Rakam Çelişkisi durumu burada birleşir.
        # NLI'da çelişki skoru yüksekse YANILTICI, doğrulama yüksekse DOĞRULANDI olur.
        # Ancak rakam çelişkisi varsa diğer tüm modellerin kararı EZİLİR ve YANILTICI basılır.
        # NLI kararsız kalırsa, Yerel XLM-RoBERTa modelinin yüksek güvenli kararına güvenilir.
        nli_verdict = "ŞÜPHELİ"
        if max_contradiction > max_entailment and max_contradiction > 0.4:
            nli_verdict = "YANILTICI"
        elif max_entailment > max_contradiction and max_entailment > 0.4:
            nli_verdict = "DOĞRULANDI"

        # Karar Füzyon Matrisi
        if has_numeric_clash:
            # Sayısal çelişki varsa (örn: %10 vs %3.6), model ne derse desin durum YANILTICI'dır!
            final_verdict = "YANILTICI"
            truth_score = 0.95
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            print(f"[INFO] {timestamp} - verification_service - Sayısal Güvenlik Duvarı: Rakam çelişkisi saptandı ({claim_numbers} vs {evidence_numbers})")
            execution_steps.append(f"Sayısal Güvenlik Duvarı: Rakam çelişkisi saptandı ({claim_numbers} vs {evidence_numbers})")
        elif nli_verdict == "YANILTICI":
            final_verdict = "YANILTICI"
            truth_score = max_contradiction
        elif nli_verdict == "DOĞRULANDI":
            final_verdict = "DOĞRULANDI"
            truth_score = max_entailment
        else:
            # Eğer NLI kararsız kaldıysa yerel model ve genel benzerlik skorunu değerlendiririz
            if model_prediction == 1 and model_conf > 0.7:
                final_verdict = "DOĞRULANDI"
                truth_score = model_conf
            elif model_prediction == 0 and model_conf > 0.7:
                final_verdict = "YANILTICI"
                truth_score = model_conf
            else:
                final_verdict = "ŞÜPHELİ"
                truth_score = 0.5

        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        print(f"[INFO] {timestamp} - verification_service - Adım 8: Çok katmanlı füzyon motoru nihai kararı hesapladı: {final_verdict} (doğruluk skoru: %{truth_score*100:.2f})")
        execution_steps.append(f"Adım 8: Çok katmanlı füzyon motoru nihai kararı hesapladı: {final_verdict} (doğruluk skoru: %{truth_score*100:.2f})")

    # Raporlama
    # --- FAZ 8: AÇIKLANABİLİR YAPAY ZEKA (XAI) RAPORLAMASI ---
    # Son kullanıcıya "Bu haber yalandır" deyip geçemeyiz. LLM'i kullanarak 
    # kanıtları, iddiayı ve verdiğimiz "Nihai Kararı" derleyip kullanıcıya şeffaf, 
    # analiz edilmiş, maddeler halinde Türkçe bir sonuç raporu oluşturuyoruz.
    report = await llm_service.generate_final_report_with_llm(
        weighted_summary, request_text, current_date, forced_verdict=final_verdict
    )

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[INFO] {timestamp} - verification_service - Adım 9: Nihai analitik doğrulama raporu yapay zeka tarafından derlendi")
    execution_steps.append("Adım 9: Nihai analitik doğrulama raporu yapay zeka tarafından derlendi")

    # Çift Katmanlı Karar Senkronizasyonu (LLM nihai kararı mantıksal süzgeçle düzelttiyse onu kabul et)
    resolved_verdict = report.get("verdict", final_verdict).strip().upper()
    if resolved_verdict not in ["DOĞRULANDI", "YANILTICI", "ŞÜPHELİ"]:
        if "YALAN" in resolved_verdict or "YANLIŞ" in resolved_verdict or "ASILSIZ" in resolved_verdict or "FALSE" in resolved_verdict:
            resolved_verdict = "YANILTICI"
        elif "DOĞRU" in resolved_verdict or "TRUE" in resolved_verdict:
            resolved_verdict = "DOĞRULANDI"
        else:
            resolved_verdict = "ŞÜPHELİ"

    processing_time = int((time.time() - start_time) * 1000)
    
    # --- UYUMLU VE BİRLEŞİK TERMİNAL TAKİP KUTUSU (JÜRİ SUNUMU İÇİN ÖZEL) ---
    # --- FAZ 9: JÜRİ SUNUMU VE HATA AYIKLAMA İÇİN TERMİNAL ÇIKTISI ---
    # Projenin çalışırken arka planda tam olarak hangi aşamalardan geçtiğini
    # saniye saniye konsola (terminale) yazdıran raporlama bloğu.
    print("\n" + "="*80)
    print(f"[*] FACTCHECK-AI TEYIT MOTORU ADIM ADIM TAKIP")
    print("="*80)
    print(f"[-] Girdi Iddia     : {request_text}")
    print(f"[-] Algilanan Niyet : {intent.upper()}")
    print(f"[-] Arama Sorgusu   : {refined_query}")
    print("-"*80)
    print("[-] GECILEN ISLEM ADIMLARI:")
    for step in execution_steps:
        print(f"  * {step}")
    print("-"*80)
    print(f"[+] BULUNAN KAYNAKLAR (En Onemli 3):")
    for idx, src in enumerate(weighted_summary[:3]):
        print(f"  [{idx+1}] Baslik : {src.get('title', 'Basliksiz')}")
        print(f"      Kaynak : {src.get('source_name', 'Bilinmeyen')} | Tarih: {src.get('published_at', 'Tarihsiz')}")
        print(f"      Icerik : {src.get('content', '')[:100]}...")
    print("-"*80)
    if weighted_summary:
        print(f"[*] Yerel Hakim Modeli Karari : {model_prediction} (Guven: {model_conf*100:.2f}%)")
        print(f"[*] NLI Semantik Karari       : {nli_verdict} (Entailment: {max_entailment:.4f}, Contradiction: {max_contradiction:.4f})")
        print(f"[*] Rakam Celiskisi Var mi?  : {'EVET' if has_numeric_clash else 'HAYIR'}")
    print("-"*80)
    print(f"[#] LLM Analiz Ozeti:")
    print(f"  Hukum    : {report.get('verdict', 'Belirtilmedi')}")
    print(f"  Kategori : {report.get('category', 'Genel')}")
    print(f"  Ozet     : {report.get('summary', '')}")
    print("  Bulgular :")
    for f in report.get("findings", []):
        safe_f = f.replace("🔎", "[-]").replace("📌", "[+]").replace("💡", "[*]")
        print(f"    {safe_f}")
    print("-"*80)
    print(f"[*] TEYIT TAMAMLANDI | Sure: {processing_time}ms | Karar: {resolved_verdict}")
    print("="*80 + "\n")
    
    xai_summary = report.get("summary", "Analiz tamamlandı.")
    if is_url and extracted_claim:
        xai_summary = f"🔗 [URL TEYİTİ] Sağlanan linkteki haber başarıyla kazındı.\nHaberden Çıkarılan Temel İddia: \"{extracted_claim}\"\n\n{xai_summary}"

    return {
        "intent": intent,
        "verdict": resolved_verdict,
        "category": report.get("category", "Gündem"),
        "findings": report.get("findings", []),
        "step_by_step_analysis": report.get("analysis", ""),
        "confidence_score": (0.95 if resolved_verdict == "YANILTICI" else truth_score) * 100,
        "xai_explanation": xai_summary,
        "similar_news": weighted_summary,
        "metrics": {"processing_time_ms": processing_time},
        "query_embedding": query_embedding_list,
        "original_url": original_url
    }
