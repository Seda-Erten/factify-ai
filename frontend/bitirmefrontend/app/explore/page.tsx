'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function ExplorePage() {
    useEffect(() => {
        const header = document.getElementById('header')
        const handleScroll = () => {
            if (header) { window.scrollY > 50 ? header.classList.add('scrolled') : header.classList.remove('scrolled') }
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    return (
        <>
            <header className="header" id="header">
                <Link href="/" className="logo">
                    <div className="logo-icon">🛡️</div>
                    FactCheck<span>-AI</span>
                </Link>
                <nav className="nav-main">
                    <Link href="/" className="nav-link">Ana Sayfa</Link>
                    <Link href="/verify" className="nav-link">Doğrulama</Link>
                    <Link href="/explore" className="nav-link active">Keşfet</Link>
                </nav>
                <div className="header-actions">
                    <button className="btn-ghost">Giriş Yap</button>
                    <button className="btn-primary">Ücretsiz Başla</button>
                </div>
            </header>

            <section className="verify-hero" style={{ padding: '8rem 0 4rem' }}>
                <div className="container" style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧭</div>
                    <h1 className="verify-title">Keşfet Bölümü Yakında</h1>
                    <p className="verify-subtitle">Trend haberler, en çok doğrulanan iddialar ve topluluk analizlerine bu bölümden ulaşabileceksiniz.</p>
                    <div style={{ marginTop: '2rem' }}>
                        <Link href="/" className="btn-primary btn-lg" style={{ textDecoration: 'none' }}>
                            Ana Sayfaya Dön
                        </Link>
                    </div>
                </div>
            </section>

            <footer className="footer">
                <div className="footer-grid">
                    <div className="footer-brand">
                        <h3>🛡️ FactCheck-AI</h3>
                        <p>Yapay zeka destekli haber doğrulama platformu.</p>
                    </div>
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
