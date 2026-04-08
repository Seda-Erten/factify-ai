'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'

const FAKE_SHORTS = [
    {
        id: 1,
        sourceType: 'Meclis Kararı',
        title: 'Yeni Seçim Yasası Meclis\'ten Geçti',
        desc: 'Tartışmalı yasa tasarısına göre baraj oranlarında büyük değişikliğe gidiliyor. Haberin tüm kaynakları tarandı.',
        img: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=800&h=1200&fit=crop',
        useful: '24B',
        evidence: '12',
        exactScore: 98,
        verdict: 'DOĞRULANDI'
    },
    {
        id: 2,
        sourceType: 'Twitter İddiası',
        title: 'NASA Mars\'ta Organik Yaşam İzi Buldu',
        desc: 'Sosyal medyada yayılan görüntülerdeki iddialar, bağımsız bilim kuruluşları tarafından yalanlandı.',
        img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=1200&fit=crop',
        useful: '142B',
        evidence: '3',
        exactScore: 12,
        verdict: 'YALANLANDI'
    },
    {
        id: 3,
        sourceType: 'Finans Raporu',
        title: 'Bitcoin Güncellemesi',
        desc: 'Fed faiz kararı sonrası piyasada görülmemiş bir tırmanış bekleniyor yönündeki ifadeler yanıltıcı.',
        img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&h=1200&fit=crop',
        useful: '85B',
        evidence: '7',
        exactScore: 56,
        verdict: 'TARTIŞMALI'
    },
    {
        id: 4,
        sourceType: 'WhatsApp Zinciri',
        title: 'Gizemli Virüs Salgını İddiası',
        desc: 'WhatsApp gruplarında Asya\'da yeni bir virüs salgını başladığına dair yayılan ses kayıtları tamamen asılsız.',
        img: 'https://images.unsplash.com/photo-1584036561566-baf8f5f1b144?w=800&h=1200&fit=crop',
        useful: '210',
        evidence: '0',
        exactScore: 5,
        verdict: 'YALANLANDI'
    },
]

