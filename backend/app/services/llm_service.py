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
    sources_summary: list, user_query: str, current_date: str, forced_verdict: str = None
) -> dict:
    """
    HIZ VE KALİTE GÜNCELLEMESİ: Analiz ve XAI özetini tek seferde üretir.
    Kararı yerel modelden (forced_verdict) öneri olarak alır ve akıllıca denetler.
    """
    try:
        sources = [{
            "baslik": n.get('title', ''), 
            "ozet": n.get('content', '')[:300],
            "tarih": n.get('published_at', 'Tarih Belirtilmemiş')
        } for n in sources_summary[:5]]
        
        # Eğer bir önerilen hüküm varsa, prompt'a ekle
        verdict_instruction = ""
        if forced_verdict:
            verdict_instruction = f"\n⚠️ MODEL ÖNERİSİ: Ön analiz algoritmaları bu iddia için '{forced_verdict}' hükmünü önerdi. Ancak bir uzman teyitçi olarak, sunulan resmi kaynakları çok titiz incele. İddiada geçen rakamlar, yüzdeler, isimler veya tarihler kanıt belgelerindeki resmi verilerle çelişiyorsa/uymuyorsa hükmü KESİNLİKLE 'YANILTICI' veya 'ŞÜPHELİ' yap. Nihai 'verdict' değerini senin bu derin mantıksal süzgecine göre belirle."

        prompt = f"""Sistem: FactCheck-AI Üst Düzey Analiz Terminali. 
Dil: TÜRKÇE. Bugünün Tarihi: {current_date} | Sorgu: "{user_query}"
Veriler: {json.dumps(sources, ensure_ascii=False)}
{verdict_instruction}

Görev: Kullanıcıya en net ve kafa karışıklığı yaratmayan teyit raporunu sun.

ANLATIM DİLİ:
- ÜSLUP: Profesyonel, tarafsız ve net ol. Fazla samimiyetten (dostum, arkadaşım vb.) veya aşırı teknik terimlerden (veri seti, algoritma vb.) kaçın.
- SUMMARY: Doğrudan cevabı ver. Bilgi kirliliğini giderecek, herkesin anlayabileceği duru bir dil kullan. (Örn: "Doların 10 TL olduğu iddiası güncel verilerle uyuşmamaktadır. Mevcut piyasa kurları 44 TL seviyesindedir.")
- ANALYSIS: Kanıtlar arasındaki farkı (tarih, kaynak güvenilirliği vb.) objektif bir şekilde açıkla.

Yanıt Formatı (Sadece JSON):
{{
    "analysis": "Durumun objektif ve profesyonel analizi.",
    "verdict": "DOĞRULANDI, YANILTICI veya ŞÜPHELİ",
    "category": "Kategori İsmi",
    "truth_score": 0.0 ile 1.0 arası puan,
    "summary": "Herkes için uygun, tarafsız ve doğrudan net özet.",
    "findings": [
        "🔎 MEVCUT DURUM: [Gerçekleşen durumun özeti]",
        "📌 KANITLAR: [Haberlerdeki somut bilgiler]",
        "💡 SONUÇ: [Net ve bilgilendirici son hüküm]"
    ]
}}
"""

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
        return {"verdict": "ŞÜPHELİ", "summary": "Analiz yapılamadı.", "analysis": "", "findings": []}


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
