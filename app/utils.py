import re
from datetime import datetime

def extract_dates_from_text(text: str) -> list:
    """Metinden tarihleri çıkarır ve datetime objeleri listesi olarak döner"""
    dates = []
    
    iso_pattern = r'\b(\d{4}-\d{2}-\d{2})\b'
    eu_pattern = r'\b(\d{2}\.\d{2}\.\d{4})\b'
    us_pattern = r'\b(\d{2}/\d{2}/\d{4})\b'
    written_pattern = r'\b(\d{1,2}\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{4})\b'
    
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
        return 1.0
        
    try:
        if news_date_str.endswith('Z'):
            news_date = datetime.fromisoformat(news_date_str[:-1])
        else:
            news_date = datetime.fromisoformat(news_date_str.replace('Z', '+00:00'))
        
        min_diff = min([abs((news_date.date() - q_date.date()).days) for q_date in query_dates])
        
        if min_diff <= 1: return 1.0
        elif min_diff <= 3: return 0.9
        elif min_diff <= 7: return 0.8
        elif min_diff <= 14: return 0.7
        elif min_diff <= 30: return 0.6
        elif min_diff <= 90: return 0.4
        elif min_diff <= 180: return 0.2
        else: return 0.1
            
    except ValueError:
        return 0.5

def calculate_verification_metrics(similar_news_items: list, source_diversity_score: float, 
                                temporal_score: float, llm_score: float) -> dict:
    """Doğrulama işleminin teknik başarısını ölçer."""
    tp = len(similar_news_items)
    fp = max(0, int(tp * (1 - source_diversity_score)))
    fn = max(0, int(tp * (1 - temporal_score)))
    tn = max(0, int(tp * (1 - llm_score)))
    
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    accuracy = (tp + tn) / (tp + tn + fp + fn) if (tp + tn + fp + fn) > 0 else 0
    
    return {
        "precision": round(precision, 3),
        "recall": round(recall, 3),
        "f1_score": round(f1_score, 3),
        "accuracy": round(accuracy, 3)
    }

def calculate_single_claim_metrics(similar_news: list, source_diversity: int, 
                                temporal_score: float, confidence_score: float) -> dict:
    """Tekli iddialar için başarı metrikleri."""
    tp = len(similar_news)
    fp = max(0, 3 - tp)
    fn = max(0, 1 - source_diversity)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    return {"precision": round(precision, 3), "recall": round(recall, 3), "f1_score": round(f1_score, 3), "accuracy": round(confidence_score, 3)}
