/**
 * ANA SAYFA BİLEŞENİ (MAIN APPLICATION PAGE)
 * -----------------------------------------
 * Bu dosya, FactCheck AI uygulamasının tüm arayüzünü ve kullanıcı etkileşimlerini yönetir.
 * Temel özellikler:
 * - Three.js tabanlı 3D arka plan ve parçacık sistemleri.
 * - Framer Motion ve Vanilla CSS animasyonları (Spotlight, Parallax, Reveal).
 * - Backend API (verifyClaim) entegrasyonu ve sonuçların dashboard üzerinde gösterimi.
 * - Haber kategorizasyonu ve güven skoru metriklerinin görselleştirilmesi.
 */
'use client'

import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { verifyClaim } from './api-client'

export default function Home() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const spotlightRef = useRef<HTMLDivElement>(null)

    // DURUM YÖNETİMİ (STATE MANAGEMENT)
    const [analysisText, setAnalysisText] = useState('') // Kullanıcının kutuya yazdığı metin
    const [isAnalyzing, setIsAnalyzing] = useState(false) // Analiz devam ediyor mu? (Loading spinner için)
    const [analysisResult, setAnalysisResult] = useState<any>(null) // Backend'den gelen analiz raporu
    const [analysisError, setAnalysisError] = useState<string | null>(null) // Olası hata mesajları

    /**
     * "Analiz Et" butonuna tıklandığında çalışan ana fonksiyon.
     * Backend'deki /verify endpoint'ine gider.
     */
    const handleAnalyze = async () => {
        if (!analysisText.trim()) return

        setIsAnalyzing(true)
        setAnalysisError(null)
        setAnalysisResult(null)

        try {
            // api-client.ts içindeki fonksiyonu çağırıyoruz
            const data = await verifyClaim(analysisText)
            setAnalysisResult(data) // Sonuçları ekrana basması için state'e kaydediyoruz
        } catch (err: any) {
            setAnalysisError(err.message || 'Bir hata oluştu. Lütfen tekrar deneyin.')
        } finally {
            setIsAnalyzing(false)
        }
    }

    useEffect(() => {
        // SAYFA YÜKLENİYOR EKRANI (Page Loader)
        const loader = document.getElementById('pageLoader')
        if (loader) {
            setTimeout(() => loader.classList.add('hidden'), 1500)
        }

        // HEADER KAYDIRMA EFEKTİ (Scrolled Effect)
        const header = document.getElementById('header')
        const handleScroll = () => {
            if (header) {
                if (window.scrollY > 50) header.classList.add('scrolled')
                else header.classList.remove('scrolled')
            }
        }
        window.addEventListener('scroll', handleScroll)

        // 3D ARKA PLAN (Three.js) BAŞLATMA
        initThreeJS()

        // FARE TAKİP EDEN IŞIK (Spotlight Effect)
        // Neden?: Kullanıcıya modern ve interaktif bir teknoloji hissi vermek için.
        const spotlight = document.createElement('div')
        spotlight.className = 'spotlight'
        document.body.appendChild(spotlight)

        let spotlightX = 0, spotlightY = 0
        let currentX = 0, currentY = 0

        const handleMouseMove = (e: MouseEvent) => {
            spotlightX = e.clientX
            spotlightY = e.clientY

            // Parallax on glow orbs
            const mouseX = e.clientX / window.innerWidth
            const mouseY = e.clientY / window.innerHeight

            document.querySelectorAll('.glow-orb').forEach((orb, i) => {
                const speed = (i + 1) * 20
                const x = (mouseX - 0.5) * speed
                const y = (mouseY - 0.5) * speed
                    ; (orb as HTMLElement).style.transform = `translate(${x}px, ${y}px)`
            })

            document.querySelectorAll('.geo-shape').forEach((shape, i) => {
                const speed = (i + 1) * 10
                const x = (mouseX - 0.5) * speed
                const y = (mouseY - 0.5) * speed
                    ; (shape as HTMLElement).style.transform = `translate(${x}px, ${y}px)`
            })

            document.querySelectorAll('.morphing-blob').forEach((blob, i) => {
                const speed = (i + 1) * 30
                const x = (mouseX - 0.5) * speed
                const y = (mouseY - 0.5) * speed
                    ; (blob as HTMLElement).style.transform = `translate(${x}px, ${y}px)`
            })
        }

        document.addEventListener('mousemove', handleMouseMove)

        function animateSpotlight() {
            currentX += (spotlightX - currentX) * 0.08
            currentY += (spotlightY - currentY) * 0.08
            spotlight.style.left = currentX + 'px'
            spotlight.style.top = currentY + 'px'
            requestAnimationFrame(animateSpotlight)
        }
        animateSpotlight()

        // Featured card tilt effect
        const featuredCard = document.querySelector('.featured-card') as HTMLElement
        if (featuredCard) {
            featuredCard.addEventListener('mousemove', (e: MouseEvent) => {
                const rect = featuredCard.getBoundingClientRect()
                const x = e.clientX - rect.left
                const y = e.clientY - rect.top
                const centerX = rect.width / 2
                const centerY = rect.height / 2
                const rotateX = (y - centerY) / 25
                const rotateY = (centerX - x) / 25
                featuredCard.style.transform = `translateY(-12px) perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
            })

            featuredCard.addEventListener('mouseleave', () => {
                featuredCard.style.transform = 'translateY(0) perspective(1000px) rotateX(0) rotateY(0)'
            })
        }

        // Magnetic button effect
        document.querySelectorAll('.btn-hero-primary').forEach(btn => {
            btn.addEventListener('mousemove', (e: Event) => {
                const mouseEvent = e as MouseEvent
                const rect = (btn as HTMLElement).getBoundingClientRect()
                const x = mouseEvent.clientX - rect.left - rect.width / 2
                const y = mouseEvent.clientY - rect.top - rect.height / 2
                    ; (btn as HTMLElement).style.transform = `translateY(-3px) scale(1.02) translate(${x * 0.1}px, ${y * 0.1}px)`
            })

            btn.addEventListener('mouseleave', () => {
                ; (btn as HTMLElement).style.transform = ''
            })
        })

        // Animate score counter
        const scoreSpan = document.querySelector('.score-circle span')
        if (scoreSpan) {
            let current = 0
            const target = 85
            const increment = target / 60
            const animate = () => {
                current += increment
                if (current < target) {
                    scoreSpan.textContent = Math.floor(current).toString()
                    requestAnimationFrame(animate)
                } else {
                    scoreSpan.textContent = target.toString()
                }
            }
            setTimeout(animate, 1500)
        }

        // Aurora fade on scroll
        const handleAuroraScroll = () => {
            const scrolled = window.scrollY
            const auroraContainer = document.querySelector('.aurora-container') as HTMLElement
            if (auroraContainer) {
                const opacity = Math.max(0.3, 1 - scrolled / 1000)
                auroraContainer.style.opacity = opacity.toString()
            }
        }
        window.addEventListener('scroll', handleAuroraScroll)

        // EKran Aşağı Kaydırıldığında Animasyonları Tetikle (Reveal on Scroll)
        const handleScrollAnimations = () => {
            const backToTop = document.getElementById('backToTop')
            if (backToTop) {
                if (window.scrollY > 500) backToTop.classList.add('visible')
                else backToTop.classList.remove('visible')
            }

            document.querySelectorAll('.reveal-on-scroll').forEach(reveal => {
                const elementTop = reveal.getBoundingClientRect().top
                if (elementTop < window.innerHeight - 150) {
                    reveal.classList.add('revealed')
                }
            })
        }
        window.addEventListener('scroll', handleScrollAnimations)

        // Temizlik: Sayfadan çıkıldığında dinleyicileri kaldırıyoruz (Bellek sızıntısı önleme)
        return () => {
            window.removeEventListener('scroll', handleScroll)
            window.removeEventListener('scroll', handleScrollAnimations)
            document.removeEventListener('mousemove', handleMouseMove)
            spotlight.remove()
        }
    }, [])

    const initThreeJS = () => {
        if (typeof window === 'undefined') return

        const THREE = (window as any).THREE
        if (!THREE) return

        const canvas = canvasRef.current
        if (!canvas) return

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000)
        camera.position.z = 500

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
        renderer.setSize(window.innerWidth, window.innerHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

        const particleCount = 300
        const particles = new THREE.BufferGeometry()
        const positions = new Float32Array(particleCount * 3)
        const velocities: { x: number; y: number; z: number }[] = []

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 2000
            positions[i * 3 + 1] = (Math.random() - 0.5) * 1200
            positions[i * 3 + 2] = (Math.random() - 0.5) * 800
            velocities.push({
                x: (Math.random() - 0.5) * 0.5,
                y: (Math.random() - 0.5) * 0.5,
                z: (Math.random() - 0.5) * 0.3
            })
        }

        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3))

        const colors = [0xdc2626, 0x2563eb, 0x64748b]
        const systems = colors.map((color, i) => {
            const material = new THREE.PointsMaterial({
                color,
                size: 2 + i * 0.5,
                transparent: true,
                opacity: 0.6,
                blending: THREE.AdditiveBlending
            })
            const system = new THREE.Points(particles.clone(), material)
            system.rotation.x = i * 0.2
            scene.add(system)
            return system
        })

        const lineMaterial = new THREE.LineBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.12 })
        const linesGeometry = new THREE.BufferGeometry()
        const lines = new THREE.LineSegments(linesGeometry, lineMaterial)
        scene.add(lines)

        let mouseX = 0, mouseY = 0
        document.addEventListener('mousemove', e => {
            mouseX = (e.clientX / window.innerWidth) * 2 - 1
            mouseY = -(e.clientY / window.innerHeight) * 2 + 1
        })

        function animate() {
            requestAnimationFrame(animate)
            const pos = particles.attributes.position.array as Float32Array
            const linePos: number[] = []

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3
                pos[i3] += velocities[i].x
                pos[i3 + 1] += velocities[i].y
                pos[i3 + 2] += velocities[i].z
                if (Math.abs(pos[i3]) > 1000) velocities[i].x *= -1
                if (Math.abs(pos[i3 + 1]) > 600) velocities[i].y *= -1
                if (Math.abs(pos[i3 + 2]) > 400) velocities[i].z *= -1

                for (let j = i + 1; j < Math.min(i + 12, particleCount); j++) {
                    const j3 = j * 3
                    const d = Math.sqrt(
                        (pos[i3] - pos[j3]) ** 2 +
                        (pos[i3 + 1] - pos[j3 + 1]) ** 2 +
                        (pos[i3 + 2] - pos[j3 + 2]) ** 2
                    )
                    if (d < 150) linePos.push(pos[i3], pos[i3 + 1], pos[i3 + 2], pos[j3], pos[j3 + 1], pos[j3 + 2])
                }
            }

            particles.attributes.position.needsUpdate = true
            linesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3))
            systems.forEach((s, i) => { s.rotation.y += 0.0002 * (i + 1) })
            lines.rotation.y += 0.0002

            camera.position.x += (mouseX * 50 - camera.position.x) * 0.02
            camera.position.y += (mouseY * 30 - camera.position.y) * 0.02
            camera.lookAt(scene.position)

            renderer.render(scene, camera)
        }
        animate()

        const handleResize = () => {
            camera.aspect = window.innerWidth / window.innerHeight
            camera.updateProjectionMatrix()
            renderer.setSize(window.innerWidth, window.innerHeight)
        }
        window.addEventListener('resize', handleResize)
    }

    const openLoginModal = () => {
        document.getElementById('loginModal')?.classList.add('active')
    }

    const closeLoginModal = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).id === 'loginModal') {
            document.getElementById('loginModal')?.classList.remove('active')
        }
    }

    return (
        <>
            <Script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" strategy="beforeInteractive" />

            {/* Loader */}
            <div className="page-loader" id="pageLoader">
                <div className="loader-logo">Fact<span>Check</span>-AI</div>
                <div className="loader-bar">
                    <div className="loader-progress"></div>
                </div>
            </div>

            {/* Breaking Ticker */}
            <div className="breaking-ticker">
                <div className="ticker-label">SON HABERLER</div>
                <div className="ticker-content">
                    <span className="ticker-item">OpenAI yeni GPT-5 modelini Şubat ayında tanıtacağını duyurdu</span>
                    <span className="ticker-item">Merkez Bankası faiz kararını açıkladı: Politika faizi sabit</span>
                    <span className="ticker-item">Galatasaray Şampiyonlar Ligi&apos;nde çeyrek finalde</span>
                    <span className="ticker-item">NASA Mars&apos;tan yeni görüntüler paylaştı</span>
                    <span className="ticker-item">Türkiye&apos;ye 50 milyar dolarlık teknoloji yatırımı</span>
                    <span className="ticker-item">OpenAI yeni GPT-5 modelini Şubat ayında tanıtacağını duyurdu</span>
                    <span className="ticker-item">Merkez Bankası faiz kararını açıkladı: Politika faizi sabit</span>
                    <span className="ticker-item">Galatasaray Şampiyonlar Ligi&apos;nde çeyrek finalde</span>
                </div>
            </div>

            {/* Header */}
            <header className="header" id="header">
                <a href="#" className="logo">
                    FactCheck-AI
                </a>
                <nav className="nav-main">
                    <a href="#" className="nav-link active">Ana Sayfa</a>
                    <a href="#analyze" className="nav-link">Analiz</a>
                    <a href="#layers" className="nav-link">Nasıl Çalışır?</a>
                    <a href="#news" className="nav-link">Haberler</a>
                </nav>
                <div className="header-actions">
                    <button className="btn-ghost" onClick={openLoginModal}>Giriş Yap</button>
                    <button className="btn-primary" onClick={openLoginModal}>Kayıt Ol</button>
                </div>
            </header>

            {/* Hero */}
            <section className="hero">
                <canvas id="hero-canvas" ref={canvasRef}></canvas>

                {/* Aurora Effect */}
                <div className="aurora-container">
                    <div className="aurora"></div>
                    <div className="aurora aurora-2"></div>
                    <div className="aurora aurora-3"></div>
                </div>

                {/* Morphing Blobs */}
                <div className="morphing-blob blob-1"></div>
                <div className="morphing-blob blob-2"></div>
                <div className="morphing-blob blob-3"></div>

                {/* Lens Flare */}
                <div className="lens-flare"></div>

                <div className="hero-grid"></div>
                <div className="hero-left-gradient"></div>

                {/* Floating Geometric Elements */}
                <div className="floating-elements">
                    <div className="geo-shape geo-1"></div>
                    <div className="geo-shape geo-2"></div>
                    <div className="geo-shape geo-3"></div>
                    <div className="geo-shape geo-4"></div>
                </div>

                {/* Animated Glow Orbs */}
                <div className="glow-orb glow-orb-1"></div>
                <div className="glow-orb glow-orb-2"></div>
                <div className="glow-orb glow-orb-3"></div>

                <div className="hero-split">
                    {/* SOL TARAF: Ana Başlık ve Açıklamalar */}
                    <div className="hero-content">
                        <div className="hero-badge">
                            <div className="live-dot"></div>
                            <span>Yapay Zeka Destekli Doğrulama Platformu</span>
                        </div>

                        <h1 className="hero-title">
                            <span className="title-line">Haberlerin</span>
                            <span className="title-line">Gerçekliğini</span>
                            <span className="title-line">Keşfedin</span>
                        </h1>

                        <p className="hero-excerpt">
                            Yapay zeka destekli 6 katmanlı analiz sistemi ile haberleri ve iddiaları doğrulayın.
                            <strong>Kaynak çeşitliliği</strong>, <strong>zamansal tutarlılık</strong> ve
                            <strong>semantik benzerlik</strong> ile güvenilir sonuçlar.
                        </p>

                        <div className="hero-cta-group">
                            {/* Scroll butonu: Kullanıcıyı sayfadaki analiz bölümüne kaydırır */}
                            <button className="btn-hero-primary" onClick={() => document.querySelector('.analysis-section')?.scrollIntoView({ behavior: 'smooth' })}>
                                Analize Başla
                            </button>
                            <a href="#layers" className="btn-hero-secondary">
                                Nasıl Çalışır?
                            </a>
                        </div>
                    </div>

                    {/* Right: Featured News Card */}
                    <div className="hero-featured">
                        <div className="featured-card">
                            <div className="scan-line"></div>
                            <div className="featured-label">
                                <span className="pulse-dot"></span>
                                Son Doğrulanan
                            </div>
                            <div className="featured-image">
                                <img src="https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop" alt="AI News" />
                                <div className="featured-overlay"></div>
                            </div>
                            <div className="featured-content">
                                <div className="featured-category">Teknoloji</div>
                                <h3 className="featured-title">OpenAI&apos;ın GPT-5 Duyurusu Hakkındaki İddialar</h3>
                                <div className="featured-result">
                                    <div className="result-score">
                                        <div className="score-circle" style={{ '--score': 85 } as React.CSSProperties}>
                                            <span>0</span>
                                        </div>
                                    </div>
                                    <div className="result-details">
                                        <div className="result-status verified">Büyük Ölçüde Doğru</div>
                                        <div className="result-sources">5 farklı kaynakta doğrulandı</div>
                                    </div>
                                </div>
                            </div>
                            <div className="featured-glow"></div>
                        </div>

                        {/* Mini verification cards */}
                        <div className="mini-verifications">
                            <div className="mini-card">
                                <span className="mini-text">Merkez Bankası kararı</span>
                                <span className="mini-score">98%</span>
                            </div>
                            <div className="mini-card">
                                <span className="mini-text">Sosyal medya iddiası</span>
                                <span className="mini-score">45%</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="scroll-indicator" onClick={() => document.querySelector('.analysis-section')?.scrollIntoView({ behavior: 'smooth' })}>
                    <span>Aşağı Kaydır</span>
                </div>
            </section>

            <div className="section-divider"></div>

            {/* Analysis Section */}
            <section className="analysis-section" id="analyze">
                <div className="section-header">
                    <div className="section-label">Stratejik Analiz Merkezi</div>
                    <h2 className="section-title">Haber Doğrulama ve <span>Bilgi Asistanı</span></h2>
                    <p className="section-subtitle">Yapay zeka katmanlarımızla haberleri saniyeler içinde doğrulayın veya merak ettiğiniz gelişmeleri sorun.</p>
                </div>

                <div className="analysis-container reveal-on-scroll">
                    <div className="analysis-card">
                        <div className="analysis-input-wrapper">
                            <textarea
                                className="analysis-input"
                                placeholder="Bir haber girin veya dünyada neler olup bittiğini sorun..."
                                value={analysisText}
                                onChange={(e) => setAnalysisText(e.target.value)}
                            />
                            {isAnalyzing && (
                                <div className="scanner-line"></div>
                            )}
                        </div>

                        <div className="analysis-actions">
                            <div className="analysis-info">
                                <span>6 katmanlı yapay zeka analizi uygulanır</span>
                            </div>
                            <button
                                className={`btn-verify ${isAnalyzing ? 'analyzing' : ''}`}
                                onClick={handleAnalyze}
                                disabled={isAnalyzing || !analysisText}
                            >
                                {isAnalyzing ? (
                                    <>
                                        <span className="loader-mini"></span>
                                        Analiz Ediliyor...
                                    </>
                                ) : (
                                    <>
                                        Analiz Et
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {analysisError && (
                        <div className="analysis-error">
                            {analysisError}
                        </div>
                    )}

                    {/* ANALİZ SONUÇ DASHBOARD'U: Backend'den sonuç gelince görünür */}
                    {analysisResult && (
                        <div className="analysis-result-dashboard">
                            <div className="result-main-card">
                                <div className="result-header">
                                    {/* Sonuç Gösterge Paneli */}
                                    {(analysisResult.intent === 'question' || analysisResult.intent === 'claim' || !analysisResult.intent) ? (
                                        <>
                                            <div className="verdict-container">
                                                <span className="verdict-label">Analiz Sonucu</span>
                                                <div className={`verdict-badge ${analysisResult.verdict?.toUpperCase().includes('EVET') || analysisResult.verdict?.toUpperCase().includes('DOĞRULANDI') ? 'evet' :
                                                    analysisResult.verdict?.toUpperCase().includes('HAYIR') || analysisResult.verdict?.toUpperCase().includes('YALANLANDI') ? 'hayir' :
                                                        analysisResult.verdict?.toUpperCase().includes('TARTIŞMALI') || analysisResult.verdict?.toUpperCase().includes('KARMAŞIK') ? 'tartismali' : 'belirsiz'
                                                    }`}>
                                                    {analysisResult.verdict}
                                                </div>
                                            </div>

                                            {(analysisResult.intent === 'claim' || !analysisResult.intent) && (
                                                <div className="confidence-meter">
                                                    <svg viewBox="0 0 36 36" className="circular-chart">
                                                        <path className="circle-bg"
                                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        />
                                                        <path className="circle"
                                                            strokeDasharray={`${analysisResult.confidence_score}, 100`}
                                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        />
                                                        <text x="18" y="20.35" className="percentage">{Math.round(analysisResult.confidence_score)}%</text>
                                                    </svg>
                                                    <span className="meter-label">Güven Skoru</span>
                                                </div>
                                            )}
                                        </>
                                    ) : null}

                                    <div className="result-summary">
                                        <h3>{analysisResult.intent === 'chat' ? 'Asistan' : analysisResult.intent === 'question' ? 'Cevap' : 'Analiz Özeti'}</h3>
                                        {/* XAI: Yapay zekanın insansı açıklaması */}
                                        <p>{analysisResult.xai_explanation}</p>
                                    </div>
                                </div>

                                {/* Skor Metrikleri: Backend'den gelen teknik detaylar */}
                                <div className="metrics-grid">
                                    <div className="metric-item">
                                        <span className="metric-label">Yapay Zeka Doğruluk Payı</span>
                                        <div className="metric-value-bar">
                                            <div className="value-fill success" style={{ width: `${analysisResult.llm_truth_score * 100}%` }}></div>
                                        </div>
                                        <span className="metric-subtext">Derin Muhakeme Analizi</span>
                                    </div>
                                    <div className="metric-item">
                                        <span className="metric-label">Kaynak Çeşitliliği</span>
                                        <div className="metric-value-bar">
                                            <div className="value-fill" style={{ width: `${analysisResult.source_diversity_score * 100}%` }}></div>
                                        </div>
                                        <span className="metric-subtext">3+ Kaynak Doğrulaması</span>
                                    </div>
                                    <div className="metric-item">
                                        <span className="metric-label">Semantik Benzerlik</span>
                                        <div className="metric-value-bar">
                                            <div className="value-fill" style={{ width: `${analysisResult.llm_claim_analysis_score * 100}%` }}></div>
                                        </div>
                                        <span className="metric-subtext">Veritabanı Uyumu</span>
                                    </div>
                                    <div className="metric-item">
                                        <span className="metric-label">Zamansal Ceza</span>
                                        <div className="metric-value-bar">
                                            <div className="value-fill warning" style={{ width: `${analysisResult.temporal_penalty_score * 100}%` }}></div>
                                        </div>
                                        <span className="metric-subtext">Tarih Tutarsızlığı</span>
                                    </div>
                                </div>
                            </div>

                            <div className="similar-news-list">
                                <h3>Benzer Haberler ({analysisResult.similar_news?.length || 0})</h3>
                                <div className="news-scroll-area">
                                    {analysisResult.similar_news?.map((news: any, idx: number) => (
                                        <a key={idx} href={news.url} target="_blank" rel="noopener noreferrer" className="similar-news-item">
                                            <div className="source-info">
                                                <span className="similarity-tag">%{Math.round(news.semantic_similarity_score * 100)} Uyum</span>
                                            </div>
                                            <h4>{news.title}</h4>
                                            <p>{news.content.substring(0, 100)}...</p>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section >

            {/* 6 Layers Section */}
            < section className="layers-section" id="layers" >
                <div className="section-header">
                    <div className="section-label">6 Katmanlı Analiz</div>
                    <h2 className="section-title">Nasıl <span>Doğrulama</span> Yapıyoruz?</h2>
                </div>
                <div className="layers-grid">
                    <div className="layer-card">
                        <div className="layer-number">1</div>
                        <h3 className="layer-title">Semantik Vektörleştirme</h3>
                        <p className="layer-desc">Metninizi Sentence Transformer ile 768 boyutlu vektöre dönüştürüyoruz.</p>
                    </div>
                    <div className="layer-card">
                        <div className="layer-number">2</div>
                        <h3 className="layer-title">Yakın Kaynak Eşleştirme</h3>
                        <p className="layer-desc">PostgreSQL pgvector ile en benzer haberleri buluyoruz.</p>
                    </div>
                    <div className="layer-card">
                        <div className="layer-number">3</div>
                        <h3 className="layer-title">Kaynak Çeşitliliği</h3>
                        <p className="layer-desc">Farklı kaynaklardan doğrulama yaparak güvenilirliği artırıyoruz.</p>
                    </div>
                    <div className="layer-card">
                        <div className="layer-number">4</div>
                        <h3 className="layer-title">Zamansal Tutarlılık</h3>
                        <p className="layer-desc">Haberlerin zaman içindeki tutarlılığını analiz ediyoruz.</p>
                    </div>
                    <div className="layer-card">
                        <div className="layer-number">5</div>
                        <h3 className="layer-title">Güvenilirlik Skoru</h3>
                        <p className="layer-desc">Kaynak güvenilirliğine göre ağırlıklı skor hesaplıyoruz.</p>
                    </div>
                    <div className="layer-card">
                        <div className="layer-number">6</div>
                        <h3 className="layer-title">XAI Açıklamaları</h3>
                        <p className="layer-desc">Şeffaf ve anlaşılır açıklamalarla sonuçları sunuyoruz.</p>
                    </div>
                </div>
            </section >

            {/* News Section */}
            < section className="news-section" id="news" >
                <div className="section-header">
                    <div className="section-label">Güncel Haberler</div>
                    <h2 className="section-title">Son <span>Doğrulamalar</span></h2>
                </div>
                <div className="news-grid">
                    <div className="news-card">
                        <div className="news-image">
                            <img src="https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400&h=250&fit=crop" alt="Ekonomi haberi" />
                        </div>
                        <div className="news-content">
                            <div className="news-category">Ekonomi</div>
                            <h3 className="news-title">Türkiye ekonomisinde son gelişmeler</h3>
                            <p className="news-excerpt">Merkez Bankası&apos;nın faiz kararı piyasaları nasıl etkiledi?</p>
                            <div className="news-meta">
                                <span className="news-date">2 saat önce</span>
                                <span className="news-score verified">Doğrulandı</span>
                            </div>
                        </div>
                    </div>
                    <div className="news-card">
                        <div className="news-image">
                            <img src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=250&fit=crop" alt="Teknoloji haberi" />
                        </div>
                        <div className="news-content">
                            <div className="news-category">Teknoloji</div>
                            <h3 className="news-title">Yapay zeka alanında yeni gelişmeler</h3>
                            <p className="news-excerpt">OpenAI&apos;ın yeni modeli hakkında bilmeniz gerekenler.</p>
                            <div className="news-meta">
                                <span className="news-date">5 saat önce</span>
                                <span className="news-score verified">Doğrulandı</span>
                            </div>
                        </div>
                    </div>
                    <div className="news-card">
                        <div className="news-image">
                            <img src="https://images.unsplash.com/photo-1546519638-68e109498ffc?w=400&h=250&fit=crop" alt="Spor haberi" />
                        </div>
                        <div className="news-content">
                            <div className="news-category">Spor</div>
                            <h3 className="news-title">Galatasaray&apos;ın tarihi başarısı</h3>
                            <p className="news-excerpt">Şampiyonlar Ligi&apos;nde çeyrek finale yükselme.</p>
                            <div className="news-meta">
                                <span className="news-date">1 gün önce</span>
                                <span className="news-score verified">Doğrulandı</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section >

            {/* Newsletter */}
            < section className="newsletter-section" >
                <div className="newsletter-container reveal-on-scroll">
                    <h2 className="newsletter-title">Güncel Kalın</h2>
                    <p className="newsletter-desc">Her gün en önemli haberleri ve doğrulama raporlarını e-postanıza gönderelim.</p>
                    <form className="newsletter-form" onSubmit={(e) => e.preventDefault()}>
                        <input type="email" className="newsletter-input" placeholder="E-posta adresiniz" />
                        <button type="submit" className="newsletter-btn">Abone Ol</button>
                    </form>
                </div>
            </section >

            {/* Footer */}
            < footer className="footer-enhanced" >
                <div className="footer-main">
                    <div className="footer-brand-section">
                        <h3>FactCheck-AI</h3>
                        <p>Yapay zeka destekli haber doğrulama platformu. Güvenilir, şeffaf ve hızlı.</p>
                        <div className="footer-social">
                            <a href="#" className="social-link">𝕏</a>
                            <a href="#" className="social-link">in</a>
                            <a href="#" className="social-link">f</a>
                            <a href="#" className="social-link">▶</a>
                        </div>
                    </div>
                    <div className="footer-links">
                        <div className="footer-column">
                            <h4>Platform</h4>
                            <ul>
                                <li><a href="#">Nasıl Çalışır?</a></li>
                                <li><a href="#">Fiyatlandırma</a></li>
                                <li><a href="#">API</a></li>
                                <li><a href="#">Entegrasyonlar</a></li>
                            </ul>
                        </div>
                        <div className="footer-column">
                            <h4>Şirket</h4>
                            <ul>
                                <li><a href="#">Hakkımızda</a></li>
                                <li><a href="#">Kariyer</a></li>
                                <li><a href="#">Blog</a></li>
                                <li><a href="#">İletişim</a></li>
                            </ul>
                        </div>
                        <div className="footer-column">
                            <h4>Yasal</h4>
                            <ul>
                                <li><a href="#">Gizlilik Politikası</a></li>
                                <li><a href="#">Kullanım Şartları</a></li>
                                <li><a href="#">KVKK</a></li>
                                <li><a href="#">Çerez Politikası</a></li>
                            </ul>
                        </div>
                    </div>
                </div>
                <div className="footer-bottom-bar">
                    <span>© 2026 FactCheck-AI. Tüm hakları saklıdır.</span>
                    <span>Türkiye&apos;de geliştirildi</span>
                </div>
            </footer >

            {/* Login Modal */}
            < div className="login-modal" id="loginModal" onClick={closeLoginModal} >
                <div className="login-card">
                    <button className="login-close" onClick={() => document.getElementById('loginModal')?.classList.remove('active')}>Kapat</button>
                    <div className="login-header">
                        <h2>Hoş Geldiniz</h2>
                        <p>Hesabınıza giriş yaparak devam edin</p>
                    </div>
                    <form className="login-form" onSubmit={(e) => e.preventDefault()}>
                        <input type="email" className="form-input" placeholder="E-posta adresiniz" />
                        <input type="password" className="form-input" placeholder="Şifreniz" />
                        <button type="submit" className="login-btn">Giriş Yap</button>
                    </form>
                    <div className="login-divider">veya</div>
                    <div className="social-login">
                        <button className="social-btn">G</button>
                        <button className="social-btn">f</button>
                        <button className="social-btn">🍎</button>
                    </div>
                    <div className="login-footer">
                        Hesabınız yok mu? <a href="#">Kayıt Ol</a>
                    </div>
                </div>
            </div >

            {/* Back to Top */}
            <button className="back-to-top" id="backToTop" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                ↑
            </button>
        </>
    )
}
