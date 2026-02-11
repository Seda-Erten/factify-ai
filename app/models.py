from pydantic import BaseModel, HttpUrl
from typing import List, Optional, Dict, Any
from datetime import datetime

class Source(BaseModel):
    id: Optional[int] = None
    name: str
    url: Optional[HttpUrl] = None
    rss_url: Optional[HttpUrl] = None
    categories: Optional[List[str]] = None
    scraper_type: Optional[str] = None

class News(BaseModel):
    id: Optional[int] = None
    source_id: int
    title: str
    content: str
    published_at: datetime
    url: HttpUrl
    category: str
    image_url: Optional[HttpUrl] = None
    content_hash: str
    content_embedding: Optional[List[float]] = None

class VerificationMetrics(BaseModel):
    precision: float
    recall: float
    f1_score: float
    accuracy: float
    processing_time_ms: int

class VerificationRequest(BaseModel):
    text: str

class VerificationResponse(BaseModel):
    message: str
    query_embedding: List[float]
    similar_news: List[Dict[str, Any]] 
    source_diversity_score: float
    temporal_penalty_score: float
    llm_claim_analysis_score: float
    confidence_score: float
    xai_explanation: str
    intent: str = "claim"  # "question" veya "claim"
    metrics: Optional[VerificationMetrics] = None