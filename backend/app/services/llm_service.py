import json
import asyncio
from openai import AsyncOpenAI
import os
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
LLM_API_KEY = os.getenv("LLM_API_KEY") or os.getenv("DEEPINFRA_API_KEY") or "your_deepinfra_key_here"

MODEL_FLASH = "deepseek-ai/DeepSeek-V4-Flash"
MODEL_PRO = "deepseek-ai/DeepSeek-V4-Pro"

llm_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY, timeout=45.0)

def clean_json_response(content: str) -> str:
    content = content.strip()
    if "```json" in content:
        content = content.split("```json")[-1].split("```")[0].strip()
    elif "```" in content:
        content = content.split("```")[-1].split("```")[0].strip()
    return content

async def get_intent_and_search_query(text: str, current_date: str = "") -> dict:
    try:
        prompt = f"""Bugün: {current_date}. Kullanıcı şunu girdi: "{text}"

Görev 1 - NİYET TESPİT: Aşağıdaki kurallara göre intent belirle:
- "chat": Selamlama (Merhaba, Selam), gündelik soru (Hava nasıl, Nasılsın), genel konuşma, doğrulama gerektirmeyen her şey
- "verify": Bir iddia, haber, bilgi veya olayın doğruluğu sorgulanıyorsa

Görev 2 - SORGU OPTİMİZASYONU (sadece intent=verify ise):
- "tanıtıldı", "test edildi", "açıklandı" gibi eylem fiillerini koru
- Uzun sayıları kelimeye çevir
- En fazla 5 kelime

Örnekler:
- "Merhaba nasılsın" → intent: "chat"
- "Bugün hava nasıl" → intent: "chat"
- "Erdoğan istifa etti" → intent: "verify"

Sadece JSON: {{"intent": "chat veya verify", "search_query": "..."}}"""
        completion = await llm_client.chat.completions.create(
            model=MODEL_FLASH, messages=[{"role": "user", "content": prompt}],
            temperature=0.0, max_tokens=120, response_format={"type": "json_object"}
        )
        return json.loads(clean_json_response(completion.choices[0].message.content))
    except: return {"intent": "verify", "search_query": text}

async def generate_final_report_with_llm(
    sources_summary: list, user_query: str, current_date: str, precomputed_verdict: str = None
) -> dict:
    """
    HIZ VE KALİTE GÜNCELLEMESİ: Analiz ve XAI özetini tek seferde üretir.
    """
    try:
        sources = [{
            "baslik": n.get('title', ''), 
            "ozet": n.get('content', '')[:300],
            "tarih": n.get('published_at', 'Tarih Belirtilmemiş')
        } for n in sources_summary[:5]]
        
        prompt = f"""Sistem: FactCheck-AI Üst Düzey Analiz Terminali. 
Dil: TÜRKÇE. Bugünün Tarihi: {current_date} | Sorgu: "{user_query}"
Veriler: {json.dumps(sources, ensure_ascii=False)}

Görev: Yukarıdaki kaynakları sentezleyerek bir rapor hazırla.

HİYERARŞİK KURALLAR (LATEST-FIRST):
1. ANA ODAK: Raporun girişini, sonucunu (Verdict) ve ana özetini EN GÜNCEL habere göre yap. Kullanıcı her zaman "şimdi ne olduğunu" merak eder.
2. TARİHSEL ARKA PLAN: Daha eski tarihli benzer haberleri sadece "Geçmiş Bilgisi" veya "Benzer Vakalar" olarak belirt. Eski haberlerin, yeni haberin önüne geçmesine veya sonucu değiştirmesine izin verme.
3. KARŞILAŞTIRMA: Eğer güncel haber ile eski haber arasında fark varsa, bunu "Geçmişte X olmuştu ancak bugün Y gerçekleşti" şeklinde net bir şekilde raporla.
4. SUMMARY: İlk cümle her zaman EN YENİ bilgiyi içermeli.

VERDICT KARARI KURALLARI:
- "DOĞRULANDI": Güvenilir kaynaklarca açıkça doğrulanan, net kanıtı olan olgular.
- "YALANLANDI": Güvenilir kaynaklarca açıkça çürütülen, kanıtı olmayan tamamen yanlış iddialar.
- "ŞÜPHELİ": Aşağıdaki durumlarda MUTLAKA kullan:
  * Bilim dünyasında veya uzmanlar arasında tartışmalı olan konular (5G, komplo teorileri vb.)
  * Kesin rakam veya tarih doğrulanamıyorsa
  * Kaynaklar birbiriyle çelişiyorsa
  * İddia kısmen doğru kısmen yanlışsa

Yanıt Formatı (Sadece JSON):
{{
    "analysis": "Güncel olayın detayları ve geçmiş olaylarla farkları.",
    "verdict": "DOĞRULANDI, YALANLANDI veya ŞÜPHELİ",
    "category": "Kategori İsmi",
    "truth_score": 0.95,
    "summary": "EN GÜNCEL habere odaklanan, geçmişi sadece referans alan profesyonel özet.",
    "findings": ["GÜNCEL DURUM: [En yeni haber detayı]", "GEÇMİŞ BİLGİSİ: [Eski vaka referansı]", "ANALİZ: [Zaman farkı açıklaması]"]
}}"""

        completion = await llm_client.chat.completions.create(
            model=MODEL_PRO,
            messages=[
                {"role": "system", "content": "Sen dünyanın en titiz teyit uzmanısın. ASLA aynı bilgiyi veya aynı cümleyi iki kez yazmazsın. Raporun her kelimesi benzersiz ve katma değerli olmalıdır. Tekrar yapan raporlar sistem tarafından reddedilir."}, 
                {"role": "user", "content": prompt}
            ],
            temperature=0.3, max_tokens=1000, response_format={"type": "json_object"}
        )
        return json.loads(clean_json_response(completion.choices[0].message.content))
    except Exception as e:
        print(f"Final Report Error: {e}")
        return {"verdict": "KANIT YETERSİZ", "summary": "Analiz yapılamadı.", "analysis": "", "findings": []}

async def generate_xai_explanation_with_llm(*args, **kwargs):
    # Geriye dönük uyumluluk için, ama artık kullanılmayacak
    return "Analiz tamamlandı."

async def batch_verify_relevance_with_llm(user_query: str, news_items: list) -> list:
    if not news_items: return []
    try:
        items_text = "\n".join([f"ID:{i} | {it['title']}" for i, it in enumerate(news_items)])
        prompt = f"Sorgu: '{user_query}'\nAlakalı ID'ler JSON: {{\"relevant_ids\": [0]}}\nHaberler:\n{items_text}"
        completion = await llm_client.chat.completions.create(
            model=MODEL_FLASH, messages=[{"role": "user", "content": prompt}],
            temperature=0.0, max_tokens=100, response_format={"type": "json_object"}
        )
        result = json.loads(clean_json_response(completion.choices[0].message.content))
        return [True if i in result.get("relevant_ids", []) else False for i in range(len(news_items))]
    except: return [True] * len(news_items)

LLM_MODEL_NAME = MODEL_PRO
