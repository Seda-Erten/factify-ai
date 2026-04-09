'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, ArrowRight, Search } from 'lucide-react'
import type { CityData } from '../components/HeroScene'

const HeroScene = dynamic(() => import('../components/HeroScene'), { ssr: false })

/* ─────────────────────────────────────────────
   Activity Feed Row — Bloomberg terminal style
───────────────────────────────────────────── */
const FEED_ROWS = [
    { verdict: 'DOĞRULANDI', verdictCls: 'text-emerald-400', cat: 'EKONOMİ',   headline: 'IMF küresel büyüme tahminleri doğrulandı',            src: 'Reuters',   time: '04:01' },
    { verdict: 'YANILTICI',  verdictCls: 'text-amber-400',   cat: 'POLİTİKA',  headline: 'Seçim beyanatları kaynak eşleştirmede tutarsız bulundu', src: 'AP',       time: '03:12' },
    { verdict: 'İNCELENİYOR',verdictCls: 'text-sky-400',     cat: 'TEKNOLOJİ', headline: 'Yapay zeka iddiaları analiz kuyruğunda',               src: 'Lab',       time: '04:33' },
    { verdict: 'DOĞRULANDI', verdictCls: 'text-emerald-400', cat: 'BİLİM',     headline: 'Araştırma hakemli dergide bağımsız olarak doğrulandı',  src: 'Nature/AFP',time: '05:10' },
]

function ActivityStrip() {
    const [activeRow, setActiveRow] = useState(0)

    useEffect(() => {
        const id = setInterval(() => setActiveRow(r => (r + 1) % FEED_ROWS.length), 2800)
        return () => clearInterval(id)
    }, [])

    return (
        <div className="w-full border-t border-white/[0.07] bg-black/30 backdrop-blur-sm">
            {/* Header bar */}
            <div className="flex items-center justify-between px-6 md:px-14 xl:px-20 py-2 border-b border-white/[0.05]">
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.4em] font-mono">Canlı Analiz Akışı</span>
                </div>
                <span className="text-[8px] text-white/20 font-mono uppercase tracking-widest hidden md:block">
                    1.402 kaynak aktif · gecikme: 0.1ms
                </span>
            </div>

            {/* Rows */}
            <div className="px-6 md:px-14 xl:px-20 divide-y divide-white/[0.04]">
                {FEED_ROWS.map((row, i) => (
                    <motion.div
                        key={i}
                        animate={{ opacity: activeRow === i ? 1 : 0.38 }}
                        transition={{ duration: 0.5 }}
                        className="flex items-center gap-4 md:gap-8 py-2.5 min-w-0"
                    >
                        {/* Verdict */}
                        <span className={`text-[9px] font-black uppercase tracking-widest font-mono flex-shrink-0 w-24 ${row.verdictCls}`}>
                            {row.verdict}
                        </span>

                        {/* Separator */}
                        <div className="hidden md:block w-px h-3 bg-white/10 flex-shrink-0" />

                        {/* Category */}
                        <span className="text-[9px] text-[#D97706] uppercase tracking-widest font-mono flex-shrink-0 hidden md:block w-20">
                            {row.cat}
                        </span>

                        {/* Separator */}
                        <div className="hidden md:block w-px h-3 bg-white/10 flex-shrink-0" />

                        {/* Headline */}
                        <span className="text-[10px] text-white/60 font-mono tracking-wide flex-1 truncate">
                            {row.headline}
                        </span>

                        {/* Source + time */}
                        <span className="text-[9px] text-white/25 font-mono flex-shrink-0 hidden lg:block">
                            {row.src} · {row.time}
                        </span>
                    </motion.div>
                ))}
            </div>
        </div>
    )
}

/* ─────────────────────────────────────────────
   City Claim Popup  — Intelligence Brief
───────────────────────────────────────────── */
const VERDICT_META: Record<string, { text: string; accent: string; glow: string; icon: string }> = {
    'DOĞRULANDI':  { text: '#4ade80', accent: 'rgba(74,222,128,0.14)',  glow: 'rgba(74,222,128,0.18)',  icon: '✓' },
    'YANILTICI':   { text: '#f87171', accent: 'rgba(248,113,113,0.14)', glow: 'rgba(248,113,113,0.18)', icon: '✕' },
    'İNCELENİYOR': { text: '#fbbf24', accent: 'rgba(251,191,36,0.14)',  glow: 'rgba(251,191,36,0.18)',  icon: '?' },
}

