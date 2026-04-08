'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { verifyClaim } from '../api-client'

/* ── Typing Effect ── */
function useTypingEffect(texts: string[], speed = 80, pause = 2000) {
    const [display, setDisplay] = useState('')
    const [idx, setIdx] = useState(0)
    const [charIdx, setCharIdx] = useState(0)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        const text = texts[idx]
        const timer = setTimeout(() => {
            if (!deleting) {
                setDisplay(text.slice(0, charIdx + 1))
                if (charIdx + 1 === text.length) {
                    setTimeout(() => setDeleting(true), pause)
                } else {
                    setCharIdx(c => c + 1)
                }
            } else {
                setDisplay(text.slice(0, charIdx))
                if (charIdx === 0) {
                    setDeleting(false)
                    setIdx(i => (i + 1) % texts.length)
                } else {
                    setCharIdx(c => c - 1)
                }
            }
        }, deleting ? 40 : speed)
        return () => clearTimeout(timer)
    }, [charIdx, deleting, idx, texts, speed, pause])

    return display
}

/* ── Particles ── */
function Particles() {
    return (
        <div className="particles">
            {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="particle" style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    width: `${3 + Math.random() * 5}px`,
                    height: `${3 + Math.random() * 5}px`,
                    animationDelay: `${Math.random() * 5}s`,
                    animationDuration: `${8 + Math.random() * 12}s`,
                }} />
            ))}
        </div>
    )
}

const PIPELINE_STEPS = [
    { label: 'Semantik Analiz', desc: 'Metin vektörleştiriliyor...' },
    { label: 'Kaynak Eşleştirme', desc: 'Benzer haberler aranıyor...' },
    { label: 'Çapraz Doğrulama', desc: 'Kaynaklar karşılaştırılıyor...' },
    { label: 'Zamansal Analiz', desc: 'Tarih tutarlılığı kontrol ediliyor...' },
    { label: 'Skor Hesaplama', desc: 'Güvenilirlik skoru hesaplanıyor...' },
    { label: 'Sonuç Raporu', desc: 'Rapor oluşturuluyor...' },
]

