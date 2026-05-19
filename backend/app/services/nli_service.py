import os
import requests
import json
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv()

HF_API_KEY = os.getenv("HF_API_KEY", "")
# Daha stabil bir text-classification NLI modeli
API_URL = "https://router.huggingface.co/hf-inference/models/symanto/xlm-roberta-base-snli-mnli-anli-xnli"

headers = {"Authorization": f"Bearer {HF_API_KEY}"}

async def get_nli_score(claim: str, context: str) -> dict:
    """
    Hızlı ve yüksek kararlılık için doğrudan Llama-3.3-70B tabanlı NLI analizini çalıştırır.
    """
    return await _fallback_nli_deepseek(claim, context)

async def _fallback_nli_deepseek(claim: str, context: str) -> dict:
    """
    Hugging Face çalışmazsa DeepSeek'i NLI modeli gibi kullanıp skoru JSON olarak alır.
    """
    # Geriye dönük uyumluluk için LLM_MODEL_NAME aliasını kullanıyoruz
    from app.services.llm_service import llm_client, LLM_MODEL_NAME
    
    prompt = f"""Sen gelişmiş bir Doğal Dil Çıkarımı (NLI) modelisin. Aşağıdaki iki metin arasındaki mantıksal ve anlamsal ilişkiyi analiz et:

Metin 1 (Haber Kanıtı): "{context[:800]}"
Metin 2 (Kullanıcı İddiası): "{claim}"

GÖREV: Metin 2'nin Metin 1 ile olan ilişkisini şu üç kategori üzerinden değerlendir ve olasılık skorlarını (0.0 ile 1.0 arasında) ata:
- "entailment": Metin 2'deki iddia, Metin 1'deki bilgiler tarafından doğrudan doğrulanıyor veya destekleniyorsa (örn: eş anlamlı ifadeler, doğrulayıcı haberler).
- "contradiction": Metin 2'deki iddia, Metin 1'deki bilgilerle doğrudan çelişiyor veya yalanlanıyorsa.
- "neutral": Metin 1, Metin 2'deki iddiayı ne doğruluyor ne de yalanlıyorsa (bilgi eksikliği veya alakasızlık).

Kurallar:
1. Skorlar olasılık belirtmelidir (toplamları 1.0 olmalıdır).
2. İlişki hangisine en yakınsa ona en yüksek skoru (örn. 0.9 veya 1.0) ver.

SADECE ŞU JSON FORMATINDA YANIT VER:
{{
  "entailment": 0.0,
  "contradiction": 0.0,
  "neutral": 0.0
}}"""
    try:
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            response_format={ "type": "json_object" }
        )
        content = completion.choices[0].message.content.strip()
        if "```json" in content: content = content.split("```json")[-1].split("```")[0].strip()
        result = json.loads(content)
        return {
            "entailment": float(result.get("entailment", 0.0)),
            "contradiction": float(result.get("contradiction", 0.0)),
            "neutral": float(result.get("neutral", 0.0))
        }
    except Exception as e:
        print(f"LLM Fallback Error: {e}")
        return {"entailment": 0.0, "contradiction": 0.0, "neutral": 1.0}
