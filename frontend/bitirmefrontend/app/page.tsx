'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const HeroScene = dynamic(() => import('../components/HeroScene'), { ssr: false })

/* ── Counter Hook ── */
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

/* ── Live Terminal ── */
function LiveTerminal() {
    const defaultLines = [
        { time: '10:42:05', tag: 'scan', text: 'Taranıyor: HaberTürk — "Kripto varlık yasası Meclis\'ten geçti"' },
        { time: '10:42:08', tag: 'match', text: '8 farklı kaynak ile eşleştirildi' },
        { time: '10:42:15', tag: 'ok', text: 'DOĞRULANDI — Güvenilirlik %98', pulse: true },
        { time: '10:45:10', tag: 'scan', text: 'Taranıyor: Twitter — "İstanbul barajları %20 altına düştü"' },
    ]
    const [lines, setLines] = useState(defaultLines)

    useEffect(() => {
        const events = [
            { t: 3000, line: { time: '10:45:13', tag: 'match', text: 'İSKİ resmi verileri sorgulanıyor...' } },
            { t: 6000, line: { time: '10:45:19', tag: 'fail', text: 'YALANLANDI — İSKİ verileri %45 gösteriyor', pulse: true } },
            { t: 10000, line: { time: '10:48:02', tag: 'scan', text: 'Taranıyor: Telegram — "Borsa İstanbul işlemleri durduruldu"' } },
            { t: 13000, line: { time: '10:48:05', tag: 'match', text: 'Resmi kaynaklarda eşleşme bulunamadı' } },
            { t: 17000, line: { time: '10:48:12', tag: 'fail', text: 'YALANLANDI — Manipülatif içerik tespit edildi', pulse: true } },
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

    const tagClass = (t: string) =>
        t === 'scan' ? 'term-tag-scan' :
        t === 'match' ? 'term-tag-match' :
        t === 'ok' ? 'term-tag-ok' : 'term-tag-fail'

    const tagLabel = (t: string) =>
        t === 'scan' ? 'SCAN' :
        t === 'match' ? 'MATCH' :
        t === 'ok' ? 'VERIFIED' : 'FALSE'

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            {lines.map((l, i) => (
                <div key={i} className="term-line">
                    <span className="term-time">[{l.time}]</span>
                    <span className={`term-tag ${tagClass(l.tag)}`}>[{tagLabel(l.tag)}]</span>
                    <span className="term-text">{l.text}</span>
                </div>
            ))}
            <div className="term-line"><span className="term-cursor">_</span></div>
        </div>
    )
}

/* ── SVG Icons ── */
const SearchIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
)

/* ── Pipeline Icons (clean SVG) ── */
const pipelineIcons = [
    <svg key="0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2a7 7 0 0 1 7 7c0 2.5-1.5 5-3 6.5V18a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.5C6.5 14 5 11.5 5 9a7 7 0 0 1 7-7z"/><path d="M10 22h4"/></svg>,
    <svg key="1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
    <svg key="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
    <svg key="3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>,
    <svg key="4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>,
    <svg key="5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
]

export default function Home() {
    const [heroVisible, setHeroVisible] = useState(false)

    const stat1 = useCounter(14283, 2500, heroVisible)
    const stat2 = useCounter(97, 2000, heroVisible)
    const stat3 = useCounter(6, 1000, heroVisible)

    useEffect(() => {
        const loader = document.getElementById('pageLoader')
        if (loader) setTimeout(() => { loader.classList.add('hidden'); setHeroVisible(true) }, 800)

        const handleScroll = () => {
            document.querySelectorAll('.reveal').forEach(el => {
                if (el.getBoundingClientRect().top < window.innerHeight - 60) el.classList.add('visible')
            })
        }
        window.addEventListener('scroll', handleScroll)
        setTimeout(handleScroll, 1000)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const news = [
        { id: 1, cat: 'Teknoloji', title: 'OpenAI GPT-5 Modelini Tanıtmaya Hazırlanıyor', excerpt: 'Yapay zeka sektöründe çığır açacak yeni model hakkında detaylar ortaya çıkmaya başladı.', img: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop', date: '2 saat önce', score: 85, verdict: 'ok', vt: 'Doğrulandı' },
        { id: 2, cat: 'Ekonomi', title: 'Merkez Bankası Faiz Kararını Açıkladı', excerpt: 'Piyasalarda beklenen faiz kararı sonrası döviz kurlarında hareketlilik yaşandı.', img: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&h=400&fit=crop', date: '5 saat önce', score: 98, verdict: 'ok', vt: 'Doğrulandı' },
        { id: 3, cat: 'Dünya', title: 'AB Yapay Zeka Düzenlemesi Yürürlüğe Girdi', excerpt: 'AI Act yasası tüm teknoloji şirketlerini etkileyecek. Küresel standartlar değişiyor.', img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&h=400&fit=crop', date: '30 dk önce', score: 94, verdict: 'ok', vt: 'Doğrulandı' },
        { id: 4, cat: 'Bilim', title: 'NASA Mars\'tan Yeni Görüntüler Paylaştı', excerpt: 'Kızıl gezegenin yüzeyinden gelen yeni fotoğraflar bilim dünyasını heyecanlandırdı.', img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=400&fit=crop', date: '3 saat önce', score: 45, verdict: 'warn', vt: 'Tartışmalı' },
        { id: 5, cat: 'Sağlık', title: 'Yeni Aşı Çalışmaları İlk Sonuçlarını Verdi', excerpt: 'Yeni nesil aşı adayının klinik denemelerinde umut verici sonuçlar elde edildi.', img: 'https://images.unsplash.com/photo-1584036561566-baf8f5f1b144?w=600&h=400&fit=crop', date: '8 saat önce', score: 72, verdict: 'ok', vt: 'Doğrulandı' },
        { id: 6, cat: 'Politika', title: 'Sosyal Medyada Yayılan İddia Asılsız Çıktı', excerpt: 'Viral olan paylaşımın kaynağı araştırıldı ve iddianın gerçeği yansıtmadığı tespit edildi.', img: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=600&h=400&fit=crop', date: '12 saat önce', score: 15, verdict: 'fail', vt: 'Yalanlandı' },
    ]

    const layers = [
        { n: '01', t: 'Semantik Analiz', d: 'Metin vektörleştirme ve anlam çıkarımı' },
        { n: '02', t: 'Kaynak Eşleştirme', d: 'En benzer haberlerin tespiti' },
        { n: '03', t: 'Çapraz Doğrulama', d: 'Farklı kaynaklardan karşılaştırma' },
        { n: '04', t: 'Zamansal Tutarlılık', d: 'Zaman içindeki tutarlılık analizi' },
        { n: '05', t: 'Güvenilirlik Skoru', d: 'Ağırlıklı skor hesaplama' },
        { n: '06', t: 'Sonuç Raporu', d: 'Açıklanabilir sonuç sunumu' },
    ]
    const liveDesk = [
        { label: 'Canlı', text: 'YSK kaynaklı seçim iddiası 14 kaynakta doğrulandı', tone: 'ok' },
        { label: 'Alarm', text: 'Sosyal medyada yayılan deprem tahmini zincir mesajı asılsız', tone: 'fail' },
        { label: 'Takip', text: 'AB AI Act içerikleri için regülasyon takip modu aktif', tone: 'info' },
    ]
    const protocol = [
        { title: 'Editoryal Önceliklendirme', desc: 'Trend olan ve yüksek etkili iddialar anlık olarak kuyruklanır.' },
        { title: 'Çoklu Kaynak Mutabakatı', desc: 'Yerel ve uluslararası kaynaklar semantik eşleşme ile kıyaslanır.' },
        { title: 'İzlenebilir Karar Kaydı', desc: 'Üretilen doğrulama sonucu, metrikleriyle birlikte raporlanır.' },
    ]

    const scoreColor = (s: number) => s >= 70 ? 'var(--green)' : s >= 40 ? 'var(--amber)' : 'var(--red)'

    return (
        <>
            {/* Loader */}
            <div className="page-loader" id="pageLoader">
                <div className="loader-logo">FactCheck<span>-AI</span></div>
                <div className="loader-bar"><div className="loader-progress"></div></div>
            </div>

            {/* Hero */}
            <section className="hero">
                <HeroScene />
                <div className="hero-overlay"></div>
                <div className="hero-content">
                    <div className="hero-badge">Yapay Zeka Destekli Doğrulama</div>
                    <h1 className="hero-title">
                        Haberlerin Arkasındaki<br /><span>Gerçeği Bulun</span>
                    </h1>
                    <p className="hero-sub">
                        Her iddia, 6 bağımsız analiz katmanından geçirilerek doğrulanır.
                    </p>

                    <div className="hero-search">
                        <span className="hero-search-icon"><SearchIcon /></span>
                        <input type="text" placeholder="Bir haber veya iddia girin..."
                            onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLInputElement).value) window.location.href = `/verify?text=${encodeURIComponent((e.target as HTMLInputElement).value)}` }}
                        />
                        <Link href="/verify" className="hero-search-btn">Doğrula</Link>
                    </div>

                    <div className="hero-stats">
                        <div className="hero-stat">
                            <span className="hero-stat-num">{stat1.toLocaleString('tr-TR')}+</span>
                            <span className="hero-stat-label">Analiz</span>
                        </div>
                        <div className="hero-stat-divider"></div>
                        <div className="hero-stat">
                            <span className="hero-stat-num color-green">%{stat2}</span>
                            <span className="hero-stat-label">Doğruluk</span>
                        </div>
                        <div className="hero-stat-divider"></div>
                        <div className="hero-stat">
                            <span className="hero-stat-num color-accent">{stat3}</span>
                            <span className="hero-stat-label">Katman</span>
                        </div>
                        <div className="hero-stat-divider"></div>
                        <div className="hero-stat">
                            <span className="hero-stat-num color-cyan">24/7</span>
                            <span className="hero-stat-label">Aktif</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Sources Marquee */}
            <div className="sources-marquee">
                <div className="marquee-label">Güvenilir Kaynaklardan Doğrulama</div>
                <div className="marquee-track">
                    <div className="marquee-content">
                        {['Anadolu Ajansı', 'TRT Haber', 'NTV', 'Habertürk', 'Sözcü', 'Sabah', 'Doğruluk Payı', 'Teyit'].map(s => <span key={`m1-${s}`} className="marquee-item">{s}</span>)}
                        {['Anadolu Ajansı', 'TRT Haber', 'NTV', 'Habertürk', 'Sözcü', 'Sabah', 'Doğruluk Payı', 'Teyit'].map(s => <span key={`m2-${s}`} className="marquee-item">{s}</span>)}
                    </div>
                </div>
            </div>

            {/* Live Desk Strip */}
            <section className="live-desk-section">
                <div className="container">
                    <div className="live-desk">
                        {liveDesk.map((item, idx) => (
                            <div key={idx} className={`live-desk-item tone-${item.tone}`}>
                                <span className="live-desk-label">{item.label}</span>
                                <span className="live-desk-text">{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Terminal */}
            <section className="section section-dark">
                <div className="container">
                    <div className="terminal-wrap reveal">
                        <div className="terminal-head">
                            <div className="terminal-dots"><span></span><span></span><span></span></div>
                            <span className="terminal-title">factcheck-ai@core: ~</span>
                            <span className="terminal-status"><span className="terminal-status-dot"></span> Canlı</span>
                        </div>
                        <div className="terminal-body">
                            <LiveTerminal />
                        </div>
                    </div>
                </div>
            </section>

            {/* News */}
            <section className="section" id="news">
                <div className="container">
                    <div className="section-header reveal">
                        <div className="section-label">Son Doğrulamalar</div>
                        <h2 className="section-title">Güncel <span>Haberler</span></h2>
                    </div>

                    <div className="featured-card reveal">
                        <div className="featured-image">
                            <img src={news[2].img} alt={news[2].title} />
                            <div className="featured-overlay">
                                <span className="featured-badge">ÖNE ÇIKAN</span>
                            </div>
                        </div>
                        <div className="featured-body">
                            <div className="featured-top">
                                <span className={`verdict-chip ${news[2].verdict}`}>{news[2].vt}</span>
                                <span className="featured-time">{news[2].date}</span>
                            </div>
                            <h2 className="featured-title">{news[2].title}</h2>
                            <p className="featured-excerpt">{news[2].excerpt}</p>
                            <div className="featured-bottom">
                                <div className="score-bar-group">
                                    <div className="score-bar-label">Güvenilirlik: <strong>%{news[2].score}</strong></div>
                                    <div className="score-bar"><div className="score-bar-fill" style={{ width: `${news[2].score}%`, background: scoreColor(news[2].score) }}></div></div>
                                </div>
                                <Link href="/verify" className="featured-btn">Detaylı Analiz</Link>
                            </div>
                        </div>
                    </div>

                    <div className="news-grid">
                        {news.filter((_, i) => i !== 2).map((n, idx) => (
                            <article key={n.id} className="news-card reveal" style={{ transitionDelay: `${idx * 0.06}s` }}>
                                <div className="news-card-img">
                                    <img src={n.img} alt={n.title} />
                                    <div className="news-card-verdict">
                                        <span className={`verdict-chip ${n.verdict}`}>{n.vt}</span>
                                    </div>
                                </div>
                                <div className="news-card-body">
                                    <span className="news-card-cat">{n.cat}</span>
                                    <h3 className="news-card-title">{n.title}</h3>
                                    <p className="news-card-excerpt">{n.excerpt}</p>
                                    <div className="news-card-foot">
                                        <span className="news-card-date">{n.date}</span>
                                        <div className="news-card-score" style={{ color: scoreColor(n.score) }}>
                                            <div className="score-bar-mini"><div style={{ width: `${n.score}%`, background: scoreColor(n.score) }}></div></div>
                                            %{n.score}
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Pipeline */}
            <section className="section section-dark" id="layers">
                <div className="container">
                    <div className="section-header reveal">
                        <div className="section-label">6 Katmanlı Analiz</div>
                        <h2 className="section-title">Nasıl <span>Çalışır</span></h2>
                    </div>
                    <div className="pipeline-grid">
                        {layers.map((l, idx) => (
                            <div key={l.n} className="pipe-step reveal" style={{ transitionDelay: `${idx * 0.08}s` }}>
                                <div className="pipe-num">{l.n}</div>
                                <div className="pipe-icon">{pipelineIcons[idx]}</div>
                                <h3 className="pipe-title">{l.t}</h3>
                                <p className="pipe-desc">{l.d}</p>
                                {idx < 5 && <div className="pipe-arrow">→</div>}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Trust Protocol */}
            <section className="section">
                <div className="container">
                    <div className="section-header reveal">
                        <div className="section-label">Kurumsal Güven Protokolü</div>
                        <h2 className="section-title">Profesyonel <span>Doğrulama Akışı</span></h2>
                        <p className="section-subtitle">Haber odaklı operasyonlar için tasarlanmış standartlaştırılmış kontrol adımları.</p>
                    </div>
                    <div className="protocol-grid">
                        {protocol.map((item, idx) => (
                            <article key={item.title} className="protocol-card reveal" style={{ transitionDelay: `${idx * 0.08}s` }}>
                                <div className="protocol-step">0{idx + 1}</div>
                                <h3>{item.title}</h3>
                                <p>{item.desc}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* Extension */}
            <section className="section ext-section">
                <div className="container">
                    <div className="ext-grid">
                        <div className="ext-content reveal">
                            <div className="section-label">Tarayıcı Eklentisi</div>
                            <h2 className="section-title" style={{ marginBottom: '1rem' }}>Haberleri <span>Kaynağında</span> Doğrulayın</h2>
                            <p className="ext-desc">
                                Sosyal medyada gezerken şüpheli içeriği tek tıkla analiz edin. Sekme değiştirmeden anında sonuç alın.
                            </p>
                            <ul className="ext-features">
                                <li>Sosyal medya platformlarına entegre</li>
                                <li>2 saniye altında analiz</li>
                                <li>Sadece seçilen metin taranır</li>
                            </ul>
                            <button className="btn-primary btn-lg">Bekleme Listesine Katıl</button>
                        </div>
                        <div className="ext-visual reveal" style={{ transitionDelay: '.15s' }}>
                            <div className="fake-browser">
                                <div className="fb-header">
                                    <div className="fb-dots"><span></span><span></span><span></span></div>
                                </div>
                                <div className="fb-body">
                                    <div className="fb-tweet">
                                        <div className="fb-avatar"></div>
                                        <div className="fb-tweet-content">
                                            <div className="fb-name">Anonim Hesap <span style={{ color: 'var(--text-3)' }}>@anonim</span></div>
                                            <div className="fb-text">"Son dakika: Yeni yasa tasarısı ile tüm sosyal medya hesapları kapatılacak!"</div>
                                            <div className="fb-image"></div>
                                        </div>
                                    </div>
                                    <div className="fb-popup">
                                        <div className="fb-popup-head">FactCheck-AI</div>
                                        <div className="fb-popup-body">
                                            <div style={{ color: 'var(--red)', fontWeight: 600, marginBottom: '4px', fontSize: '.875rem' }}>YALANLANDI — %12</div>
                                            <div style={{ fontSize: '.75rem', color: 'var(--text-3)' }}>İddia resmi kaynaklarca doğrulanmıyor.</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="footer">
                <div className="footer-grid">
                    <div className="footer-brand">
                        <h3>FactCheck-AI</h3>
                        <p>Haber doğrulama platformu.</p>
                    </div>
                    <div className="footer-col">
                        <h4>Platform</h4>
                        <ul><li><Link href="/verify">Doğrulama</Link></li><li><Link href="/explore">Keşfet</Link></li><li><a href="#layers">Nasıl Çalışır</a></li></ul>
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
                    <span>© 2026 FactCheck-AI</span>
                    <span>Türkiye</span>
                </div>
            </footer>
        </>
    )
}