export default function VerifyPage() {
    const searchParams = useSearchParams()
    const [analysisText, setAnalysisText] = useState('')
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [analysisResult, setAnalysisResult] = useState<any>(null)
    const [analysisError, setAnalysisError] = useState<string | null>(null)
    const [activeStep, setActiveStep] = useState(-1)
    const autoTriggered = useRef(false)

    const typingText = useTypingEffect([
        'Türkiye\'de seçim sonuçları açıklandı mı?',
        'AB yapay zeka yasası yürürlüğe girdi',
        'Bitcoin 100.000 doları aştı mı?',
        'NASA Mars\'ta su buldu iddiası',
    ], 60, 1500)

    useEffect(() => {
        const textFromUrl = searchParams.get('text')
        const autoAnalyze = searchParams.get('auto')
        if (textFromUrl && !autoTriggered.current) {
            setAnalysisText(decodeURIComponent(textFromUrl))
            if (autoAnalyze === 'true') {
                autoTriggered.current = true
                setTimeout(() => { document.getElementById('analyzeBtn')?.click() }, 500)
            }
        }
    }, [searchParams])

    useEffect(() => {
        if (!isAnalyzing) { setActiveStep(-1); return }
        let step = 0
        setActiveStep(0)
        const interval = setInterval(() => {
            step++
            if (step < 6) setActiveStep(step)
            else clearInterval(interval)
        }, 1200)
        return () => clearInterval(interval)
    }, [isAnalyzing])

    const handleAnalyze = async () => {
        if (!analysisText.trim()) return
        setIsAnalyzing(true); setAnalysisError(null); setAnalysisResult(null)
        try {
            const data = await verifyClaim(analysisText)
            setAnalysisResult(data)
        } catch (err: any) {
            setAnalysisError(err.message || 'Bir hata oluştu. Lütfen tekrar deneyin.')
        } finally { setIsAnalyzing(false) }
    }

    const getVerdictClass = (v: string) => {
        if (!v) return 'belirsiz'
        const u = v.toUpperCase()
        if (u.includes('EVET') || u.includes('DOĞRULANDI')) return 'evet'
        if (u.includes('HAYIR') || u.includes('YALANLANDI')) return 'hayir'
        if (u.includes('TARTIŞMALI') || u.includes('KARMAŞIK')) return 'tartismali'
        return 'belirsiz'
    }

    const getVerdictIcon = (v: string) => {
        const cls = getVerdictClass(v)
        if (cls === 'evet') return (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        )
        if (cls === 'hayir') return (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        )
        if (cls === 'tartismali') return (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        )
        return (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        )
    }

    return (
        <>
            {/* Hero */}
            <section className="v-hero">
                <Particles />
                <div className="v-hero-grid"></div>
                <div className="v-hero-content">
                    <div className="v-hero-shield">
                        <div className="v-shield-ring v-shield-ring-1"></div>
                        <div className="v-shield-ring v-shield-ring-2"></div>
                        <div className="v-shield-ring v-shield-ring-3"></div>
                        <span className="v-shield-icon">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        </span>
                    </div>
                    <h1 className="v-hero-title">Doğrulama <span>Merkezi</span></h1>
                    <div className="v-hero-typing">
                        <span className="v-typing-prefix">→</span>
                        <span>{typingText}</span>
                        <span className="v-typing-cursor">|</span>
                    </div>
                    <div className="v-hero-tags">
                        <span className="v-tag">Derin Analiz</span>
                        <span className="v-tag">Kaynak Eşleştirme</span>
                        <span className="v-tag">Anlık Sonuç</span>
                    </div>
                </div>
            </section>

            {/* Analysis */}
            <section className="v-analysis-section">
                <div className="container">
                    <div className="v-input-card">
                        <div className="v-input-header">
                            <div className="v-input-dots"><span></span><span></span><span></span></div>
                            <span className="v-input-title">Analiz</span>
                            <span className="v-input-status">
                                <span className="v-status-dot"></span>
                                {isAnalyzing ? 'Analiz ediliyor...' : 'Hazır'}
                            </span>
                        </div>
                        <div className="v-input-body" style={{ position: 'relative' }}>
                            <textarea
                                className="v-textarea"
                                placeholder={`Bir haber veya iddia girin...\n\nÖrnek: "${typingText}"`}
                                value={analysisText}
                                onChange={(e) => setAnalysisText(e.target.value)}
                            />
                            {isAnalyzing && <div className="scanner-line"></div>}
                        </div>
                        <div className="v-input-footer">
                            <div className="v-input-info">
                                <span className="v-info-badge">6 Katman</span>
                                <span className="v-info-badge">YZ Analiz</span>
                                <span className="v-info-badge">Kaynak Doğrulama</span>
                            </div>
                            <button id="analyzeBtn" className={`v-analyze-btn ${isAnalyzing ? 'analyzing' : ''}`}
                                onClick={handleAnalyze} disabled={isAnalyzing || !analysisText}>
                                {isAnalyzing ? (
                                    <><span className="loader-mini"></span> Analiz Ediliyor</>
                                ) : (
                                    'Analiz Et'
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Pipeline */}
                    {isAnalyzing && (
                        <div className="v-pipeline">
                            {PIPELINE_STEPS.map((step, i) => (
                                <div key={i} className={`v-pipe-step ${i <= activeStep ? 'active' : ''} ${i === activeStep ? 'current' : ''}`}>
                                    <div className="v-pipe-icon" style={{ fontSize: '1rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: i <= activeStep ? 'var(--accent-light)' : 'var(--text-3)' }}>
                                        {String(i + 1).padStart(2, '0')}
                                    </div>
                                    <span className="v-pipe-label">{step.label}</span>
                                    <span className="v-pipe-desc">{i === activeStep ? step.desc : i < activeStep ? 'Tamamlandı' : 'Bekliyor...'}</span>
                                    {i < 5 && <div className={`v-pipe-line ${i < activeStep ? 'done' : ''}`}></div>}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error */}
                    {analysisError && <div className="analysis-error">{analysisError}</div>}

                    {/* Results */}
                    {analysisResult && (
                        <div className="v-results">
                            <div className={`v-verdict-card ${getVerdictClass(analysisResult.verdict)}`}>
                                <div className="v-verdict-emoji">{getVerdictIcon(analysisResult.verdict)}</div>
                                <div className="v-verdict-text">
                                    <span className="v-verdict-label">Analiz Sonucu</span>
                                    <span className="v-verdict-value">{analysisResult.verdict || 'Analiz Tamamlandı'}</span>
                                    <span style={{ fontSize: '0.8125rem', opacity: 0.5, marginTop: '2px', display: 'block' }}>
                                        {analysisResult.similar_news?.length || 0} kaynak tarandı
                                    </span>
                                </div>
                            </div>

                            <div className="v-dashboard">
                                <div className="v-dash-card v-dash-explanation">
                                    <h3>{analysisResult.intent === 'chat' ? 'Asistan Yanıtı' : analysisResult.intent === 'question' ? 'Cevap' : 'Analiz Özeti'}</h3>
                                    <p>{analysisResult.xai_explanation}</p>
                                </div>

                                <div className="v-dash-card">
                                    <h3>Analiz Metrikleri</h3>
                                    <div className="v-metrics">
                                        {[
                                            { label: 'YZ Doğruluk', value: analysisResult.llm_truth_score, color: 'var(--green)' },
                                            { label: 'Kaynak Çeşitliliği', value: analysisResult.source_diversity_score, color: 'var(--accent)' },
                                            { label: 'Semantik Benzerlik', value: analysisResult.llm_claim_analysis_score, color: 'var(--accent-light)' },
                                            { label: 'Zamansal Ceza', value: analysisResult.temporal_penalty_score, color: 'var(--amber)' },
                                        ].map((m, i) => (
                                            <div key={i}>
                                                <div className="v-metric-header">
                                                    <span>{m.label}</span>
                                                    <span style={{ color: m.color, fontWeight: 700 }}>%{Math.round(m.value * 100)}</span>
                                                </div>
                                                <div className="v-metric-bar">
                                                    <div style={{ width: `${m.value * 100}%`, background: m.color }}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="v-dash-card v-dash-similar">
                                    <h3>Benzer Haberler ({analysisResult.similar_news?.length || 0})</h3>
                                    <div className="v-similar-list">
                                        {analysisResult.similar_news?.map((n: any, i: number) => (
                                            <a key={i} href={n.url} target="_blank" rel="noopener noreferrer" className="v-similar-item">
                                                <div className="v-similar-top">
                                                    <span className="v-similar-badge">Kaynak</span>
                                                    <span className="v-similar-score">%{Math.round(n.semantic_similarity_score * 100)} Uyum</span>
                                                </div>
                                                <h4>{n.title}</h4>
                                                <p>{n.content?.substring(0, 100)}...</p>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Footer */}
            <footer className="footer">
                <div className="footer-grid">
                    <div className="footer-brand"><h3>FactCheck-AI</h3><p>Haber doğrulama platformu.</p></div>
                    <div className="footer-col"><h4>Platform</h4><ul><li><Link href="/verify">Doğrulama</Link></li><li><Link href="/explore">Keşfet</Link></li></ul></div>
                    <div className="footer-col"><h4>Şirket</h4><ul><li><a href="#">Hakkımızda</a></li><li><a href="#">İletişim</a></li></ul></div>
                    <div className="footer-col"><h4>Yasal</h4><ul><li><a href="#">Gizlilik Politikası</a></li><li><a href="#">KVKK</a></li></ul></div>
                </div>
                <div className="footer-bottom">
                    <span>© 2026 FactCheck-AI</span>
                    <span>Türkiye</span>
                </div>
            </footer>
        </>
    )
}
