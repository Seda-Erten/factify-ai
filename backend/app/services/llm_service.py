import json
from openai import AsyncOpenAI
import os
from dotenv import load_dotenv

# .env.local dosyasını yükle (Frontend ile ortak kullanım için)
load_dotenv(".env.local")
load_dotenv()

# DeepInfra Yapılandırması
DEEPINFRA_KEY = os.getenv("DEEPINFRA_API_KEY")

if DEEPINFRA_KEY:
    # Eğer DeepInfra key varsa, varsayılanları DeepInfra'ya çek
    LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
    LLM_API_KEY = DEEPINFRA_KEY
    LLM_MODEL_NAME = os.getenv("LLM_MODEL_NAME", "deepseek-ai/DeepSeek-V3")
    # Eğer .env içinde hala eski localhost varsa onu ez
    if "localhost" in LLM_BASE_URL or "127.0.0.1" in LLM_BASE_URL:
        LLM_BASE_URL = "https://api.deepinfra.com/v1/openai"
    if "qwen" in LLM_MODEL_NAME.lower() or "gemma" in LLM_MODEL_NAME.lower():
        LLM_MODEL_NAME = "deepseek-ai/DeepSeek-V3"
else:
    # LM Studio veya diğer varsayılanlar
    LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:1234/v1")
    LLM_API_KEY = os.getenv("LLM_API_KEY", "lm-studio")
    LLM_MODEL_NAME = os.getenv("LLM_MODEL_NAME", "qwen/qwen3-4b-2507")

llm_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)

async def detect_intent_with_llm(text: str) -> str:
    """
    Kullanıcının niyetini anlar: Selam veriyor mu (chat), soru mu soruyor (question), yoksa iddia mı (claim) giriyor?
    """
    casual_triggers = ["selam", "merhaba", "naber", "nasılsın", "teşekkür", "hey", "günaydın", "iyi akşamlar"]
    text_lower = text.lower().strip()
    if any(text_lower == trigger for trigger in casual_triggers): return "chat"
    
    try:
        prompt = f"""Görevin: Kullanıcının girdiği metnin niyetini 3 kategoriden birine ata.
        
1. 'chat': Selamlaşma, hal hatır sorma veya havadan sudan sohbet. (Örn: "Selam", "Naber?")
2. 'question': Net bir bilgi alma amacı güden, genellikle cevap bekleyen gerçek sorular. (Örn: "Dolar bugün ne kadar?", "Kante transfer oldu mu?")
3. 'claim': Factual bir iddia içeren, doğrulanması gereken cümleler. (Örn: "Hükümet vergi borçlarını silmiş.", "Kante Fenerbahçe ile anlaştı.")

Metin: '{text}'

Sadece kategoriyi yaz (chat, question, claim):"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=5
        )
        intent = completion.choices[0].message.content.strip().lower()
        if "chat" in intent: return "chat"
        if "question" in intent: return "question"
        return "claim"
    except Exception as e:
        print(f"Intent Detection Error: {e}")
        return "claim"

async def refine_search_query_with_llm(text: str, current_date: str = "") -> str:
    """
    Kullanıcının doğal dildeki cümlesini profesyonel bir Google arama sorgusuna dönüştürür.
    """
    try:
        prompt = f"""Görevin: Kullanıcının cümlesini bir 'Haber Arama Uzmanı' gibi analiz et ve en doğru sonuçları getirecek 3-5 kelimelik profesyonel bir arama sorgusu üret.
        
BUGÜNÜN TARİHİ: {current_date}

ÖNEMLİ: 
1. Asla kullanıcının niyetini değiştirme. 
2. Spesifik akademik terimleri (Lisans, Önlisans, Yüksek Lisans) asla "Lise" veya genel "eğitim" terimleriyle karıştırma ve bu farkı koru.
3. Kullanıcı "altın", "dolar" gibi güncel veri istiyorsa, arama sorgusuna mutlaka "{current_date}" veya "güncel" ibaresini ekle.

Kullanıcı Ne Dedi: "{text}"

Sadece arama terimini yaz, başka hiçbir şey yazma:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=50
        )
        return completion.choices[0].message.content.strip().strip('"')
    except Exception as e:
        print(f"Sorgu iyileştirme hatası: {e}")
        return text


