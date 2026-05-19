import json
import asyncio
from openai import AsyncOpenAI
import os
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.deepinfra.com/v1/openai")
LLM_API_KEY = os.getenv("LLM_API_KEY") or os.getenv("DEEPINFRA_API_KEY") or "your_deepinfra_key_here"

MODEL_FLASH = "meta-llama/Meta-Llama-3.1-8B-Instruct"
MODEL_PRO = "meta-llama/Meta-Llama-3.1-8B-Instruct"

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

Görev 1 - NİYET TESPİT (intent):
- "chat": Sadece selamlama (selam, merhaba, günaydın), hal hatır sorma (nasılsın, naber), hava durumu soruları (örn: "Bugün hava nasıl", "yarın yağmur yağacak mı") veya teyit konusu olmayan genel sohbetler.
- "verify": Tarihi gerçekler, coğrafi gerçekler, haberler, iddialar veya teyit edilebilir/araştırılabilir her türlü somut bilgi beyanı (soru olmasa dahi, örn: "Türkiye'nin başkenti Ankara'dır", "Dünya yuvarlaktır").

Görev 2 - SORGU OPTİMİZASYONU (sadece intent=verify ise):
- "tanıtıldı", "test edildi", "açıklandı" gibi eylem fiillerini koru
- Uzun sayıları kelimeye çevir
- En fazla 5 kelime

