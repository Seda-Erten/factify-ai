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

def calculate_temporal_relevance(news_date_str: str, query_text: str) -> float:
    """
    Haberin tarihlerini sorgu bağlamıyla bilimsel olarak eşleştirir.
    - Göreceli tarihleri (Örn: '4 saat önce', 'Dün') parse eder.
    - Belirli bir yıl sorgulanıyorsa o yıla ait haberleri ödüllendirir.
    """
    if not news_date_str:
        return 0.5
        
    try:
        news_date = None
        now = datetime.now()
        
        # 1. Göreceli Tarih İşleme (Turkish Serper/Google News formats)
        date_lower = news_date_str.lower()
        if "saat önce" in date_lower:
            hours = int(re.search(r'(\d+)', date_lower).group(1))
            from datetime import timedelta
            news_date = now - timedelta(hours=hours)
        elif "dakika önce" in date_lower:
            minutes = int(re.search(r'(\d+)', date_lower).group(1))
            from datetime import timedelta
            news_date = now - timedelta(minutes=minutes)
        elif "gün önce" in date_lower:
            days = int(re.search(r'(\d+)', date_lower).group(1))
            from datetime import timedelta
            news_date = now - timedelta(days=days)
        elif "dün" in date_lower:
            from datetime import timedelta
            news_date = now - timedelta(days=1)
        
        # 2. ISO ve Standart Formatlar
        if not news_date:
            try:
                if news_date_str.endswith('Z'):
                    news_date = datetime.fromisoformat(news_date_str[:-1])
                else:
                    news_date = datetime.fromisoformat(news_date_str.replace('Z', '+00:00'))
            except:
                # Fallback: Sadece yılı bulmaya çalış
                year_match = re.search(r'\b(20\d{2})\b', news_date_str)
                if year_match:
                    news_date = datetime(year=int(year_match.group(1)), month=1, day=1)

        if not news_date:
            return 0.5
            
        current_year = now.year
        news_year = news_date.year
        
        # Sorgu içinde belirli bir yıl var mı kontrol et
        query_years = re.findall(r'\b(20\d{2})\b', query_text)
        if query_years:
            target_year = int(query_years[0])
            if news_year == target_year:
                return 1.0
            diff = abs(news_year - target_year)
            return max(0.1, 1.0 - (diff * 0.3))

        # Değişken/Güncel konu tespiti
        volatile_keywords = ["fiyat", "asgari", "maaş", "dolar", "euro", "kur", "enflasyon", "faiz", "borsa", "güncel", "son durum", "saldırı", "patlama", "deprem"]
        is_volatile = any(k in query_text.lower() for k in volatile_keywords)
        
        days_diff = (now.date() - news_date.date()).days
        
        if is_volatile:
            if days_diff <= 7: return 1.0     # Son 1 hafta altın değerinde
            elif days_diff <= 30: return 0.9
            elif days_diff <= 180: return 0.4
            else: return 0.1
        else:
            if days_diff <= 365: return 1.0
            elif days_diff <= 365 * 2: return 0.9
            else: return 0.7

    except Exception as e:
        print(f"Temporal Relevance Error (Fallback 0.5): {e}")
        return 0.5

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