function CityPopup({ city, x, y, onClose }: { city: CityData; x: number; y: number; onClose: () => void }) {
    const meta = VERDICT_META[city.verdict]
    const left = Math.min(x + 20, window.innerWidth  - 310)
    const top  = Math.max(Math.min(y - 80, window.innerHeight - 260), 80)

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.92, x: -10 }}
            animate={{ opacity: 1,  scale: 1,    x: 0   }}
            exit={{    opacity: 0,  scale: 0.92, x: -10  }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed z-[60] w-[290px] pointer-events-auto"
            style={{ left, top }}
        >
            <div style={{
                background:    'rgba(4,9,20,0.96)',
                border:        `1px solid ${meta.text}2e`,
                boxShadow:     `0 24px 70px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.03), 0 0 40px ${meta.glow}`,
                backdropFilter:'blur(24px)',
                overflow:      'hidden',
            }}>
                {/* Accent bar */}
                <div style={{ background: `linear-gradient(90deg,${meta.text},${meta.text}44)`, height: 2 }} />

                <div className="p-4">
                    {/* Header: location + close */}
                    <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center w-7 h-7 text-[13px] font-black"
                                style={{ background: meta.accent, color: meta.text, border: `1px solid ${meta.text}40` }}>
                                {meta.icon}
                            </div>
                            <div>
                                <p className="text-white text-[13px] font-bold leading-none tracking-tight">{city.name}</p>
                                <p className="text-white/30 text-[9px] font-mono mt-0.5 uppercase tracking-widest">{city.country}</p>
                            </div>
                        </div>
                        <button onClick={onClose}
                            className="w-5 h-5 flex items-center justify-center text-white/20 hover:text-white/70 transition-all"
                            style={{ fontSize: 12 }}>✕</button>
                    </div>

                    {/* Verdict strip */}
                    <div className="flex items-center gap-2 mb-3 px-2.5 py-1.5"
                        style={{ background: meta.accent, borderLeft: `2.5px solid ${meta.text}` }}>
                        <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: meta.text }} />
                        <span className="text-[9px] font-black uppercase tracking-[0.45em] font-mono" style={{ color: meta.text }}>
                            {city.verdict}
                        </span>
                    </div>

                    {/* Claim */}
                    <p className="text-white/80 text-[11.5px] leading-[1.7] mb-3"
                       style={{ fontFamily:'Georgia,serif', fontStyle:'italic' }}>
                        "{city.claim}"
                    </p>

                    {/* Footer */}
                    <div className="h-px mb-3" style={{ background: `${meta.text}1a` }} />
                    <div className="flex items-center justify-between">
                        <span className="text-[9px] text-white/25 font-mono uppercase tracking-wider">{city.source}</span>
                        <span className="text-[9px] font-mono font-bold" style={{ color:`${meta.text}99` }}>{city.time}</span>
                    </div>
                </div>
            </div>
        </motion.div>
    )
}