export default function ExplorePage() {
    const [activeIndex, setActiveIndex] = useState(0)
    const containerRef = useRef<HTMLDivElement>(null)

    const handleScroll = () => {
        if (!containerRef.current) return
        const { scrollTop, clientHeight } = containerRef.current
        const index = Math.round(scrollTop / clientHeight)
        if (index !== activeIndex) setActiveIndex(index)
    }

    const activeShort = FAKE_SHORTS[activeIndex] || FAKE_SHORTS[0]
    const getScoreColor = (s: number) => s >= 70 ? '#10B981' : s >= 40 ? '#F59E0B' : '#EF4444'

    return (
        <div style={{ position: 'relative', height: '100vh', width: '100vw', overflow: 'hidden', display: 'flex', justifyContent: 'center', background: '#060810' }}>

            {/* Background blur */}
            <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                backgroundImage: `url(${activeShort.img})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
                filter: 'blur(60px)', transform: 'scale(1.2)',
                opacity: 0.3, zIndex: 0, transition: 'background-image 0.5s ease'
            }}></div>

            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: '80px', background: 'linear-gradient(to bottom, rgba(6,8,16,0.9), transparent)', zIndex: 10, pointerEvents: 'none' }}></div>

            <div ref={containerRef} onScroll={handleScroll} className="shorts-container">
                {FAKE_SHORTS.map((short, idx) => (
                    <div key={short.id} className="short-item">
                        <div className="short-bg-wrapper">
                            <img src={short.img} alt={short.title} className="short-bg" />
                            <div className="short-overlay"></div>
                        </div>

                        <div className="short-top-badge">Trend</div>

                        <div className="short-content">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                <span style={{ color: '#F1F5F9', fontWeight: 500, fontSize: '.9375rem' }}>{short.sourceType}</span>
                            </div>
                            <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#F1F5F9', lineHeight: 1.3, marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
                                {short.title}
                            </h2>
                            <p style={{ color: '#94A3B8', fontSize: '.875rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {short.desc}
                            </p>
                        </div>

                        <div className="short-sidebar">
                            <div className="action-btn" style={{ marginBottom: '.75rem' }}>
                                <div style={{
                                    width: '52px', height: '52px', borderRadius: '50%',
                                    background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                    border: `1.5px solid ${getScoreColor(short.exactScore)}`,
                                }}>
                                    <span style={{ fontSize: '1rem', fontWeight: 700, color: getScoreColor(short.exactScore), fontFamily: 'var(--font-display)' }}>%{short.exactScore}</span>
                                </div>
                                <span style={{ fontSize: '.6875rem', fontWeight: 600, color: '#F1F5F9', marginTop: '4px' }}>Skor</span>
                            </div>

                            <button className="action-btn">
                                <div className="action-icon">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                                </div>
                                <span>{short.evidence} Kanıt</span>
                            </button>

                            <button className="action-btn">
                                <div className="action-icon">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16,6 12,2 8,6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                                </div>
                                <span>Paylaş</span>
                            </button>

                            <button className="action-btn">
                                <Link href={`/verify?text=${encodeURIComponent(short.title)}`} className="action-icon" style={{ background: 'var(--accent)', color: '#FFF', textDecoration: 'none' }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                                </Link>
                                <span>Detay</span>
                            </button>
                        </div>

                        <div className={`verdict-banner ${idx === activeIndex ? 'animate-banner' : ''}`} style={{ background: getScoreColor(short.exactScore) }}>
                            {short.verdict}
                        </div>
                    </div>
                ))}
            </div>

            <style jsx>{`
                .shorts-container {
                    height: 100vh; width: 100%; max-width: 480px;
                    overflow-y: scroll; scroll-snap-type: y mandatory;
                    scroll-behavior: smooth; position: relative;
                    -ms-overflow-style: none; scrollbar-width: none;
                }
                .shorts-container::-webkit-scrollbar { display: none; }
                .short-item {
                    height: 100vh; width: 100%; scroll-snap-align: start;
                    position: relative; display: flex; align-items: flex-end;
                }
                .short-bg-wrapper { position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: 1; }
                .short-bg { width: 100%; height: 100%; object-fit: cover; }
                .short-overlay {
                    position: absolute; top: 0; left: 0; right: 0; bottom: 0;
                    background: linear-gradient(to top, rgba(6,8,16,0.95) 0%, rgba(6,8,16,0.3) 30%, transparent 60%);
                }
                .short-top-badge {
                    position: absolute; top: 80px; left: 16px; z-index: 5;
                    background: rgba(6,8,16,0.6); backdrop-filter: blur(8px);
                    color: #F1F5F9; padding: 5px 14px; border-radius: 100px;
                    font-weight: 600; font-size: .75rem;
                    border: 1px solid rgba(255,255,255,0.06);
                    text-transform: uppercase; letter-spacing: .04em;
                }
                .short-content {
                    position: relative; z-index: 5;
                    padding: 16px; padding-bottom: 32px;
                    width: calc(100% - 65px);
                }
                .short-sidebar {
                    position: absolute; right: 8px; bottom: 32px;
                    z-index: 5; display: flex; flex-direction: column;
                    gap: 1.25rem; align-items: center;
                }
                .action-btn {
                    background: transparent; border: none;
                    display: flex; flex-direction: column;
                    align-items: center; gap: 4px; cursor: pointer;
                    color: #F1F5F9; font-size: .6875rem; font-weight: 500;
                    transition: transform 0.2s; font-family: var(--font);
                }
                .action-btn:hover { transform: scale(1.08); }
                .action-icon {
                    width: 44px; height: 44px; border-radius: 50%;
                    background: rgba(6,8,16,0.5); backdrop-filter: blur(10px);
                    display: flex; align-items: center; justify-content: center;
                    border: 1px solid rgba(255,255,255,0.06);
                }
                .verdict-banner {
                    position: absolute; top: 50%; left: 50%;
                    transform: translate(-50%, -50%) scale(0.8);
                    opacity: 0; z-index: 20;
                    padding: 12px 28px; border-radius: 12px;
                    color: white; font-family: var(--font-display);
                    font-weight: 700; font-size: 1.5rem;
                    letter-spacing: 1px; text-transform: uppercase;
                    pointer-events: none; text-align: center; white-space: nowrap;
                    box-shadow: 0 0 40px rgba(0,0,0,0.4);
                }
                .animate-banner {
                    animation: stamp 2s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
                    animation-delay: 0.5s;
                }
                @keyframes stamp {
                    0% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
                    20% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    80% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
                }
            `}</style>
        </div>
    )
}
