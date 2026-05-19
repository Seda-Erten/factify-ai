'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, ArrowRight, Search, Activity, Globe, Database, Cpu, X, Clock, MapPin, Loader2, TrendingUp, AlertTriangle, Fingerprint, Zap } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { getGlobalTrending, getSystemTrendingChecks, getGlobalStats, getUserAnalyses, getPopularInteractions, getGlobalTrends, getGlobeNewsPoints } from '../utils/supabase-helpers'
import SourcesShowcase from '../components/SourcesShowcase'
import NewsCard from '../components/NewsCard'

const HeroScene = dynamic(() => import('../components/HeroScene'), { ssr: false })

function ActivityStrip() {
    const [trending, setTrending] = useState<any[]>([])

    useEffect(() => {
        fetchTrending()
    }, [])

    const fetchTrending = async () => {
        const { data } = await getGlobalTrending(10)
        if (data && data.length > 0) setTrending(data)
    }

    // Fallback items if DB is empty
    const items = trending.length > 0 ? trending : [
        { title: 'Yapay zeka haberleri doğrulama sistemleri küresel ölçekte yaygınlaşıyor', published_at: new Date().toISOString() },
        { title: 'Sosyal medyada yanlış bilgi yayılma hızı artıyor, uzmanlar uyarıyor', published_at: new Date().toISOString() },
        { title: 'Factify AI platformu 1 milyonuncu doğrulama sorgusunu işledi', published_at: new Date().toISOString() },
        { title: 'Dezenformasyon ile mücadelede yapay zeka modelleri ön plana çıkıyor', published_at: new Date().toISOString() },
        { title: 'Küresel haber ağları gerçek zamanlı doğrulama altyapısına geçiyor', published_at: new Date().toISOString() },
    ]

    // Duplicate for seamless infinite loop
    const doubled = [...items, ...items]

    return (
        <div className="w-full border-t border-white/5 bg-[#050a06]/90 backdrop-blur-3xl py-3.5 relative overflow-hidden shadow-[0_-15px_50px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-0">
                {/* Static label */}
                <div className="flex items-center gap-3 flex-shrink-0 px-6 border-r border-white/5 mr-6">
                    <span className="w-2 h-2 rounded-full bg-[#10b981] shadow-[0_0_10px_#10b981] animate-pulse" />
                    <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.4em] font-mono leading-none whitespace-nowrap">CANLI VERİ AKIŞI</span>
                </div>
                {/* Scrolling content */}
                <div className="flex-1 overflow-hidden">
                    <div className="flex gap-10 whitespace-nowrap animate-marquee">
                        {doubled.map((t, i) => (
                            <div key={i} className="flex items-center gap-3 flex-shrink-0">
                                <span className="text-[9px] font-mono text-white/20">[{new Date(t.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]</span>
                                <span className="text-[11px] font-medium text-white/50 tracking-tight">{t.title}</span>
                                <span className="text-[10px] font-black text-[#10b981]/30 mx-2">//</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function Home() {
    const { user } = useAuth()
    const [mounted, setMounted] = useState(false)
    const [inputValue, setInputValue] = useState('')
    const [trendingChecks, setTrendingChecks] = useState<any[]>([])
    const [latestNews, setLatestNews] = useState<any[]>([])
    const [selectedCity, setSelectedCity] = useState<any>(null)
    const [stats, setStats] = useState<any>(null)
    const [userAnalyses, setUserAnalyses] = useState<any[]>([])
    const [popularInteractions, setPopularInteractions] = useState<any[]>([])
    const [trendAnalyses, setTrendAnalyses] = useState<any[]>([])
    const [globePoints, setGlobePoints] = useState<any[]>([])

    useEffect(() => {
        setMounted(true)
        const fetchData = async () => {
            const checksRes = await getSystemTrendingChecks(8, user?.id)
            if (checksRes.data) setTrendingChecks(checksRes.data)
            const newsRes = await getGlobalTrending(12, user?.id)
            if (newsRes.data) setLatestNews(newsRes.data)
            const statsRes = await getGlobalStats()
            if (statsRes) setStats(statsRes)
            if (user?.id) {
                const uaRes = await getUserAnalyses(user.id)
                if (uaRes.data) setUserAnalyses(uaRes.data)
            }
            const popRes = await getPopularInteractions(8, user?.id)
            if (popRes.data) setPopularInteractions(popRes.data)
            const trendRes = await getGlobalTrends(8, user?.id)
            if (trendRes.data) setTrendAnalyses(trendRes.data)
            try {
                const pointsRes = await getGlobeNewsPoints()
                if (pointsRes && pointsRes.length > 0) setGlobePoints(pointsRes)
            } catch (err) {
                console.error("Globe points error:", err)
            }
        }
        fetchData()

        const handleGlobeClick = (e: any) => setSelectedCity(e.detail.city)
        window.addEventListener('globeCityClick', handleGlobeClick)
        return () => window.removeEventListener('globeCityClick', handleGlobeClick)
    }, [user])

    const handleSearch = () => {
        if (inputValue.trim()) window.location.href = `/verify?text=${encodeURIComponent(inputValue)}`
    }

    if (!mounted) return <div className="min-h-screen bg-[#050a06]" />

    return (
        <main className="relative overflow-x-hidden selection:bg-[#10b981]/40 bg-[#020402] text-white">
            {/* EMERALD SPACE BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-[#050a06]" />
            <div className="fixed inset-0 z-0 opacity-40" style={{
                background: 'radial-gradient(circle at 15% 50%, rgba(16, 185, 129, 0.08), transparent 50%), radial-gradient(circle at 85% 30%, rgba(5, 10, 6, 1), transparent 50%)',
                filter: 'blur(80px)'
            }} />

            <section className="relative h-screen min-h-[720px] flex flex-col z-10 border-b border-white/5">
                <div className="absolute inset-0 z-0"><HeroScene cities={globePoints.length > 0 ? globePoints : undefined} /></div>

                {/* Tactical Grid Overlay */}
                <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage: 'linear-gradient(rgba(16,185,129,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.2) 1px, transparent 1px)',
                        backgroundSize: '60px 60px'
                    }}
                />

                <div className="relative z-20 flex flex-col h-full pointer-events-none">
                    <div className="h-[60px] md:h-[48px] flex-shrink-0" />
                    <div className="flex-1 flex flex-col justify-center px-6 md:px-16 xl:px-28 max-w-[1100px] pointer-events-auto pb-10 md:pb-0">
                        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1 }}>

                            <div className="flex items-center gap-4 mb-6">
                                <div className="px-3 py-1 bg-white/5 rounded-lg shadow-2xl border border-white/10 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] shadow-[0_0_8px_#10b981]" />
                                    <span className="text-[9px] font-black text-[#10b981] tracking-[0.3em] font-mono">FACTIFY AI DOĞRULAMA SİSTEMİ</span>
                                </div>
                            </div>

                            <h1 className="font-black leading-[1.1] tracking-tighter text-white mb-6 text-center md:text-left" style={{ fontSize: 'clamp(1.8rem, 4.5vw, 3.0rem)' }}>
                                Merak Ettiğiniz Haberlerin Doğruluğunu <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic inline-block">Teyit Edin.</span>
                            </h1>

                            <p className="text-white/60 font-medium text-base md:text-base max-w-2xl mb-8 leading-relaxed text-center md:text-left">
                                Dijital dezenformasyonu saniyeler içinde süzgeçten geçiren, küresel veri düğümleriyle entegre
                                ileri seviye yapay zeka doğrulama sistemi.
                            </p>

                            {/* PREMIUM SEARCH TERMINAL */}
                            <div className="relative max-w-[750px] group mt-8 md:mt-12">
                                {/* Ambient glow */}
                                <div className="absolute -inset-px rounded-[2rem] bg-gradient-to-r from-[#10b981]/0 via-[#10b981]/15 to-[#10b981]/0 opacity-0 group-focus-within:opacity-100 transition-opacity duration-700 blur-sm pointer-events-none" />

                                {/* Corner brackets */}
                                <div className="absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 border-[#10b981]/40 rounded-tl-[2rem] pointer-events-none z-10 group-focus-within:border-[#10b981] transition-colors duration-500" />
                                <div className="absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 border-[#10b981]/40 rounded-br-[2rem] pointer-events-none z-10 group-focus-within:border-[#10b981] transition-colors duration-500" />

                                <div className="relative bg-white/[0.02] backdrop-blur-3xl border border-white/[0.07] rounded-[2rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] group-focus-within:border-[#10b981]/30 transition-all duration-500">
                                    {/* Top scan line */}
                                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#10b981]/50 to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />

                                    <div className="flex flex-col md:flex-row items-stretch">
                                        <div className="flex-1 flex items-center pl-7 md:pl-9 pr-4 py-5 md:py-7">
                                            <Search className="w-5 h-5 text-[#10b981] mr-4 opacity-40 group-focus-within:opacity-80 transition-opacity flex-shrink-0" />
                                            <input
                                                type="text"
                                                value={inputValue}
                                                onChange={e => setInputValue(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                                placeholder="Analiz edilecek iddiayı girin veya haber linki (URL) yapıştırın..."
                                                className="w-full bg-transparent text-base md:text-lg text-white placeholder:text-white/[0.1] outline-none font-semibold leading-relaxed"
                                            />
                                        </div>
                                        <div className="p-3 flex items-center">
                                            <button
                                                onClick={handleSearch}
                                                className="w-full md:w-auto h-13 md:h-full px-8 md:px-10 rounded-xl md:rounded-[1.5rem] bg-[#10b981] hover:bg-[#0da06e] transition-all font-black uppercase text-[10px] tracking-[0.25em] text-[#050a06] shadow-[0_0_30px_rgba(16,185,129,0.25)] hover:shadow-[0_0_40px_rgba(16,185,129,0.45)] flex items-center justify-center gap-3 active:scale-95 py-4 md:py-0"
                                            >
                                                ANALİZ ET <ArrowRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Bottom status bar */}
                                    <div className="flex items-center gap-6 px-8 py-2.5 border-t border-white/[0.04]">
                                        <div className="flex items-center gap-2">
                                            <div className="w-1 h-1 rounded-full bg-[#10b981] shadow-[0_0_4px_#10b981]" />
                                            <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Sistem Aktif</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck className="w-2.5 h-2.5 text-white/15" />
                                            <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Güvenli Bağlantı</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Database className="w-2.5 h-2.5 text-white/15" />
                                            <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">
                                                {stats ? (stats.totalNews > 1000 ? (stats.totalNews / 1000).toFixed(1) + 'K' : stats.totalNews) : '...'} Veri
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </motion.div>
                    </div>
                    <ActivityStrip />
                </div>
            </section>

            {/* Live Streams Section */}
            <section className="relative z-10 py-16">
                <div className="px-6 md:px-16 xl:px-28 max-w-[1400px] mx-auto space-y-24">

                    {/* User Specific Analyses */}
                    {user && userAnalyses.length > 0 && (
                        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-[#10b981]/10 rounded-2xl border border-[#10b981]/20">
                                        <Activity className="w-5 h-5 text-[#10b981]" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Senin Analizlerin</h2>
                                        <p className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Son doğrulama geçmişin ve adli raporların</p>
                                    </div>
                                </div>
                                <Link href="/profile" className="text-[10px] font-black text-[#10b981] uppercase tracking-widest hover:underline">Tümünü Gör</Link>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {userAnalyses.map((item) => (
                                    <NewsCard key={item.id} item={item} variant="user" />
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Popular Interactions */}
                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                                    <TrendingUp className="w-5 h-5 text-amber-500" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Popüler Etkileşim</h2>
                                    <p className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Topluluk tarafından en çok incelenen içerikler</p>
                                </div>
                            </div>
                            <Link href="/explore" className="text-[10px] font-black text-amber-500 uppercase tracking-widest hover:underline">Keşfet</Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {popularInteractions.length > 0 ? (
                                popularInteractions.map((item) => (
                                    <NewsCard key={item.id} item={item} variant="popular" />
                                ))
                            ) : (
                                [1, 2, 3, 4].map(i => <div key={i} className="h-64 bg-white/5 rounded-3xl animate-pulse" />)
                            )}
                        </div>
                    </motion.div>

                    {/* Global Trends */}
                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                                    <Globe className="w-5 h-5 text-blue-500" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Trend Analizler</h2>
                                    <p className="text-[10px] font-mono text-white/30 uppercase tracking-[0.2em]">Küresel veri düğümlerinden gelen son haberler</p>
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {trendAnalyses.length > 0 ? (
                                trendAnalyses.map((item) => (
                                    <NewsCard key={item.id} item={item} variant="trend" />
                                ))
                            ) : (
                                [1, 2, 3, 4].map(i => <div key={i} className="h-64 bg-white/5 rounded-3xl animate-pulse" />)
                            )}
                        </div>
                    </motion.div>

                </div>
            </section>


            {/* GLOBE INTERACTION POPUP */}
            <AnimatePresence>
                {selectedCity && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 30 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="w-full max-w-[550px] bg-[#0a110b]/95 backdrop-blur-3xl border border-emerald-500/20 rounded-[40px] shadow-[0_50px_150px_rgba(0,0,0,1)] z-10 overflow-hidden"
                        >
                            <div className="p-10">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="px-4 py-1.5 bg-[#10b981]/10 rounded-full border border-[#10b981]/20 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                                        <span className="text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono">GLOBAL RAPOR</span>
                                    </div>
                                    <button onClick={() => setSelectedCity(null)} className="p-2 text-white/30 hover:text-white transition-colors"><X className="w-6 h-6" /></button>
                                </div>

                                <div className="flex items-center gap-3 text-[12px] font-black text-white/40 uppercase tracking-widest mb-4 font-mono">
                                    <MapPin className="w-4 h-4 text-[#10b981]" /> {selectedCity.name}, {selectedCity.country}
                                </div>

                                <h3 className="text-3xl font-black text-white mb-8 leading-[1.2]">{selectedCity.claim}</h3>

                                <div className="grid grid-cols-2 gap-4 mb-10">
                                    <div className="bg-white/[0.03] p-6 rounded-3xl border border-white/5">
                                        <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] block mb-2 font-mono">GÜVENLİK DURUMU</span>
                                        <div className={`text-lg font-black tracking-tighter ${selectedCity.verdict === 'DOĞRULANDI' ? 'text-emerald-400' : selectedCity.verdict === 'YANILTICI' ? 'text-rose-400' : 'text-amber-400'}`}>
                                            {selectedCity.verdict}
                                        </div>
                                    </div>
                                    <div className="bg-white/[0.03] p-6 rounded-3xl border border-white/5">
                                        <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] block mb-2 font-mono">KAYNAK ODAĞI</span>
                                        <div className="text-lg font-black text-white/80 tracking-tighter">{selectedCity.source}</div>
                                    </div>
                                </div>

                                <Link
                                    href={`/verify?text=${encodeURIComponent(selectedCity.claim)}`}
                                    className="w-full py-6 bg-[#10b981] text-black rounded-[2rem] font-black uppercase text-[12px] tracking-[0.4em] flex items-center justify-center gap-4 hover:bg-[#0da06e] transition-all hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    TAM RAPORU İNCELE <ArrowRight className="w-5 h-5" />
                                </Link>
                            </div>
                        </motion.div>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setSelectedCity(null)} />
                    </div>
                )}
            </AnimatePresence>



            {/* ANATOMY OF A VERIFICATION (TECHNICAL TRUTH) */}
            <section className="py-32 bg-[#020402] relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#0a1a14_0%,_transparent_70%)] opacity-50" />

                <div className="max-w-[1400px] mx-auto px-6 md:px-12 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                        <div>
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-12 h-12 bg-[#10b981]/10 rounded-2xl flex items-center justify-center border border-[#10b981]/20">
                                    <ShieldCheck className="w-6 h-6 text-[#10b981]" />
                                </div>
                                <span className="text-[12px] font-black text-[#10b981] uppercase tracking-[0.6em] font-mono">Verification Pipeline</span>
                            </div>

                            <h2 className="text-5xl md:text-6xl font-black text-white leading-[1.1] mb-8 tracking-tighter">
                                Bir Doğrulamanın <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-emerald-400">Teknik Anatomisi.</span>
                            </h2>

                            <p className="text-white/50 text-lg leading-relaxed mb-12 max-w-xl">
                                Factify AI, basit bir anahtar kelime araması yapmaz. Her iddia, yapay zeka tarafından 4 katmanlı derin bir analiz sürecinden geçirilir.
                            </p>

                            <div className="space-y-6">
                                {[
                                    { t: 'Vektörel Normalizasyon', d: 'İddia 1536 boyutlu bir matematiksel vektöre çevrilir.', i: Database },
                                    { t: 'Semantik Çapraz Sorgu', d: 'Haber kaynakları arasındaki mantıksal çelişkiler analiz edilir.', i: Activity },
                                    { t: 'Kaynak Otorite Analizi', d: 'Bilgiyi yayan kaynağın geçmiş güvenilirliği puanlanır.', i: ShieldCheck },
                                    { t: 'Neural Synthesis', d: 'Tüm kanıtlar LLM tarafından sentezlenip nihai karar üretilir.', i: Cpu }
                                ].map((step, i) => (
                                    <div key={i} className="flex gap-6 p-6 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-[#10b981]/5 transition-all group">
                                        <div className="w-12 h-12 rounded-2xl bg-[#050a06] border border-white/10 flex items-center justify-center group-hover:border-[#10b981]/40 transition-all">
                                            <step.i className="w-5 h-5 text-[#10b981]" />
                                        </div>
                                        <div>
                                            <h4 className="text-white font-bold mb-1">{step.t}</h4>
                                            <p className="text-white/40 text-[13px] leading-relaxed">{step.d}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Futuristic Verification Core */}
                        <div className="relative aspect-square flex items-center justify-center">
                            <div className="absolute inset-0 bg-[#10b981]/5 rounded-full blur-[120px] animate-pulse" />
                            <div className="relative w-full h-full border border-white/5 rounded-full flex items-center justify-center">
                                {/* Orbiting rings */}
                                <div className="absolute w-[80%] h-[80%] border border-[#10b981]/10 rounded-full animate-[spin_20s_linear_infinite]" />
                                <div className="absolute w-[60%] h-[60%] border border-[#10b981]/20 rounded-full animate-[spin_15s_linear_infinite_reverse] border-dashed" />

                                {/* Center Core */}
                                <div className="relative z-20 w-52 h-52 bg-[#050a06] rounded-full border border-[#10b981]/40 shadow-[0_0_80px_rgba(16,185,129,0.2)] flex flex-col items-center justify-center p-8 text-center">
                                    <Activity className="w-10 h-10 text-[#10b981] mb-4 animate-pulse" />
                                    <span className="text-[9px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono mb-2">ANALİZ MOTORU</span>
                                    <span className="text-white/40 text-[8px] uppercase tracking-widest leading-tight">Milyarlarca Parametre İle Denetleniyor</span>
                                </div>

                                {/* Feature Points */}
                                {[
                                    { n: 'Vektör Uzayı', d: '1536D', a: 0 },
                                    { n: 'NLI Analizi', d: 'Aktif', a: 90 },
                                    { n: 'Otorite Puanı', d: 'A+', a: 180 },
                                    { n: 'Bağlam Kontrolü', d: 'Tam', a: 270 }
                                ].map((pt, i) => (
                                    <div
                                        key={i}
                                        className="absolute w-2 h-2 bg-[#10b981] rounded-full shadow-[0_0_15px_#10b981]"
                                        style={{ transform: `rotate(${pt.a}deg) translate(220px)` }}
                                    >
                                        <div className="absolute top-4 left-0 -translate-x-1/2 whitespace-nowrap text-center">
                                            <div className="text-[10px] font-black text-white uppercase tracking-widest font-mono">{pt.n}</div>
                                            <div className="text-[8px] font-bold text-[#10b981] uppercase font-mono">{pt.d}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <SourcesShowcase />
        </main>
    )
}