/* ─────────────────────────────────────────────
   Main Page
───────────────────────────────────────────── */
export default function Home() {
    const [mounted, setMounted] = useState(false)
    const [inputValue, setInputValue] = useState('')
    const [activeCity, setActiveCity] = useState<{ city: CityData; x: number; y: number } | null>(null)

    useEffect(() => {
        setMounted(true)

        // Listen for globe city clicks
        const handler = (e: Event) => {
            const { city, x, y } = (e as CustomEvent).detail
            setActiveCity({ city, x, y })
        }
        window.addEventListener('globeCityClick', handler)
        return () => window.removeEventListener('globeCityClick', handler)
    }, [])

    // Auto-dismiss popup after 6s
    useEffect(() => {
        if (!activeCity) return
        const id = setTimeout(() => setActiveCity(null), 6000)
        return () => clearTimeout(id)
    }, [activeCity])

    const handleSearch = () => {
        if (inputValue.trim())
            window.location.href = `/verify?text=${encodeURIComponent(inputValue)}`
    }

    const reports = [
        {
            id: 1, category: 'EKONOMİ',
            title: 'Küresel Finans Piyasalarında Şeffaflık Raporu',
            excerpt: 'IMF ve Dünya Bankası verileri üzerinden çapraz sorgulanan yeni ekonomik analiz raporu yayınlandı.',
            date: '12 Şub 2026', source: 'Reuters Connect',
            img: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80',
            verdict: 'DOĞRULANDI'
        },
        {
            id: 2, category: 'POLİTİKA',
            title: 'Seçim Süreçlerinde Dezenformasyon Analizi',
            excerpt: 'Dijital mecralarda yayılan manipülatif içeriklerin kaynak eşleştirme sonuçları incelendi.',
            date: '11 Şub 2026', source: 'FactCheck Lab',
            img: 'https://images.unsplash.com/photo-1504711331083-9c895941bf81?w=800&q=80',
            verdict: 'YANILTICI'
        },
    ]

    return (
        <main className="relative bg-[#FAF9F6] overflow-x-hidden">

            {/* ══════════════════════════════════════
                HERO
            ══════════════════════════════════════ */}
            <section className="relative h-screen min-h-[700px] flex flex-col bg-[#070d1a] overflow-hidden">

                {/* Globe */}
                <div className="absolute inset-0 z-0">
                    {mounted && <HeroScene />}
                </div>

                {/* Gradient mask */}
                <div
                    className="absolute inset-0 z-10 pointer-events-none"
                    style={{
                        background: `
                            radial-gradient(ellipse 48% 90% at 75% 50%, transparent 0%, rgba(7,13,26,0.08) 40%, rgba(7,13,26,0.88) 100%),
                            linear-gradient(to right, rgba(7,13,26,1) 0%, rgba(7,13,26,0.92) 30%, rgba(7,13,26,0.5) 45%, rgba(7,13,26,0.0) 65%)
                        `
                    }}
                />

                {/* Scanline grain */}
                <div
                    className="absolute inset-0 z-10 pointer-events-none opacity-[0.025]"
                    style={{ backgroundImage: 'repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 4px)' }}
                />

                {/* City claim popup */}
                <AnimatePresence>
                    {activeCity && (
                        <CityPopup
                            city={activeCity.city}
                            x={activeCity.x}
                            y={activeCity.y}
                            onClose={() => setActiveCity(null)}
                        />
                    )}
                </AnimatePresence>

                {/* ── Hero content ── */}
                <div className="relative z-20 flex flex-col h-full" style={{ pointerEvents: 'none' }}>

                    {/* Navbar spacer */}
                    <div className="h-[88px] flex-shrink-0" />

                    {/* Left content column */}
                    <div className="flex-1 flex flex-col justify-center px-8 md:px-16 xl:px-28 max-w-[800px]" style={{ pointerEvents: 'auto' }}>
                        <motion.div
                            initial={{ opacity: 0, y: 22 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                        >
                            {/* Label */}
                            <div className="flex items-center gap-3 mb-7">
                                <div className="w-5 h-px bg-[#D97706]" />
                                <span className="text-[9px] font-black text-[#D97706]/80 uppercase tracking-[0.5em] font-mono">
                                    AI · Haber Doğrulama · Gerçek Zamanlı
                                </span>
                            </div>

                            {/* Main headline — Command Center Style */}
                            <h1 className="font-light leading-[1.05] tracking-tight text-white mb-6 uppercase"
                                style={{ fontSize: 'clamp(2.5rem, 4vw, 3.4rem)', letterSpacing: '-0.02em' }}>
                                <span className="whitespace-nowrap">Küresel <strong className="font-black text-[#D97706]">Analiz</strong></span><br />
                                <span className="whitespace-nowrap">ve Doğrulama Ağı</span>
                            </h1>

                            {/* Tagline */}
                            <p className="text-[13px] text-white/40 max-w-sm leading-[1.7] mb-9 font-mono"
                               style={{ borderLeft: '2px solid rgba(217,119,6,0.3)', paddingLeft: '1.25rem' }}>
                                Otonom yapay zeka ajanları ile çapraz kaynak taraması yürütülüyor. Küresel veri akışındaki dezenformasyonu saniyeler içinde tespit edin.
                            </p>

                            {/* Terminal Search */}
                            <div
                                className="flex items-stretch max-w-[520px] focus-within:ring-1 focus-within:ring-[#D97706]/50 transition-all duration-300"
                                style={{ background: 'rgba(5,10,22,0.7)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(12px)' }}
                            >
                                <div className="flex items-center pl-5 pr-3">
                                    <span className="text-[#D97706] font-mono text-[14px] font-black mr-2 animate-pulse">{'>'}</span>
                                    <span className="text-[9px] font-mono text-[#D97706]/40 tracking-[0.2em] uppercase select-none">Target_</span>
                                </div>
                                <input
                                    type="text"
                                    value={inputValue}
                                    onChange={e => setInputValue(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                    placeholder="İddia, URL veya manuel hedef girin..."
                                    className="flex-1 bg-transparent py-4.5 text-[12.5px] text-white placeholder:text-white/20 outline-none font-mono"
                                />
                                <button
                                    onClick={handleSearch}
                                    className="px-6 bg-[#D97706] hover:bg-amber-500 text-black flex items-center justify-center transition-colors relative"
                                >
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] font-mono flex items-center gap-2">
                                        EXEC <ArrowRight className="w-3 h-3" />
                                    </span>
                                </button>
                            </div>

                            {/* Links */}
                            <div className="flex items-center gap-5 mt-5">
                                <Link href="/verify"
                                    className="text-[9px] text-white/25 hover:text-[#D97706] font-mono uppercase tracking-widest transition-colors flex items-center gap-1">
                                    Doğrulama Merkezi <ArrowRight className="w-2.5 h-2.5" />
                                </Link>
                                <span className="text-white/10">|</span>
                                <Link href="/explore"
                                    className="text-[9px] text-white/25 hover:text-[#D97706] font-mono uppercase tracking-widest transition-colors flex items-center gap-1">
                                    Haber Arşivi <ArrowRight className="w-2.5 h-2.5" />
                                </Link>
                            </div>
                        </motion.div>
                    </div>

                    {/* ── Activity Strip — pinned to bottom of hero ── */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.9, duration: 0.7 }}
                        style={{ pointerEvents: 'auto' }}
                    >
                        <ActivityStrip />
                    </motion.div>
                </div>

                {/* Bottom-right system meta */}
                <div className="absolute bottom-[150px] right-8 z-20 hidden lg:flex flex-col items-end gap-1 font-mono text-[7px] text-white/12 pointer-events-none select-none">
                    <span>LAT 41.0082 / LON 28.9784</span>
                    <span>ENGINE v14.0.2 · NLI ONLINE</span>
                </div>
            </section>

            {/* ══════════════════════════════════════
                EDITORIAL FEED
            ══════════════════════════════════════ */}
            <section className="py-28 px-6 md:px-14 bg-[#FAF9F6]">
                <div className="max-w-7xl mx-auto">

                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6 border-b border-slate-200 pb-8">
                        <div>
                            <p className="text-[9px] font-bold text-[#D97706] uppercase tracking-[0.5em] mb-3 font-mono">
                                FactCheck // Güncel Analizler
                            </p>
                            <h2 className="text-4xl font-bold text-[#0F172A] tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>
                                Bağımsız <span className="italic">Raporlar.</span>
                            </h2>
                        </div>
                        <Link href="/explore" className="text-[10px] font-bold text-[#D97706] uppercase tracking-widest hover:underline underline-offset-8 flex items-center gap-2">
                            Tüm Arşiv <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>

                    <div className="grid md:grid-cols-12 gap-10">
                        {/* Report cards */}
                        <div className="md:col-span-8 space-y-16">
                            {reports.map((report, idx) => (
                                <motion.div
                                    key={report.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: idx * 0.12, duration: 0.6 }}
                                    className="flex flex-col md:flex-row gap-8 group"
                                >
                                    <div className="md:w-2/5 overflow-hidden bg-slate-100 border border-slate-200 relative">
                                        <img
                                            src={report.img}
                                            alt={report.title}
                                            className="w-full h-52 md:h-full object-cover filter grayscale group-hover:grayscale-0 transition-all duration-700"
                                        />
                                        <div className="absolute top-3 left-3">
                                            <span className={`text-[9px] font-black px-2.5 py-1 uppercase tracking-widest font-mono text-white
                                                ${report.verdict === 'DOĞRULANDI' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                                                {report.verdict}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="md:w-3/5 flex flex-col justify-between py-1">
                                        <div>
                                            <span className="text-[9px] font-bold text-[#D97706] uppercase tracking-widest mb-3 block font-mono">
                                                {report.category} // {report.source}
                                            </span>
                                            <h3 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-4 leading-tight" style={{ fontFamily: 'Georgia, serif' }}>
                                                {report.title}
                                            </h3>
                                            <p className="text-sm text-slate-500 leading-relaxed italic mb-4 border-l-2 border-slate-100 pl-5">
                                                {report.excerpt}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between pt-5 border-t border-slate-100">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">{report.date}</span>
                                            <Link href="/verify" className="flex items-center gap-1.5 text-[9px] font-bold text-[#0F172A] uppercase tracking-widest hover:text-[#D97706] transition-colors">
                                                Detaylı İncele <ArrowRight className="w-3 h-3" />
                                            </Link>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Sidebar */}
                        <div className="md:col-span-4">
                            <div className="sticky top-28 bg-[#0F172A] text-white p-8 shadow-2xl">
                                <div className="w-5 h-px bg-[#D97706] mb-5" />
                                <h3 className="text-xl font-bold italic text-white mb-6 leading-tight" style={{ fontFamily: 'Georgia, serif' }}>
                                    Canlı Analiz Akışı
                                </h3>
                                <div className="space-y-3 font-mono text-[11px]">
                                    <div className="flex items-center gap-3 pb-3 border-b border-white/10">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#D97706] animate-pulse flex-shrink-0" />
                                        <span className="font-bold text-white/50 uppercase tracking-widest text-[9px]">Sistem Aktif</span>
                                    </div>
                                    {[
                                        { time: '10:42', tag: 'INPUT',   text: 'Kaynak doğrulanıyor: AP',   c: 'text-white/60' },
                                        { time: '10:43', tag: 'SCAN',    text: 'Çapraz kontrol: 847 rapor', c: 'text-amber-400' },
                                        { time: '10:44', tag: 'NLI',     text: 'Nöral analiz tamamlandı',   c: 'text-sky-400' },
                                        { time: '10:45', tag: 'VERDICT', text: 'Doğrulandı — %100 tutarlı', c: 'text-emerald-400' },
                                    ].map((l, i) => (
                                        <motion.div key={i}
                                            initial={{ opacity:0, x:-6 }} whileInView={{ opacity:1, x:0 }}
                                            viewport={{ once:true }} transition={{ delay:i*0.1 }}
                                            className="flex gap-3 p-2.5 bg-white/[0.03] border-l border-[#D97706]/25">
                                            <span className="text-white/20 flex-shrink-0">[{l.time}]</span>
                                            <span className={`font-bold uppercase tracking-wider flex-shrink-0 ${l.c}`}>[{l.tag}]</span>
                                            <span className="text-white/50">{l.text}</span>
                                        </motion.div>
                                    ))}
                                </div>
                                <p className="text-[7px] font-bold text-white/15 uppercase tracking-[0.4em] mt-7 font-mono">
                                    FactCheck_Alpha_Engine_v14
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════
                FOOTER
            ══════════════════════════════════════ */}
            <footer className="bg-white pt-14 pb-10 border-t border-slate-100">
                <div className="max-w-7xl mx-auto px-6 md:px-14 flex flex-col md:flex-row justify-between items-center gap-8 text-[9px] font-bold text-slate-400 uppercase tracking-[0.4em] font-mono">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="w-4 h-4 text-[#0F172A]" />
                        <span>© 2026 FactCheck Intelligence Unit</span>
                    </div>
                    <div className="flex gap-8">
                        <Link href="/verify" className="hover:text-[#D97706] transition-colors">Verification_Lab</Link>
                        <Link href="/explore" className="hover:text-[#D97706] transition-colors">Global_Archive</Link>
                    </div>
                    <span>Build: v14.0.2_Stable</span>
                </div>
            </footer>
        </main>
    )
}
