'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, ArrowRight, Search, Activity, Globe, Database, Cpu, X, Clock, MapPin, Loader2, TrendingUp, AlertTriangle, Fingerprint } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { getGlobalTrending, getSystemTrendingChecks } from '../utils/supabase-helpers'
import SourcesShowcase from '../components/SourcesShowcase'
import Newsletter from '../components/Newsletter'

const HeroScene = dynamic(() => import('../components/HeroScene'), { ssr: false })

function ActivityStrip() {
    const [trending, setTrending] = useState<any[]>([])
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
        fetchTrending()
    }, [])

    const fetchTrending = async () => {
        const { data } = await getGlobalTrending(10)
        if (data) setTrending(data)
    }

    return (
        <div className="w-full border-t border-white/5 bg-[#050a06]/90 backdrop-blur-3xl py-3.5 relative overflow-hidden shadow-[0_-15px_50px_rgba(0,0,0,0.5)]">
            <div className="px-8 md:px-16 xl:px-28 flex items-center justify-between gap-10">
                <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[#10b981] shadow-[0_0_10px_#10b981] animate-pulse" />
                    <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.4em] font-mono leading-none">CANLI VERİ AKIŞI</span>
                </div>
                <div className="flex-1 overflow-hidden">
                    <div className="flex gap-12 whitespace-nowrap animate-marquee">
                        {trending.map((t, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <span className="text-[10px] font-mono text-white/20">[{new Date(t.published_at).toLocaleTimeString()}]</span>
                                <span className="text-[11px] font-bold text-white/60 tracking-tight">{t.title}</span>
                                <span className="text-[10px] font-black text-[#10b981]/40">//</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function Home() {
    const [mounted, setMounted] = useState(false)
    const [inputValue, setInputValue] = useState('')
    const [trendingChecks, setTrendingChecks] = useState<any[]>([])
    const [latestNews, setLatestNews] = useState<any[]>([])
    const [selectedCity, setSelectedCity] = useState<any>(null)

    useEffect(() => {
        setMounted(true)
        const fetchData = async () => {
            const checksRes = await getSystemTrendingChecks(8)
            if (checksRes.data) setTrendingChecks(checksRes.data)
            const newsRes = await getGlobalTrending(12)
            if (newsRes.data) setLatestNews(newsRes.data)
        }
        fetchData()

        const handleGlobeClick = (e: any) => setSelectedCity(e.detail.city)
        window.addEventListener('globeCityClick', handleGlobeClick)
        return () => window.removeEventListener('globeCityClick', handleGlobeClick)
    }, [])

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
            
            <section className="relative h-[88vh] min-h-[720px] flex flex-col z-10 border-b border-white/5">
                <div className="absolute inset-0 z-0"><HeroScene /></div>
                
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
                                    <span className="text-[9px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono">FactCheck-AI // AKTİF</span>
                                </div>
                            </div>

                            <h1 className="font-black leading-[1.1] tracking-tighter text-white mb-6 text-center md:text-left" style={{ fontSize: 'clamp(2.0rem, 6vw, 3.8rem)' }}>
                                Haberlerin Ötesindeki <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic inline-block">Kanıtları Keşfedin.</span>
                            </h1>
                            
                            <p className="text-white/60 font-medium text-base md:text-base max-w-2xl mb-8 leading-relaxed text-center md:text-left">
                                Dijital dezenformasyonu saniyeler içinde süzgeçten geçiren, küresel veri düğümleriyle entegre 
                                ileri seviye yapay zeka doğrulama sistemi.
                            </p>

                            {/* EMERALD SEARCH TERMINAL */}
                            <div className="relative max-w-[750px] group">
                                <div className="absolute -top-3 -left-3 w-6 h-6 border-t-2 border-l-2 border-[#10b981]/20 rounded-tl-xl transition-all group-focus-within:border-[#10b981]" />
                                <div className="absolute -bottom-3 -right-3 w-6 h-6 border-b-2 border-r-2 border-[#10b981]/20 rounded-br-xl transition-all group-focus-within:border-[#10b981]" />

                                <div className="flex flex-col md:flex-row items-stretch bg-white/[0.01] backdrop-blur-3xl border border-white/5 shadow-[0_40px_100px_rgba(0,0,0,0.8)] rounded-[1.5rem] md:rounded-[2rem] overflow-hidden transition-all duration-500 group-focus-within:bg-white/[0.03] group-focus-within:border-[#10b981]/40">
                                    <div className="flex-1 flex items-center pl-6 md:pl-8">
                                        <Search className="w-5 h-5 md:w-6 md:h-6 text-[#10b981] mr-4 opacity-50" />
                                        <input
                                            type="text"
                                            value={inputValue}
                                            onChange={e => setInputValue(e.target.value)}
                                            onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                            placeholder="Analiz edilecek iddiayı buraya bırakın..."
                                            className="w-full bg-transparent py-5 md:py-7 text-base md:text-lg text-white placeholder:text-white/10 outline-none font-bold"
                                        />
                                    </div>
                                    <div className="p-2 flex items-center">
                                        <button 
                                            onClick={handleSearch} 
                                            className="w-full md:w-auto h-14 md:h-full px-8 md:px-12 rounded-xl md:rounded-[1.5rem] bg-[#10b981] hover:bg-[#059669] transition-all font-black uppercase text-[10px] md:text-[11px] tracking-[0.3em] text-[#050a06] shadow-xl flex items-center justify-center gap-3 active:scale-95"
                                        >
                                            ANALİZ ET <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="absolute -bottom-8 left-6 flex gap-6 text-[8px] font-black text-white/30 uppercase tracking-widest">
                                    <span className="flex items-center gap-1.5"><ShieldCheck className="w-3 h-3 text-emerald-500" /> GÜVENLİ BAĞLANTI</span>
                                    <span className="flex items-center gap-2"><Database className="w-3 h-3 text-[#10b981]" /> 12.4M DOĞRULANMIŞ VERİ</span>
                                </div>
                            </div>

                        </motion.div>
                    </div>
                    <ActivityStrip />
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

            {/* LATEST ANALYSES SECTION (COMPACT & BEAUTIFUL) */}
            <section className="py-24 bg-[#020402] relative z-20">
                <div className="max-w-[1400px] mx-auto px-6 md:px-12">
                    <div className="flex items-center gap-6 mb-16">
                        <div className="w-12 h-12 bg-[#10b981]/10 rounded-2xl flex items-center justify-center border border-[#10b981]/20">
                            <Activity className="w-6 h-6 text-[#10b981]" />
                        </div>
                        <div>
                            <span className="text-[11px] font-black text-[#10b981] uppercase tracking-[0.5em] font-mono opacity-60">SİSTEM ÇIKTILARI</span>
                            <h2 className="text-4xl font-black text-white tracking-tighter">Son Analizler.</h2>
                        </div>
                        <div className="h-px flex-1 bg-white/5 ml-8" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                        {/* FEATURED ANALYSIS */}
                        <div className="lg:col-span-7">
                            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} className="group relative bg-[#080c08]/50 border border-white/5 rounded-[3rem] overflow-hidden hover:border-[#10b981]/30 transition-all duration-700 h-full flex flex-col">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#10b981]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="aspect-[16/9] relative overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#080c08] via-transparent to-transparent z-10" />
                                    <div className="absolute top-8 left-8 z-20 px-5 py-2 bg-[#10b981] text-black text-[10px] font-black uppercase tracking-widest rounded-full shadow-[0_0_20px_rgba(16,185,129,0.4)]">ÖNE ÇIKAN ANALİZ</div>
                                    <img 
                                        src={latestNews[0]?.image_url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1200'} 
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 opacity-60 group-hover:opacity-100" 
                                        alt="Featured" 
                                    />
                                </div>
                                <div className="p-12 flex-1 flex flex-col">
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                                            <Globe className="w-5 h-5 text-[#10b981]" />
                                        </div>
                                        <span className="text-[11px] font-black text-white/40 uppercase tracking-widest font-mono">{latestNews[0]?.category || 'GENEL ANALİZ'}</span>
                                        <span className="w-1.5 h-1.5 rounded-full bg-white/10" />
                                        <span className="text-[11px] font-bold text-white/20 font-mono">{new Date().toLocaleDateString('tr-TR')}</span>
                                    </div>
                                    <h3 className="text-3xl md:text-4xl font-black text-white leading-[1.2] mb-8 group-hover:text-[#10b981] transition-colors">{latestNews[0]?.title}</h3>
                                    <div className="mt-auto flex items-center justify-between">
                                        <Link href={`/verify?text=${encodeURIComponent(latestNews[0]?.title || '')}`} className="flex items-center gap-4 text-[12px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono group/link">
                                            DETAYLI İSTİHBARAT <ArrowRight className="w-5 h-5 group-hover/link:translate-x-2 transition-transform" />
                                        </Link>
                                        <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                                            <ShieldCheck className="w-4 h-4 text-[#10b981]" />
                                            <span className="text-[10px] font-black text-white/60 uppercase font-mono">GÜVENLİ</span>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        {/* SECONDARY LIST */}
                        <div className="lg:col-span-5 space-y-6">
                            {latestNews.slice(1, 6).map((news, i) => (
                                <motion.div key={i} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="group flex gap-6 p-6 rounded-[2rem] bg-white/[0.01] border border-white/5 hover:border-[#10b981]/20 hover:bg-[#10b981]/5 transition-all cursor-pointer">
                                    <div className="w-20 h-20 bg-[#080c08] rounded-2xl flex-shrink-0 relative overflow-hidden border border-white/5 group-hover:border-[#10b981]/30 transition-all">
                                        <img src={news.image_url} className="w-full h-full object-cover opacity-40 group-hover:opacity-100 transition-opacity" />
                                        <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:opacity-0 transition-opacity">
                                            <Fingerprint className="w-8 h-8 text-[#10b981]" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col justify-center flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="text-[9px] font-black text-[#10b981] uppercase tracking-widest font-mono px-2 py-0.5 bg-[#10b981]/10 rounded-md border border-[#10b981]/20">{news.category || 'ANALİZ'}</span>
                                            <span className="text-[9px] font-bold text-white/20 font-mono">{new Date(news.published_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                        </div>
                                        <h5 className="text-[15px] font-bold text-white/80 leading-tight line-clamp-2 group-hover:text-white transition-colors">{news.title}</h5>
                                    </div>
                                    <div className="flex items-center self-center opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-500">
                                        <div className="w-10 h-10 rounded-full bg-[#10b981] flex items-center justify-center text-black shadow-[0_0_20px_rgba(16,185,129,0.5)]">
                                            <ArrowRight className="w-5 h-5" />
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* TRENDING SECTION (FIXED & HIGH-FIDELITY) */}
            <section className="py-24 bg-[#050a06] relative z-20 border-t border-white/5">
                <div className="max-w-[1400px] mx-auto px-6 md:px-12">
                    <div className="flex justify-between items-end mb-20">
                        <div className="flex items-center gap-8">
                            <div className="w-16 h-16 bg-[#10b981]/5 rounded-3xl flex items-center justify-center border border-[#10b981]/10">
                                <TrendingUp className="w-8 h-8 text-[#10b981]" />
                            </div>
                            <div>
                                <span className="text-[11px] font-black text-[#10b981] uppercase tracking-[0.4em] mb-3 block font-mono">POPÜLER ETKİLEŞİM</span>
                                <h3 className="text-5xl font-black text-white tracking-tight italic">Trend Analizler.</h3>
                            </div>
                        </div>
                        <Link href="/explore" className="group flex items-center gap-4 text-[12px] font-black uppercase tracking-[0.3em] text-[#10b981] hover:text-white transition-all font-mono pb-2 border-b border-[#10b981]/20">
                            TÜMÜNÜ İSTİHBARAT AĞINDA GÖR <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                        </Link>
                    </div>

                    <div className="flex overflow-x-auto pb-12 gap-8 no-scrollbar scroll-smooth snap-x snap-mandatory">
                        {latestNews.map((news, i) => (
                            <Link 
                                key={i} 
                                href={`/explore?id=${news.id}`} 
                                className="group relative flex-shrink-0 w-[300px] md:w-[360px] bg-[#080c08]/80 border border-white/5 rounded-[2.5rem] overflow-hidden hover:border-[#10b981]/40 hover:shadow-[0_40px_100px_rgba(0,0,0,1)] transition-all duration-700 flex flex-col h-[400px] snap-start"
                            >
                                {/* News Image Area */}
                                <div className="h-44 relative overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#080c08] via-transparent to-transparent z-10" />
                                    <img 
                                        src={news.image_url || 'https://images.unsplash.com/photo-1504711331083-9c895941bf81?q=80&w=800'} 
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 opacity-60 group-hover:opacity-100"
                                        alt="News"
                                    />
                                    
                                    {/* Category Badge */}
                                    <div className="absolute top-4 left-4 z-20">
                                        <div className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-[#10b981]/10 border border-[#10b981]/20 text-[#10b981] backdrop-blur-md">
                                            {news.category || 'GLOBAL'}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-7 flex-1 flex flex-col">
                                    {/* Source */}
                                    <div className="flex items-center gap-2 mb-4">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                                        <span className="text-[10px] font-black text-white/30 uppercase tracking-widest font-mono">
                                            {news.source_name || news.sources?.name || 'ANALİZ MERKEZİ'}
                                        </span>
                                    </div>

                                    {/* Real News Title */}
                                    <h4 className="text-lg md:text-xl font-bold text-white leading-tight mb-6 group-hover:text-[#10b981] transition-colors line-clamp-3">
                                        {news.title}
                                    </h4>

                                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-white/5">
                                        <div className="flex items-center gap-2">
                                            <Activity className="w-4 h-4 text-[#10b981] animate-pulse" />
                                            <span className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono">CANLI AKIŞ</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono group-hover:gap-5 transition-all">
                                            İNCELE <ArrowRight className="w-4 h-4" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
            
            <SourcesShowcase />
            <Newsletter />
        </main>
    )
}
