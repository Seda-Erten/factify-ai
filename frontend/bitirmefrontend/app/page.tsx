'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'

/* ─── Animated Counter ─── */
function useCounter(target: number, duration = 2000, start = false) {
    const [count, setCount] = useState(0)
    useEffect(() => {
        if (!start) return
        let startTime: number
        const step = (ts: number) => {
            if (!startTime) startTime = ts
            const p = Math.min((ts - startTime) / duration, 1)
            setCount(Math.floor(p * target))
            if (p < 1) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
    }, [target, duration, start])
    return count
}

/* ─── Live Terminal Feed ─── */
function LiveTerminal() {
    const defaultLines = [
        { time: '10:42:05', type: 'SCAN', text: 'Taranıyor: HaberTürk - "Kripto varlık yasası Meclis\'ten geçti"' },
        { time: '10:42:08', type: 'MATCH', text: 'Kaynak Eşleştirme: 8 farklı yerel kaynakla karşılaştırıldı' },
        { time: '10:42:15', type: 'VERDICT_T', text: '✅ DOĞRULANDI - Güvenilirlik: %98 - Oylama tamamlandı.', pulse: true },
        { time: '10:45:10', type: 'SCAN', text: 'Taranıyor: Twitter (X) - "İstanbul Barajları %20\'nin altına düştü"' },
    ]
    const [lines, setLines] = useState(defaultLines)

    useEffect(() => {
        const events = [
            { t: 3000, line: { time: '10:45:13', type: 'MATCH', text: 'Kaynak Eşleştirme: Resmi İSKİ verileri sorgulanıyor...' } },
            { t: 6000, line: { time: '10:45:19', type: 'VERDICT_F', text: '❌ YALANLANDI - Güvenilirlik: %14 - İSKİ verileri %45 gösteriyor.', pulse: true } },
            { t: 10000, line: { time: '10:48:02', type: 'SCAN', text: 'Taranıyor: Telegram Grubu - "Borsa İstanbul işlemleri durduruldu"' } },
            { t: 13000, line: { time: '10:48:05', type: 'MATCH', text: 'Sistem Uyarısı: Resmi kaynaklarda eşleşme bulunumadı.' } },
            { t: 17000, line: { time: '10:48:12', type: 'VERDICT_F', text: '❌ YALANLANDI - Manipülatif içerik tespit edildi.', pulse: true } }
        ]
        
        const timers = events.map(ev => setTimeout(() => {
            setLines(prev => {
                const updated = [...prev, ev.line]
                if (updated.length > 6) updated.shift()
                return updated
            })
        }, ev.t))

        return () => timers.forEach(clearTimeout)
    }, [])

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {lines.map((l, i) => (
                <div key={i} className={`term-line ${l.pulse ? 'term-pulse' : ''}`}>
                    <span style={{ color: '#64748B', marginRight: '0.5rem' }}>[{l.time}]</span>
                    <span style={{ 
                        color: l.type === 'SCAN' ? '#38BDF8' : 
                               l.type === 'MATCH' ? '#FCD34D' : 
                               l.type === 'VERDICT_T' ? '#4ADE80' : '#F87171',
                        fontWeight: 'bold', marginRight: '0.5rem'
                    }}>[{l.type}]</span>
                    <span style={{ color: '#E2E8F0' }}>{l.text}</span>
                </div>
            ))}
            <div className="term-line"><span className="v-typing-cursor">_</span></div>
        </div>
    )
}