async def generate_xai_explanation_with_llm(
    claim_verifications: list, 
    confidence_score: float, 
    similar_news_items: list = None, 
    intent: str = "claim",
    verdict: str = "BELİRSİZ",
    user_query: str = "",
    current_date: str = ""
) -> str:
    """
    KATMAN 6: XAI (Açıklanabilir Yapay Zeka)
    """
    try:
        sources_summary = []
        if similar_news_items:
            for n in similar_news_items[:10]:
                sources_summary.append({
                    "baslik": n.get('title', ''),
                    "ozet": n.get('content', '')[:400],
                    "kaynak": n.get('source_id', 'Bilinmiyor'),
                    "tarih": n.get('published_at', 'Bilinmiyor'),
                    "link": n.get('url', '')
                })

        intent_desc = "bir soru sordu" if intent == "question" else "bir iddiada bulundu" if intent == "claim" else "sohbet başlattı"
        
        prompt = f"""Görevin: Bir haber uzmanı olarak kullanıcıya doğal ama kesinlikle VERİLERE DAYALI bilgi vermek. 

SİSTEM BİLGİSİ:
- BUGÜNÜN TARİHİ: {current_date}
- Kullanıcının Orijinal Sorusu/İddiası: "{user_query}"
- Kullanıcı {intent_desc}.
- Tespit Edilen Hüküm: {verdict} (DOĞRULANDI, YALANLANDI, KARMAŞIK veya KANIT YETERSİZ)
- Güven Seviyesi: {confidence_score:.1f}/100

HABER KAYNAKLARI (YEREL VE CANLI VERİLER):
{json.dumps(sources_summary, ensure_ascii=False)}

TALİMATLAR:
1. Eğer niyet 'chat' ise samimi bir cevap ver.
2. Eğer niyet 'question' ise, kaynaklara dayanarak doğrudan yanıtla.
3. TARİH KRİTERİ: Konu hassas güncel veri (ekonomi vb.) içeriyorsa ve kaynaklar eskiyse uyar. Statik gerçeklerde (kararname vb.) gereksiz uyarı yapma.
4. GÖRÜNÜM VE LİNKLER: Cevap metni içinde asla "http", "www" veya tam URL/Link paylaşma. Okumayı zorlaştıran karmaşık bağlantılar yerine sadece kaynak ismini kullan (Örn: "Anadolu Ajansı'na göre..."). Kullanıcı detaylı haberleri ve linkleri alt taraftaki "Benzer Haberler" listesinde zaten görecektir, bu yüzden metni linklerle kirletme.
5. KESİNLİK: Kaynaklarda "pilot bölge" veya "taslak" deniyorsa, bunu "kesinleşti" gibi sunma. Verilerde ne görüyorsan onu yansıt.

Yanıtın doğal, akıcı ve profesyonel olsun:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen samimi, dürüst ve objektif bir haber uzmanısın."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.4,
            max_tokens=600
        )
        return completion.choices[0].message.content.strip()
    except Exception as e:
        print(f"XAI Generation Error: {e}")
        return "Teknik bir nedenle detaylı analiz yapılamadı, ancak haberleri aşağıda bulabilirsiniz."

async def verify_relevance_with_llm(user_query: str, news_title: str, news_content: str) -> bool:
    """
    Yapay zeka ile bulunan haberin iddia ile GERÇEKTEN ilgili olup olmadığını kontrol eder.
    """
    try:
        prompt = f"""Kullanıcı sorgusu: "{user_query}"
Haber başlığı: "{news_title}"
Haber içeriği: "{news_content[:250]}..."

Görevin: Bu haberin kullanıcının sorduğu "KONU VEYA OLAY" ile ilgili olup olmadığını belirlemek.

ÖNEMLİ KRİTERLER:
1. Konu Uyumu: Eğer haber aynı komisyon, aynı rapor veya aynı olaydan bahsediyorsa EVET de.
2. Detay Farklılığı: Kullanıcının sorgusunda geçen rakamlar (Örn: 47 kabul, 2 ret) haberde geçmeyebilir. Bu bir sorun değildir; haber o komisyonun genel çalışmalarından bahsediyorsa bile ILGILI kabul et.
3. Kesin Red (HAYIR): Sadece konu tamamen alakasızsa (Örn: Siyaset sorulurken hava durumu veya spor gelmesi) HAYIR de.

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
        return True 

