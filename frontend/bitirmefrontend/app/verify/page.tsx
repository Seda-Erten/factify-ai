'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { verifyClaim } from '../api-client'

/* ─── Typing Effect ─── */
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

/* ─── Floating Particles ─── */
function Particles() {
    return (
        <div className="particles">
            {Array.from({ length: 20 }).map((_, i) => (
                <div key={i} className="particle" style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    width: `${4 + Math.random() * 8}px`,
                    height: `${4 + Math.random() * 8}px`,
                    animationDelay: `${Math.random() * 5}s`,
                    animationDuration: `${8 + Math.random() * 12}s`,
                }} />
            ))}
        </div>
    )
}

/* ─── Analysis Pipeline Steps ─── */
const PIPELINE_STEPS = [
    { icon: '🧠', label: 'Semantik Analiz', desc: 'Metin vektörleştiriliyor...' },
    { icon: '🔗', label: 'Kaynak Eşleştirme', desc: 'Benzer haberler aranıyor...' },
    { icon: '🌐', label: 'Çapraz Doğrulama', desc: 'Kaynaklar karşılaştırılıyor...' },
    { icon: '⏰', label: 'Zamansal Analiz', desc: 'Tarih tutarlılığı kontrol ediliyor...' },
    { icon: '📊', label: 'Skor Hesaplama', desc: 'Güvenilirlik skoru hesaplanıyor...' },
    { icon: '💡', label: 'XAI Açıklama', desc: 'Sonuç raporu oluşturuluyor...' },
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
        'Deprem erken uyarı sistemi aktif',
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
        const h = document.getElementById('header')
        const handleScroll = () => { if (h) { window.scrollY > 50 ? h.classList.add('scrolled') : h.classList.remove('scrolled') } }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // Pipeline animation during analysis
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

    const getVerdictEmoji = (v: string) => {
        const cls = getVerdictClass(v)
        return cls === 'evet' ? '✅' : cls === 'hayir' ? '❌' : cls === 'tartismali' ? '⚠️' : '🔍'
    }

    return (
        <>
            {/* Header */}
            <header className="header" id="header">
                <Link href="/" className="logo">
                    <div className="logo-icon">🛡️</div>
                    FactCheck<span>-AI</span>
                </Link>
                <nav className="nav-main">
                    <Link href="/" className="nav-link">Ana Sayfa</Link>
                    <Link href="/verify" className="nav-link active">Doğrulama</Link>
                    <Link href="/explore" className="nav-link">Keşfet</Link>
                </nav>
                <div className="header-actions">
                    <button className="btn-ghost">Giriş Yap</button>
                    <button className="btn-primary">Ücretsiz Başla</button>
                </div>
            </header>

            {/* ═══ ANIMATED HERO ═══ */}
            <section className="v-hero">
                <Particles />
                <div className="v-hero-grid"></div>
                <div className="v-hero-content">
                    <div className="v-hero-shield">
                        <div className="v-shield-ring v-shield-ring-1"></div>
                        <div className="v-shield-ring v-shield-ring-2"></div>
                        <div className="v-shield-ring v-shield-ring-3"></div>
                        <span className="v-shield-icon">🛡️</span>
                    </div>
                    <h1 className="v-hero-title">Doğrulama <span>Merkezi</span></h1>
                    <div className="v-hero-typing">
                        <span className="v-typing-prefix">→</span>
                        <span className="v-typing-text">{typingText}</span>
                        <span className="v-typing-cursor">|</span>
                    </div>
                    <div className="v-hero-tags">
                        <span className="v-tag">🧠 Derin Analiz</span>
                        <span className="v-tag">🔗 Kaynak Eşleştirme</span>
                        <span className="v-tag">⚡ Anlık Sonuç</span>
                    </div>
                </div>
            </section>

            {/* ═══ ANALYSIS AREA ═══ */}
            <section className="v-analysis-section">
                <div className="container">
                    {/* Input */}
                    <div className="v-input-card">
                        <div className="v-input-header">
                            <div className="v-input-dots">
                                <span></span><span></span><span></span>
                            </div>
                            <span className="v-input-title">Analiz Terminali</span>
                            <span className="v-input-status">
                                <span className="v-status-dot"></span>
                                {isAnalyzing ? 'Analiz ediliyor...' : 'Hazır'}
                            </span>
                        </div>
                        <div className="v-input-body">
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
                                    <>🛡️ Analiz Et</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Pipeline */}
                    {isAnalyzing && (
                        <div className="v-pipeline">
                            {PIPELINE_STEPS.map((step, i) => (
                                <div key={i} className={`v-pipe-step ${i <= activeStep ? 'active' : ''} ${i === activeStep ? 'current' : ''}`}>
                                    <div className="v-pipe-icon">{step.icon}</div>
                                    <div className="v-pipe-info">
                                        <span className="v-pipe-label">{step.label}</span>
                                        <span className="v-pipe-desc">{i === activeStep ? step.desc : i < activeStep ? '✓ Tamamlandı' : 'Bekliyor...'}</span>
                                    </div>
                                    {i < 5 && <div className={`v-pipe-line ${i < activeStep ? 'done' : ''}`}></div>}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error */}
                    {analysisError && <div className="analysis-error">❌ {analysisError}</div>}

                    {/* Results */}
                    {analysisResult && (
                        <div className="v-results">
                            {/* Verdict Hero */}
                            <div className={`v-verdict-card ${getVerdictClass(analysisResult.verdict)}`}>
                                <div className="v-verdict-emoji">{getVerdictEmoji(analysisResult.verdict)}</div>
                                <div className="v-verdict-text">
                                    <span className="v-verdict-label">Analiz Sonucu</span>
                                    <span className="v-verdict-value">{analysisResult.verdict || 'Analiz Tamamlandı'}</span>
                                </div>
                                {(analysisResult.intent === 'claim' || !analysisResult.intent) && (
                                    <div className="v-confidence">
                                        <svg viewBox="0 0 36 36" className="v-conf-ring">
                                            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="2.5" />
                                            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#fff" strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeDasharray={`${analysisResult.confidence_score} 100`}
                                                style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', transition: 'stroke-dasharray 1.5s ease' }}
                                            />
                                            <text x="18" y="20" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="800">{Math.round(analysisResult.confidence_score)}%</text>
                                        </svg>
                                        <span className="v-conf-label">Güven</span>
                                    </div>
                                )}
                            </div>

                            {/* Dashboard Grid */}
                            <div className="v-dashboard">
                                {/* Explanation */}
                                <div className="v-dash-card v-dash-explanation">
                                    <h3>📋 {analysisResult.intent === 'chat' ? 'Asistan Yanıtı' : analysisResult.intent === 'question' ? 'Cevap' : 'Analiz Özeti'}</h3>
                                    <p>{analysisResult.xai_explanation}</p>
                                </div>

                                {/* Metrics */}
                                <div className="v-dash-card v-dash-metrics">
                                    <h3>📊 Analiz Metrikleri</h3>
                                    <div className="v-metrics">
                                        {[
                                            { label: 'YZ Doğruluk', value: analysisResult.llm_truth_score, color: '#10B981' },
                                            { label: 'Kaynak Çeşitliliği', value: analysisResult.source_diversity_score, color: '#4F46E5' },
                                            { label: 'Semantik Benzerlik', value: analysisResult.llm_claim_analysis_score, color: '#8B5CF6' },
                                            { label: 'Zamansal Ceza', value: analysisResult.temporal_penalty_score, color: '#F59E0B' },
                                        ].map((m, i) => (
                                            <div key={i} className="v-metric">
                                                <div className="v-metric-header">
                                                    <span>{m.label}</span>
                                                    <span style={{ color: m.color, fontWeight: 800 }}>%{Math.round(m.value * 100)}</span>
                                                </div>
                                                <div className="v-metric-bar">
                                                    <div style={{ width: `${m.value * 100}%`, background: m.color }}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Similar News */}
                                <div className="v-dash-card v-dash-similar">
                                    <h3>📰 Benzer Haberler ({analysisResult.similar_news?.length || 0})</h3>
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
                    <div className="footer-brand"><h3>🛡️ FactCheck-AI</h3><p>Yapay zeka destekli haber doğrulama platformu.</p></div>
                    <div className="footer-col"><h4>Platform</h4><ul><li><Link href="/verify">Doğrulama</Link></li><li><Link href="/explore">Keşfet</Link></li></ul></div>
                    <div className="footer-col"><h4>Şirket</h4><ul><li><a href="#">Hakkımızda</a></li><li><a href="#">İletişim</a></li></ul></div>
                    <div className="footer-col"><h4>Yasal</h4><ul><li><a href="#">Gizlilik Politikası</a></li><li><a href="#">KVKK</a></li></ul></div>
                </div>
                <div className="footer-bottom">
                    <span>© 2026 FactCheck-AI. Tüm hakları saklıdır.</span>
                    <span>Türkiye&apos;de geliştirildi 🇹🇷</span>
                </div>
            </footer>
        </>
    )
}