export default function Home() {
    const [heroVisible, setHeroVisible] = useState(false)

    const stat1 = useCounter(10847, 2500, heroVisible)
    const stat2 = useCounter(98, 2000, heroVisible)
    const stat3 = useCounter(6, 1000, heroVisible)

    useEffect(() => {
        const loader = document.getElementById('pageLoader')
        if (loader) setTimeout(() => { loader.classList.add('hidden'); setHeroVisible(true) }, 1000)

        const handleScroll = () => {
            const h = document.getElementById('header')
            if (h) { window.scrollY > 50 ? h.classList.add('scrolled') : h.classList.remove('scrolled') }
            const b = document.getElementById('backToTop')
            if (b) { window.scrollY > 400 ? b.classList.add('visible') : b.classList.remove('visible') }
            document.querySelectorAll('.reveal').forEach(el => {
                if (el.getBoundingClientRect().top < window.innerHeight - 60) el.classList.add('visible')
            })
        }
        window.addEventListener('scroll', handleScroll)
        setTimeout(handleScroll, 1200)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const openLogin = () => document.getElementById('loginModal')?.classList.add('active')
    const closeLogin = (e: React.MouseEvent) => { if ((e.target as HTMLElement).id === 'loginModal') document.getElementById('loginModal')?.classList.remove('active') }

    const news = [
        { id: 1, cat: 'Teknoloji', title: 'OpenAI GPT-5 Modelini Tanıtmaya Hazırlanıyor', excerpt: 'Yapay zeka sektöründe çığır açacak yeni model hakkında detaylar ortaya çıkmaya başladı. Uzmanlar modelin multimodal yeteneklerinin öne çıkacağını belirtiyor.', img: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop', date: '2 saat önce', score: 85, verdict: 'verified', vt: 'Doğrulandı' },
        { id: 2, cat: 'Ekonomi', title: 'Merkez Bankası Faiz Kararını Açıkladı', excerpt: 'Piyasalarda beklenen faiz kararı sonrası döviz kurlarında hareketlilik yaşandı. Analistler karara olumlu yaklaşıyor.', img: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&h=400&fit=crop', date: '5 saat önce', score: 98, verdict: 'verified', vt: 'Doğrulandı' },
        { id: 3, cat: 'Dünya', title: 'AB Yapay Zeka Düzenlemesi Yürürlüğe Girdi', excerpt: 'Avrupa Birliğinin kapsamlı AI Act yasası tüm teknoloji şirketlerini etkileyecek. Küresel standartlar değişiyor.', img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&h=400&fit=crop', date: '30 dk önce', score: 94, verdict: 'verified', vt: 'Doğrulandı' },
        { id: 4, cat: 'Bilim', title: 'NASA Mars\'tan Yeni Görüntüler Paylaştı', excerpt: 'Kızıl gezegenin yüzeyinden gelen yeni fotoğraflar bilim dünyasını heyecanlandırdı.', img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=400&fit=crop', date: '3 saat önce', score: 45, verdict: 'warning', vt: 'Tartışmalı' },
        { id: 5, cat: 'Sağlık', title: 'Yeni Aşı Çalışmaları İlk Sonuçlarını Verdi', excerpt: 'Yeni nesil aşı adayının klinik denemelerinde umut verici sonuçlar elde edildi.', img: 'https://images.unsplash.com/photo-1584036561566-baf8f5f1b144?w=600&h=400&fit=crop', date: '8 saat önce', score: 72, verdict: 'verified', vt: 'Doğrulandı' },
        { id: 6, cat: 'Politika', title: 'Sosyal Medyada Yayılan İddia Asılsız Çıktı', excerpt: 'Viral olan paylaşımın kaynağı araştırıldı ve iddianın gerçeği yansıtmadığı tespit edildi.', img: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=600&h=400&fit=crop', date: '12 saat önce', score: 15, verdict: 'false', vt: 'Yalanlandı' },
    ]

    const layers = [
        { n: 1, icon: '🧠', t: 'Semantik Vektörleştirme', d: 'Sentence Transformer ile 768 boyutlu vektöre dönüştürme.' },
        { n: 2, icon: '🔗', t: 'Yakın Kaynak Eşleştirme', d: 'pgvector ile en benzer haberleri bulma.' },
        { n: 3, icon: '🌐', t: 'Kaynak Çeşitliliği', d: 'Farklı kaynaklardan çapraz doğrulama.' },
        { n: 4, icon: '⏰', t: 'Zamansal Tutarlılık', d: 'Zaman içindeki tutarlılık analizi.' },
        { n: 5, icon: '📊', t: 'Güvenilirlik Skoru', d: 'Ağırlıklı güvenilirlik hesaplama.' },
        { n: 6, icon: '💡', t: 'XAI Açıklamaları', d: 'Şeffaf ve anlaşılır sonuç sunumu.' },
    ]

    const scoreColor = (s: number) => s >= 70 ? '#10B981' : s >= 40 ? '#F59E0B' : '#F43F5E'
    const verdictIcon = (v: string) => v === 'verified' ? '✅' : v === 'false' ? '❌' : '⚠️'

    return (
        <>
            {/* ── Loader ── */}
            <div className="page-loader" id="pageLoader">
                <div style={{ fontSize: '2.5rem', animation: 'float 2s ease-in-out infinite' }}>🛡️</div>
                <div className="loader-logo">Fact<span>Check</span>-AI</div>
                <div className="loader-bar"><div className="loader-progress"></div></div>
            </div>



            {/* ── Header ── */}
            <header className="header" id="header">
                <Link href="/" className="logo">
                    <div className="logo-icon">🛡️</div>
                    FactCheck<span>-AI</span>
                </Link>
                <nav className="nav-main">
                    <Link href="/" className="nav-link active">Ana Sayfa</Link>
                    <Link href="/verify" className="nav-link">Doğrulama</Link>
                    <Link href="/explore" className="nav-link">Keşfet</Link>
                </nav>
                <div className="header-actions">
                    <button className="btn-ghost" onClick={openLogin}>Giriş Yap</button>
                    <button className="btn-primary" onClick={openLogin}>Ücretsiz Başla</button>
                </div>
            </header>

            {/* ═══ HERO ═══ */}
            <section className="h-hero">
                {/* Background effects */}
                <div className="h-hero-grid"></div>
                <div className="h-hero-glow h-hero-glow-1"></div>
                <div className="h-hero-glow h-hero-glow-2"></div>
                {Array.from({ length: 15 }).map((_, i) => (
                    <div key={i} className="h-particle" style={{
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                        width: `${3 + Math.random() * 6}px`,
                        height: `${3 + Math.random() * 6}px`,
                        animationDelay: `${Math.random() * 6}s`,
                        animationDuration: `${10 + Math.random() * 15}s`,
                    }} />
                ))}

                <div className="h-hero-inner">
                    {/* Shield */}
                    <div className="h-shield">
                        <div className="h-shield-ring h-shield-ring-1"></div>
                        <div className="h-shield-ring h-shield-ring-2"></div>
                        <span className="h-shield-icon">🛡️</span>
                    </div>

                    <h1 className="h-hero-title">
                        Haberlerin Gerçekliğini<br /><span>Sorgulayın</span>
                    </h1>

                    <p className="h-hero-sub">
                        6 katmanlı yapay zeka analizi ile haberleri ve iddiaları doğruluyoruz.
                    </p>

                    {/* Search */}
                    <div className="h-search">
                        <span className="h-search-icon">🔍</span>
                        <input type="text" className="h-search-input" placeholder="Bir haber veya iddia girin..."
                            onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLInputElement).value) window.location.href = `/verify?text=${encodeURIComponent((e.target as HTMLInputElement).value)}` }}
                        />
                        <Link href="/verify" className="h-search-btn">Doğrula</Link>
                    </div>

                    {/* Stats */}
                    <div className="h-stats">
                        <div className="h-stat">
                            <span className="h-stat-num">{stat1.toLocaleString('tr-TR')}+</span>
                            <span className="h-stat-lbl">Doğrulama</span>
                        </div>
                        <div className="h-stat-divider"></div>
                        <div className="h-stat">
                            <span className="h-stat-num h-stat-green">%{stat2}</span>
                            <span className="h-stat-lbl">Başarı</span>
                        </div>
                        <div className="h-stat-divider"></div>
                        <div className="h-stat">
                            <span className="h-stat-num h-stat-amber">{stat3}</span>
                            <span className="h-stat-lbl">Katman</span>
                        </div>
                        <div className="h-stat-divider"></div>
                        <div className="h-stat">
                            <span className="h-stat-num h-stat-purple">24/7</span>
                            <span className="h-stat-lbl">Aktif</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ TURKISH SOURCES MARQUEE ═══ */}
            <div className="sources-marquee">
                <div className="marquee-label">Güvenilir Kaynaklardan Eşzamanlı Doğrulama:</div>
                <div className="marquee-track">
                    <div className="marquee-content">
                        {['Anadolu Ajansı', 'TRT Haber', 'NTV', 'Habertürk', 'Sözcü', 'Sabah', 'Doğruluk Payı', 'Teyit'].map(s => <span key={`m1-${s}`} className="marquee-item">{s}</span>)}
                        {/* Duplicate for infinite loop */}
                        {['Anadolu Ajansı', 'TRT Haber', 'NTV', 'Habertürk', 'Sözcü', 'Sabah', 'Doğruluk Payı', 'Teyit'].map(s => <span key={`m2-${s}`} className="marquee-item">{s}</span>)}
                    </div>
                </div>
            </div>

            {/* ═══ LIVE TERMINAL ═══ */}
            <section className="section section-dark">
                <div className="container">
                    <div className="terminal-wrapper reveal">
                        <div className="terminal-header">
                            <div className="terminal-dots"><span></span><span></span><span></span></div>
                            <span className="terminal-title">factcheck-ai@core: ~</span>
                            <span className="terminal-status"><span className="status-blink"></span> Canlı İzleme</span>
                        </div>
                        <div className="terminal-body" id="termBody">
                            <LiveTerminal />
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ NEWS FEED ═══ */}
            <section className="section" id="news">
                <div className="container">
                    <div className="section-header reveal">
                        <div className="section-label">📰 Son Doğrulamalar</div>
                        <h2 className="section-title">Güncel <span>Haberler</span></h2>
                        <p className="section-subtitle">Yapay zeka tarafından analiz edilen en son haberler ve doğrulama sonuçları.</p>
                    </div>

                    {/* Featured */}
                    <div className="featured-card reveal">
                        <div className="featured-image">
                            <img src={news[2].img} alt={news[2].title} />
                            <div className="featured-overlay">
                                <span className="featured-badge">ÖNE ÇIKAN</span>
                            </div>
                        </div>
                        <div className="featured-body">
                            <div className="featured-top">
                                <div className={`verdict-pill ${news[2].verdict}`}>{verdictIcon(news[2].verdict)} {news[2].vt}</div>
                                <span className="featured-time">{news[2].date}</span>
                            </div>
                            <h2 className="featured-title">{news[2].title}</h2>
                            <p className="featured-excerpt">{news[2].excerpt}</p>
                            <div className="featured-bottom">
                                <div className="score-bar-group">
                                    <div className="score-bar-label">Güvenilirlik: <strong>%{news[2].score}</strong></div>
                                    <div className="score-bar"><div className="score-bar-fill" style={{ width: `${news[2].score}%`, background: scoreColor(news[2].score) }}></div></div>
                                </div>
                                <Link href="/verify" className="featured-btn">Detaylı Analiz →</Link>
                            </div>
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="news-grid">
                        {news.filter((_, i) => i !== 2).map((n, idx) => (
                            <article key={n.id} className="news-card reveal" style={{ transitionDelay: `${idx * 0.08}s` }}>
                                <div className="news-card-img">
                                    <img src={n.img} alt={n.title} />
                                    <div className="news-card-verdict">
                                        <span className={`verdict-pill sm ${n.verdict}`}>{verdictIcon(n.verdict)} {n.vt}</span>
                                    </div>
                                </div>
                                <div className="news-card-body">
                                    <span className="news-card-cat">{n.cat}</span>
                                    <h3 className="news-card-title">{n.title}</h3>
                                    <p className="news-card-excerpt">{n.excerpt}</p>
                                    <div className="news-card-foot">
                                        <span className="news-card-date">{n.date}</span>
                                        <div className="news-card-score" style={{ color: scoreColor(n.score) }}>
                                            <div className="mini-bar"><div style={{ width: `${n.score}%`, background: scoreColor(n.score) }}></div></div>
                                            %{n.score}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* ═══ HOW IT WORKS ═══ */}
            <section className="section section-alt" id="layers">
                <div className="container">
                    <div className="section-header reveal">
                        <div className="section-label">⚙️ 6 Katmanlı Analiz</div>
                        <h2 className="section-title">Nasıl <span>Çalışır</span>?</h2>
                        <p className="section-subtitle">Her haber ve iddia 6 bağımsız katmandan geçerek analiz edilir.</p>
                    </div>
                    <div className="layers-flow">
                        {layers.map((l, idx) => (
                            <div key={l.n} className="layer-step reveal" style={{ transitionDelay: `${idx * 0.1}s` }}>
                                <div className="layer-icon-wrap">
                                    <div className="layer-icon">{l.icon}</div>
                                    <span className="layer-num">{l.n}</span>
                                </div>
                                <h3 className="layer-title">{l.t}</h3>
                                <p className="layer-desc">{l.d}</p>
                                {idx < 5 && <div className="layer-arrow">→</div>}
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            {/* ═══ EXTENSION PROMO ═══ */}
            <section className="section ext-section">
                <div className="container">
                    <div className="ext-grid">
                        <div className="ext-content reveal">
                            <div className="section-label" style={{ background: 'rgba(255,255,255,.1)', color: '#fff', borderColor: 'rgba(255,255,255,.2)' }}>🚀 Yakında Geliyor</div>
                            <h2 className="section-title" style={{ color: '#fff' }}>Haberleri <span>Kaynağında</span> Yakalayın</h2>
                            <p className="ext-desc">
                                Sosyal medyada (Twitter, Instagram) gezerken şüpheli içeriği FactCheck-AI tarayıcı eklentisiyle tek tıkla analiz edin. Sekme değiştirmeden anında sonuç alın.
                            </p>
                            <ul className="ext-features">
                                <li>✨ Sosyal medya platformlarına tam entegre</li>
                                <li>⚡ 2 saniye altında yapay zeka analizi</li>
                                <li>🔒 Gizlilik odaklı (Sadece seçtiğiniz metin taranır)</li>
                            </ul>
                            <button className="btn-primary btn-lg" style={{ background: '#fff', color: '#4F46E5' }}>Eklentiyi Bekleme Listesine Ekle</button>
                        </div>
                        <div className="ext-visual reveal" style={{ transitionDelay: '.2s' }}>
                            {/* Fake Browser Window */}
                            <div className="fake-browser">
                                <div className="fb-header">
                                    <div className="fb-dots"><span></span><span></span><span></span></div>
                                </div>
                                <div className="fb-body">
                                    <div className="fb-tweet">
                                        <div className="fb-avatar"></div>
                                        <div className="fb-tweet-content">
                                            <div className="fb-name">Anonim Hesap <span style={{ color: '#888' }}>@anonim</span></div>
                                            <div className="fb-text">"Son dakika: Yeni yasa tasarısı ile tüm sosyal medya hesapları kapatılacak!"</div>
                                            <div className="fb-image"></div>
                                        </div>
                                    </div>
                                    {/* Extension Popup */}
                                    <div className="fb-popup">
                                        <div className="fb-popup-head">
                                            <span style={{ fontSize: '1rem' }}>🛡️</span> FactCheck-AI Analizi
                                        </div>
                                        <div className="fb-popup-body">
                                            <div style={{ color: '#EF4444', fontWeight: 'bold', marginBottom: '4px' }}>❌ YALANLANDI (%12)</div>
                                            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>İddia resmi kaynaklarca doğrulanmıyor. Manipülatif içerik.</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>





            {/* ═══ FOOTER ═══ */}
            <footer className="footer">
                <div className="footer-grid">
                    <div className="footer-brand">
                        <h3>🛡️ FactCheck-AI</h3>
                        <p>Yapay zeka destekli haber doğrulama platformu. Güvenilir, şeffaf ve hızlı.</p>
                    </div>
                    <div className="footer-col">
                        <h4>Platform</h4>
                        <ul><li><Link href="/verify">Doğrulama</Link></li><li><Link href="/explore">Keşfet</Link></li><li><a href="#layers">Nasıl Çalışır?</a></li></ul>
                    </div>
                    <div className="footer-col">
                        <h4>Şirket</h4>
                        <ul><li><a href="#">Hakkımızda</a></li><li><a href="#">Blog</a></li><li><a href="#">İletişim</a></li></ul>
                    </div>
                    <div className="footer-col">
                        <h4>Yasal</h4>
                        <ul><li><a href="#">Gizlilik Politikası</a></li><li><a href="#">Kullanım Şartları</a></li><li><a href="#">KVKK</a></li></ul>
                    </div>
                </div>
                <div className="footer-bottom">
                    <span>© 2026 FactCheck-AI. Tüm hakları saklıdır.</span>
                    <span>Türkiye&apos;de geliştirildi 🇹🇷</span>
                </div>
            </footer>

            {/* ── Login Modal ── */}
            <div className="modal-overlay" id="loginModal" onClick={closeLogin}>
                <div className="modal-box">
                    <button className="modal-close" onClick={() => document.getElementById('loginModal')?.classList.remove('active')}>✕</button>
                    <div className="modal-header"><h2>Hoş Geldiniz</h2><p>Hesabınıza giriş yaparak devam edin</p></div>
                    <form onSubmit={e => e.preventDefault()}>
                        <div className="form-group"><label>E-posta</label><input type="email" className="form-input" placeholder="E-posta adresiniz" /></div>
                        <div className="form-group"><label>Şifre</label><input type="password" className="form-input" placeholder="Şifreniz" /></div>
                        <button type="submit" className="login-btn">Giriş Yap</button>
                    </form>
                    <div className="modal-divider">veya</div>
                    <div className="social-login"><button className="social-btn">G</button><button className="social-btn">f</button><button className="social-btn">🍎</button></div>
                    <div className="modal-footer">Hesabınız yok mu? <a href="#">Kayıt Ol</a></div>
                </div>
            </div>

            <button className="back-to-top" id="backToTop" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
        </>
    )
}