async def batch_verify_relevance_with_llm(user_query: str, news_items: list) -> list:
    """
    Birden fazla haberin ilgisini tek bir LLM çağrısında kontrol eder.
    news_items içindeki her haber için [True, False, True...] şeklinde bir liste döner.
    """
    if not news_items: return []
    try:
        items_text = ""
        for i, it in enumerate(news_items):
            items_text += f"ID:{i} | Başlık: {it['title']} | Özet: {it['content'][:150]}\n"
            
        prompt = f"""Kullanıcı şunu sordu: "{user_query}"
Aşağıdaki {len(news_items)} haberi analiz et ve hangilerinin bu konuyla DOĞRUDAN ilgili olduğunu belirle.

KURALLAR:
1. ŞİRKET/MARKA UYUMU (KRİTİK): Eğer sorgu "Apple" hakkındaysa ve haber "Honda", "Tesla" veya "Togg" hakkındaysa (aynı sektör olsa bile) ILGISIZ (False) kabul et.
2. Sadece aynı komisyon, rapor, spesifik olay veya doğrudan adı geçen kişiden bahsedenleri ilgili kabul et.
3. Genel makaleler, benzer sektördeki farklı şirket haberlerini ele.

Yanıtını SADECE şu formatta JSON olarak ver:
{{"relevant_ids": [0, 2, 4]}}

Haberler:
{items_text}"""

        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=100
        )
        
        content = completion.choices[0].message.content.strip()
        # Markdown bloklarını temizle
        if "```json" in content: content = content.split("```json")[-1].split("```")[0].strip()
        elif "```" in content: content = content.split("```")[-1].split("```")[0].strip()
        
        result = json.loads(content)
        relevant_ids = result.get("relevant_ids", [])
        return [True if i in relevant_ids else False for i in range(len(news_items))]
    except Exception as e:
        print(f"Batch Relevance Error: {e}")
        return [True] * len(news_items)

