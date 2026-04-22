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
    Hugging Face Inference API üzerinden NLI skorlarını alır.
    Eğer hata verirse LLM'e fallback yapar.
    """
    if HF_API_KEY and HF_API_KEY != "hf_...":
        try:
            # "XLM-Roberta" genelde [SEP] yerine tek string </s></s> beklentisi yapabilir
            # Text-classification endpointine uygun string birleştirme:
            response = requests.post(API_URL, headers=headers, json={
                "inputs": f"{claim} </s></s> {context[:1000]}"
            }, timeout=10)
            
            if response.status_code == 200:
                results = response.json()
                if isinstance(results, list) and len(results) > 0 and isinstance(results[0], list):
                    scores = {item["label"]: item["score"] for item in results[0]}
                    return {"entailment": scores.get("entailment", 0), "contradiction": scores.get("contradiction", 0), "neutral": scores.get("neutral", 0)}
                elif isinstance(results, list) and len(results) > 0:
                    scores = {item["label"]: item["score"] for item in results}
                    return {"entailment": scores.get("entailment", 0), "contradiction": scores.get("contradiction", 0), "neutral": scores.get("neutral", 0)}
            else:
                print(f"HF API NLI başarısız: {response.text}, LLM Fallback devreye giriyor.")
        except Exception as e:
            print(f"NLI Istek Hatası: {e}, LLM Fallback devreye giriyor.")

    # FALLBACK to LLM if HF API fails or token is missing
    return await _fallback_nli_deepseek(claim, context)

async def _fallback_nli_deepseek(claim: str, context: str) -> dict:
    """
    Hugging Face patlarsa DeepSeek'i NLI modeli gibi kullanıp skoru JSON olarak alır.
    """
    from app.services.llm_service import llm_client, LLM_MODEL_NAME
    prompt = f"""Sen bir NLI (Natural Language Inference) modelisin. İki metni kıyasla.

Metin 1 (Haber Gerçeği): "{context[:800]}"
Metin 2 (Kullanıcı İddiası): "{claim}"

GÖREV: Metin 2, Metin 1 ile çelişiyor mu (contradiction), destekliyor mu (entailment), yoksa alakasız mı (neutral)?
ÖZEL KURAL: Eğer tarihlerde veya yön bildiren eylemlerde (örn: 'ileri alındı' vs 'öne çekildi/geri alındı') terslik varsa KESİNLİKLE çelişki (contradiction = 0.99) ver.

SADECE ŞU JSON FORMATINDA YANIT VER (örnekteki rakamları GERÇEK duruma göre GÜNCELLE, kopyalama!):
{{
  "entailment": 0.0,
  "contradiction": 0.99,
  "neutral": 0.0
}}
"""
    try:
        completion = await llm_client.chat.completions.create(
            model=LLM_MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0,
            response_format={ "type": "json_object" } if "deepseek" in LLM_MODEL_NAME.lower() or "gpt" in LLM_MODEL_NAME.lower() else None
        )
        content = completion.choices[0].message.content.strip()
        if "```json" in content: content = content.split("```json")[-1].split("```")[0].strip()
        elif "```" in content: content = content.split("```")[-1].split("```")[0].strip()
        
        result = json.loads(content)
        return {
            "entailment": float(result.get("entailment", 0.0)),
            "contradiction": float(result.get("contradiction", 0.0)),
            "neutral": float(result.get("neutral", 1.0))
        }
    except Exception as e:
        print(f"LLM Fallback Error: {e}")
        return {"entailment": 0.0, "contradiction": 0.0, "neutral": 1.0}