Örnekler:
- "Merhaba nasılsın" → intent: "chat"
- "Bugün hava nasıl olacak?" → intent: "chat"
- "Erdoğan istifa etti" → intent: "verify"
- "Türkiye'nin başkenti Ankara'dır" → intent: "verify"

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
            verdict_instruction = f"\n⚠️ SİSTEM HÜKMÜ: Ön analiz algoritmaları bu iddia için '{forced_verdict}' hükmünü belirledi. Eğer sunulan kaynaklar (Veriler) bu hükmü doğrudan veya dolaylı olarak destekliyorsa, bu hükme SIKICA BAĞLI KAL ve değiştirme. Kendi öznel yorumların veya aşırı bilimsel şüpheciliğin nedeniyle gerçek iddiaları (örn: Kangal köpeklerinin depresyona girmesi) 'ŞÜPHELİ'ye çekme. Ancak kaynaklarda iddiayı yalanlayan net bilgiler varsa (örn: kaynaklar Erdoğan'ın Cumhurbaşkanı olduğunu söylerken iddia Elon Musk'ın Cumhurbaşkanı olduğunu iddia ediyorsa) veya iddia evrensel bir yalan ise hükmü KESİNLİKLE 'YANILTICI' veya 'ŞÜPHELİ' yap."

        prompt = f"""Sistem: FactCheck-AI Üst Düzey Analiz Terminali. 
Dil: TÜRKÇE. Bugünün Tarihi: {current_date} | Sorgu: "{user_query}"
Veriler: {json.dumps(sources, ensure_ascii=False)}
{verdict_instruction}

Görev: Kullanıcıya en net ve kafa karışıklığı yaratmayan teyit raporunu sun.

⚠️ ÖNEMLİ (KAYNAKSIZ DURUMLAR İÇİN KILAVUZ):
Eğer yukarıdaki 'Veriler' listesi boş veya yetersizse, KENDİ BİLGİ BİRİKİMİNİ (internal knowledge) kullanarak iddiayı değerlendir:
1. İddia evrensel olarak bilinen bir yalan, komplo teorisi, safsata veya absürt bir ifade ise (örn: "Ay dünyadan büyüktür", "Elon Musk Türkiye Cumhurbaşkanı oldu", "Türkiye dünyada en fazla petrol üreten ülkedir") nihai verdict değerini kesinlikle "YANILTICI" yap.
2. İddia evrensel bir gerçek ise (örn: "Türkiye'nin başkenti Ankara'dır", "Türkiye NATO üyesidir") "DOĞRULANDI" yap.
3. Kanıtları belirsiz olan komplo teorileri, bilimsel olarak tartışmalı konular veya spekülatif iddialarda (örn: "sosyal medya şirketleri gizlice kullanıcıları dinliyor", "5G baz istasyonları sağlığa zararlıdır", "Türkiye ekonomisi 2025'te yüzde 10 büyüdü") nihai verdict değerini kesinlikle "ŞÜPHELİ" yap.

ANLATIM DİLİ:
- ÜSLUP: Profesyonel, tarafsız ve net ol. Fazla samimiyetten veya yapay cümle yapılarından kaçın. Cümleler akıcı, anlaşılır ve doğrudan olmalıdır.
- SUMMARY: Doğrudan cevabı ver. Bilgi kirliliğini giderecek, herkesin anlayabileceği duru bir dil kullan. (Örn: "Elon Musk'ın Türkiye Cumhurbaşkanı olduğu iddiası asılsızdır. Türkiye Cumhurbaşkanı Recep Tayyip Erdoğan'dır.")
- ANALYSIS: Kanıtlar arasındaki farkı (tarih, kaynak güvenilirliği vb.) objektif ve düzgün Türkçe cümlelerle açıkla.
- FINDINGS (Bulgular):
  * "🔎 MEVCUT DURUM" kısmı kesinlikle yapay olmamalı, iddianın gerçek durumunu doğrudan bildirmelidir (Örn: "🔎 MEVCUT DURUM: Türkiye'nin mevcut cumhurbaşkanı Recep Tayyip Erdoğan olup, Elon Musk'ın bu göreve geldiğine dair hiçbir resmi veri yoktur.").
  * "📌 KANITLAR" kısmı haberlerde geçen somut görüşme veya bilgileri aktarmalıdır.
  * "💡 SONUÇ" kısmı iddianın asılsızlığını veya doğruluğunu net bir cümleyle bağlamalıdır.

Yanıt Formatı (Sadece JSON):
{{
    "analysis": "Durumun objektif ve profesyonel analizi.",
    "verdict": "DOĞRULANDI, YANILTICI veya ŞÜPHELİ",
    "category": "Kategori İsmi",
    "truth_score": 0.0 ile 1.0 arası puan,
    "summary": "Herkes için uygun, tarafsız ve doğrudan net özet.",
    "findings": [
        "🔎 MEVCUT DURUM: [Gerçekleşen durumun doğrudan ve net özeti]",
        "📌 KANITLAR: [Haberlerde geçen somut bulgular]",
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

async def extract_claim_from_news(title: str, content: str) -> str:
    try:
        prompt = f"""Bir haber linkinden kazınan veriler aşağıdadır.
Haber Başlığı: "{title}"
Haber İçeriği: "{content[:2000]}"

Görev: Bu haberin içerdiği, doğrulanmaya (teyit edilmeye) en uygun olan ana iddiayı veya haberi özetleyen EN FAZLA 1 CÜMLELİK net bir iddia cümlesi çıkar. 
Çıkaracağın iddia Türkçe olmalı ve doğrudan teyit motoruna sorgu olarak verilebilecek sadelikte olmalıdır.
Ekstra açıklama yazma, sadece iddia cümlesini dön.

Örnek:
Girdi Başlık: "Enflasyon rakamları belli oldu"
Girdi İçerik: "TÜİK verilerine göre yıllık enflasyon yüzde 30'a geriledi..."
Çıktı: "Yıllık enflasyon yüzde 30'a geriledi"

Yanıt (Sadece iddia cümlesi):"""
        completion = await llm_client.chat.completions.create(
            model=MODEL_FLASH, messages=[{"role": "user", "content": prompt}],
            temperature=0.1, max_tokens=100
        )
        return completion.choices[0].message.content.strip().strip('"')
    except Exception as e:
        print(f"Claim Extraction Error: {e}")
        return title

LLM_MODEL_NAME = MODEL_PRO
