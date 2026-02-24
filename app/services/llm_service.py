import json
from openai import AsyncOpenAI
import os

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

async def determine_verdict_with_llm(user_input: str, similar_news: list, intent: str) -> str:
    """
    Haber içeriklerine bakarak nihai hükmü (EVET, HAYIR, TARTIŞMALI, BELİRSİZ) belirler.
    """
    if not similar_news:
        return "BELİRSİZ"
    if intent == "chat":
        return "SOHBET"
    if intent == "question":
        return "CEVAPLANDI"

    try:
        context = ""
        for i, n in enumerate(similar_news[:5]):
            context += f"Kaynak {i+1}: {n['title']} - {n['content'][:300]}\n"
            
        prompt = f"""Görevin: Kullanıcının iddiası ile haber kaynaklarını karşılaştırıp 4 hükümden birini seçmek.

İddia: "{user_input}"

Haber Kaynakları:
{context}

Hükümler:
- 'EVET': Haberler iddiayı net bir şekilde doğruluyor.
- 'HAYIR': Haberler iddiayı net bir şekilde yalanlıyor veya aksini söylüyor.
- 'TARTIŞMALI': Bazı kaynaklar onaylıyor, bazıları yalanlıyor veya konu hala net değil.
- 'BELİRSİZ': Kaynaklar iddia ile ilgili yeterli bilgi içermiyor veya iddiayı ne doğruluyor ne yalanlıyor.

Sadece hükmü yaz (EVET, HAYIR, TARTIŞMALI, BELİRSİZ):"""

        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            max_tokens=10
        )
        verdict = completion.choices[0].message.content.strip().upper()
        for v in ["EVET", "HAYIR", "TARTIŞMALI", "BELİRSİZ"]:
            if v in verdict: return v
        return "BELİRSİZ"
    except Exception as e:
        print(f"Verdict Determination Error: {e}")
        return "BELİRSİZ"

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
- Tespit Edilen Hüküm: {verdict}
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

async def decompose_claims_with_llm(text: str) -> list:
    """
    Uzun bir paragrafı içindeki bağımsız iddialara ayırır.
    """
    try:
        prompt = f"""Aşağıdaki metni anlamlı ve doğrulanabilir iddialara ayır.
Metin: {text}

Yanıtı aşağıdaki JSON formatında ver:
{{
    "claims": ["iddia 1", "iddia 2"]
}}

Sadece JSON formatında yanıt ver. Maksimum 3-4 iddia üret:"""
        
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
        try:
            result = json.loads(response_content)
            return result.get("claims", [text])
        except:
            return [text]
    except Exception as e:
        print(f"Claim Decomposition Error: {e}")
        return [text]
