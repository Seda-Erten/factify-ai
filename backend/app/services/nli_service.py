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
    """
    if HF_API_KEY and HF_API_KEY != "hf_...":
        try:
            # Model bazen zero-shot bekleyebilir, bazen text-classification. 
            # En güvenli format:
            payload = {
                "inputs": claim,
                "parameters": {"candidate_labels": ["entailment", "contradiction", "neutral"]}
            }
            
            import asyncio
            response = await asyncio.to_thread(
                lambda: requests.post(API_URL, headers=headers, json=payload, timeout=10)
            )
            
            if response.status_code == 200:
                results = response.json()
                # Zero-shot dönerse: {"labels": ["entailment", ...], "scores": [0.9, ...]}
                if isinstance(results, dict) and "labels" in results:
                    scores = dict(zip(results["labels"], results["scores"]))
                    return {
                        "entailment": scores.get("entailment", 0.0),
                        "contradiction": scores.get("contradiction", 0.0),
                        "neutral": scores.get("neutral", 0.0)
                    }
                # Text-classification dönerse: [{"label": "entailment", "score": 0.9}, ...]
                elif isinstance(results, list) and len(results) > 0:
                    data = results[0] if isinstance(results[0], list) else results
                    scores = {item["label"].lower(): item["score"] for item in data}
                    return {
                        "entailment": scores.get("entailment", 0.0),
                        "contradiction": scores.get("contradiction", 0.0),
                        "neutral": scores.get("neutral", 0.0)
                    }
            else:
                print(f"HF API NLI başarısız: {response.text}, LLM Fallback devreye giriyor.")
        except Exception as e:
            print(f"NLI Istek Hatası: {e}, LLM Fallback devreye giriyor.")

    # FALLBACK: HF API başarısızsa veya key yoksa LLM devreye girer
    return await _fallback_nli_deepseek(claim, context)

async def _fallback_nli_deepseek(claim: str, context: str) -> dict:
    """
    Hugging Face çalışmazsa DeepSeek'i NLI modeli gibi kullanıp skoru JSON olarak alır.
    """
    # Geriye dönük uyumluluk için LLM_MODEL_NAME aliasını kullanıyoruz
    from app.services.llm_service import llm_client, LLM_MODEL_NAME
    
    prompt = f"""Sen bir NLI (Natural Language Inference) modelisin. İki metni kıyasla.
Metin 1 (Haber Gerçeği): "{context[:800]}"
Metin 2 (Kullanıcı İddiası): "{claim}"

GÖREV: Metin 2, Metin 1 ile çelişiyor mu (contradiction), destekliyor mu (entailment), yoksa alakasız mı (neutral)?
SADECE ŞU JSON FORMATINDA YANIT VER:
{{
  "entailment": 0.0,
  "contradiction": 0.0,
  "neutral": 1.0
}}
"""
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