async def generate_unified_analysis_with_llm(
    similar_news_items: list,
    intent: str,
    user_query: str,
    current_date: str,
    precomputed_verdict: str = None,
    nli_score: float = None
) -> dict:
    """
    Verdict ve XAI üretimini yapar.
    Hibrit Mimari: Eğer precomputed_verdict (Örn Python + NLI'dan gelen kesin karar) varsa
    LLM sadece bu kararı insani bir dille açıklar, yeni bir karar vermez.
    """
    try:
        sources_summary = []
        for n in similar_news_items[:8]:
            sources_summary.append({
                "baslik": n.get('title', ''),
                "ozet": n.get('content', '')[:300],
                "kaynak": n.get('source_id', 'Bilinmiyor'),
                "tarih": n.get('published_at', 'Bilinmiyor')
            })

        if precomputed_verdict:
            prompt = f"""Sen deneyimli bir haber analisti ve gazeteci olarak görev yapıyorsun. Aşağıdaki iddia hakkında algoritmik bir karar verilmiştir. Senin görevin bu kararı samimi, sıcak ve profesyonel bir dille kullanıcıya açıklamak.

BUGÜNÜN TARİHİ: {current_date}
KULLANICININ İDDİASI: "{user_query}"
VERİLEN KARAR: {precomputed_verdict}

HABER KAYNAKLARI:
{json.dumps(sources_summary, ensure_ascii=False)}

YAZIM KURALLARI:
1. "Sistemimiz", "algoritmamız", "NLI skoru" gibi teknik jargon KULLANMA. Sanki bir gazeteci arkadaşın sana sormuş gibi doğal anlat.
2. Kararın nedenini somut verilerle açıkla. Örneğin: "Haberlere baktığımızda sınav öne çekilmiş, yani daha erken bir tarihe alınmış. Ancak senin iddian 'ileri alındı' diyor ki bu ertelenmek anlamına gelir. Dolayısıyla bu bilgi doğru değil."
3. Kaynak isimlerini doğal bir şekilde kullan: "Hürriyet'in haberine göre..." veya "Milliyet ve Anadolu Ajansı'nın aktardığına göre..."
4. Kısa ve öz yaz, 3-5 cümle yeterli. Uzun paragraflar yazma.
5. Samimi ama profesyonel ol: "Baktığımızda...", "Mevcut haberlere göre..." gibi ifadeler kullan.

Yanıtı SADECE şu JSON formatında ver:
{{
    "step_by_step_analysis": "Kısa analiz özeti",
    "verdict": "{precomputed_verdict}",
    "truth_score": {0.05 if precomputed_verdict == "YALANLANDI" else 0.95 if precomputed_verdict == "DOĞRULANDI" else 0.5},
    "explanation": "Doğal, samimi ve profesyonel açıklama..."
}}"""
        else:
            intent_instruction = ""
            if intent == "question":
                intent_instruction = f"""Kullanıcı bir SORU sordu: "{user_query}"

ZORUNLU KURALLAR:
1. Sana aşağıda HABER KAYNAKLARI verilmiş. Bunları satır satır oku.
2. Bu haberlerdeki bilgileri kullanarak soruyu NET BİR ŞEKİLDE cevapla.
3. Mutlaka en az 2 kaynak adı belirt (Örn: "Hürriyet'in haberine göre...", "Independent Türkçe'nin aktardığına göre...").
4. "Kesin bilgiye ulaşamadım", "net bir sonuç yok" gibi kaçamak cevaplar KESINLIKLE YASAK.
5. Haberlerde ne yazıyorsa onu söyle. Haberlerin çoğunluğu bir yöne işaret ediyorsa o yönde cevap ver.
6. Hüküm: Soruyu cevaplayabildiysen DOĞRULANDI, haberlerde gerçekten hiç bilgi yoksa KANIT YETERSİZ."""
            else:
                intent_instruction = f"""Kullanıcı bir İDDİA sundu: "{user_query}"
Haberlere dayanarak bu iddianın doğru mu yanlış mı olduğuna karar ver.
Mutlaka en az 2 kaynak adı belirt.
Hüküm Şunlardan Biri Olmalı: DOĞRULANDI, YALANLANDI, KARMAŞIK, KANIT YETERSİZ."""

            prompt = f"""Sen deneyimli bir haber analisti ve gazeteci olarak görev yapıyorsun.

BUGÜNÜN TARİHİ: {current_date}

{intent_instruction}

HABER KAYNAKLARI (BUNLARI MUTLAKA OKU VE KULLAN!):
{json.dumps(sources_summary, ensure_ascii=False)}

YAZIM KURALLARI:
1. Samimi ama profesyonel bir dil kullan. "Sistemimiz" gibi robotik ifadeler YASAK.
2. Haberlerdeki somut bilgileri ver: tarihler, isimler, olaylar.
3. "Baktığımızda...", "X'in haberine göre..." gibi doğal ifadeler kullan.
4. 3-6 cümle yaz. Çok kısa veya çok uzun olma.

Yanıtı SADECE şu JSON formatında ver:
{{
    "step_by_step_analysis": "Kısa analiz",
    "verdict": "HÜKÜM",
    "truth_score": 0.0,
    "explanation": "Kaynaklara dayanan, somut ve doğal açıklama..."
}}"""

        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen samimi, dürüst ve bilgili bir haber analistisin. Sana verilen haberleri dikkatlice okur, somut bilgileri çıkarır ve insanlara anlaşılır bir dille aktarırsın. Asla kaçamak cevap vermezsin."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=800
        )
        
        content = completion.choices[0].message.content.strip()
        if "```json" in content: content = content.split("```json")[-1].split("```")[0].strip()
        elif "```" in content: content = content.split("```")[-1].split("```")[0].strip()
        
        return json.loads(content)
    except Exception as e:
        print(f"Unified Analysis Error: {e}")
        return {"verdict": "BELİRSİZ", "explanation": "Analiz sırasında bir hata oluştu."}

async def decompose_claims_with_llm(text: str) -> list:
    """
    Uzun bir paragrafı içindeki bağımsız iddialara ayırır.
    """
    # Basitlik ve hız için: Eğer metin kısaysa parçalama yapma
    if len(text.split()) < 12:
        return [text]
        
    try:
        prompt = f"""Aşağıdaki metni anlamlı, atomik ve doğrulanabilir iddialara ayır.
Her iddia mutlaka asıl özneleri (şirket adı, kişi adı, marka) içermelidir.

Metin: {text}

Yanıtı aşağıdaki JSON formatında ver:
{{
    "claims": ["Spesifik iddia 1 (Örn: Apple otomobil projesini iptal etti)", "Spesifik iddia 2"]
}}

Sadece JSON formatında yanıt ver. Maksimum 3 iddia üret:"""
        
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[
                {"role": "system", "content": "Sen bir haber doğrulama asistanısın. Metinleri atomik iddialara ayırmakla görevlisin."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=300
        )
        
        content = completion.choices[0].message.content.strip()
        if "```json" in content: content = content.split("```json")[-1].split("```")[0].strip()
        elif "```" in content: content = content.split("```")[-1].split("```")[0].strip()
        
        try:
            result = json.loads(content)
            return result.get("claims", [text])
        except:
            return [text]
    except Exception as e:
        print(f"Claim Decomposition Error: {e}")
        return [text]
