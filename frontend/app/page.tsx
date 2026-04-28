'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, ArrowRight, Search, Activity, Globe, Database, Cpu, X, Clock, MapPin, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { getGlobalTrending, getSystemTrendingChecks } from '../utils/supabase-helpers'
import SourcesShowcase from '../components/SourcesShowcase'
import Newsletter from '../components/Newsletter'
import Footer from '../components/Footer'

const HeroScene = dynamic(() => import('../components/HeroScene'), { ssr: false })

function ActivityStrip() {
    const [trending, setTrending] = useState<any[]>([])
    const [activeRow, setActiveRow] = useState(0)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
        fetchTrending()
        const id = setInterval(() => setActiveRow(r => (r + 1) % (trending.length || 1)), 4000)
        return () => clearInterval(id)
    }, [trending.length])

    const fetchTrending = async () => {
        const { data } = await getGlobalTrending(10)
        if (data) setTrending(data)
    }

    const rows = trending.length > 0 ? trending : [
        { verdict: 'STABLE', title: 'Sistem veri senkronizasyonu aktif...', sources: { name: 'SYSTEM' } }
    ]

    return (
        <div className="w-full border-t border-white/5 bg-[#050a06]/90 backdrop-blur-3xl py-3.5 relative overflow-hidden shadow-[0_-15px_50px_rgba(0,0,0,0.5)]">
            <div className="px-8 md:px-16 xl:px-28 flex items-center justify-between gap-10">
                <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_10px_#10b981]" />
                    <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.4em] font-mono leading-none">SİSTEM_AKIŞI</span>
                </div>

                <div className="flex-1 overflow-hidden h-4 relative">
                    <AnimatePresence mode="wait">
                        <motion.div key={activeRow} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
                            transition={{ duration: 0.6 }} className="flex items-center gap-6"
                        >
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest font-mono border ${rows[activeRow].verdict === 'DOĞRULANDI' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-white/5 text-[#10b981] border-white/10'}`}>
                                {rows[activeRow].verdict || 'ANALİZ'}
                            </span>
                            <span className="text-[11px] text-white/70 font-bold truncate tracking-tight">
                                "{rows[activeRow].title}"
                            </span>
                        </motion.div>
                    </AnimatePresence>
                </div>
                
                <div className="hidden md:flex items-center gap-4 text-white/20 font-mono text-[9px] flex-shrink-0 uppercase tracking-widest font-bold">
                    <span>AKTİF DÜĞÜM: TR-01</span>
                    <div className="w-px h-3 bg-white/5" />
                    <Activity className="w-4 h-4 text-[#10b981] animate-pulse" />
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
        const fetchTrending = async () => {
            const checksRes = await getSystemTrendingChecks(8)
            if (checksRes.data) setTrendingChecks(checksRes.data)
            const newsRes = await getGlobalTrending(10)
            if (newsRes.data) setLatestNews(newsRes.data)
        }
        fetchTrending()

        const handleGlobeClick = (e: any) => {
            setSelectedCity(e.detail.city)
        }
        window.addEventListener('globeCityClick', handleGlobeClick)
        return () => window.removeEventListener('globeCityClick', handleGlobeClick)
    }, [])

    const handleSearch = () => {
        if (inputValue.trim()) window.location.href = `/verify?text=${encodeURIComponent(inputValue)}`
    }

    if (!mounted) return <div className="min-h-screen bg-[#050a06]" />

    return (
        <main className="relative overflow-x-hidden selection:bg-[#10b981]/40 bg-[#050a06] text-white">
            {/* EMERALD SPACE BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-[#050a06]" />
            <div className="fixed inset-0 z-0 opacity-40" style={{
                background: 'radial-gradient(circle at 15% 50%, rgba(16, 185, 129, 0.08), transparent 50%), radial-gradient(circle at 85% 30%, rgba(5, 10, 6, 1), transparent 50%)',
                filter: 'blur(80px)'
            }} />
            
            <section className="relative h-screen min-h-[850px] flex flex-col z-10 border-b border-white/5">
                <div className="absolute inset-0 z-0"><HeroScene /></div>
                
                {/* Tactical Grid Overlay */}
                <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" 
                  style={{ 
                    backgroundImage: 'linear-gradient(rgba(16,185,129,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.2) 1px, transparent 1px)', 
                    backgroundSize: '60px 60px' 
                  }} 
                />

                <div className="relative z-20 flex flex-col h-full pointer-events-none">
                    <div className="h-[88px] flex-shrink-0" />
                    <div className="flex-1 flex flex-col justify-center px-8 md:px-16 xl:px-28 max-w-[1100px] pointer-events-auto">
                        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1 }}>
                            
                            <div className="flex items-center gap-4 mb-8">
                                <div className="px-3 py-1 bg-white/5 rounded-lg shadow-2xl border border-white/10 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_8px_#10b981]" />
                                    <span className="text-[9px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono">FactCheck-AI // AKTİF</span>
                                </div>
                                <div className="h-px w-12 bg-white/10" />
                                <span className="text-[9px] font-black text-white/30 uppercase tracking-[0.2em] font-mono">Düğüm: TR-01-ISTANBUL</span>
                            </div>

                            <h1 className="font-black leading-[1] tracking-tighter text-white mb-8" style={{ fontSize: 'clamp(3rem, 6vw, 5.5rem)' }}>
                                Haberlerin Ötesindeki <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic inline-block">Kanıtları Keşfedin.</span>
                            </h1>
                            
                            <p className="text-white/60 font-medium text-lg md:text-xl max-w-2xl mb-12 leading-relaxed">
                                Dijital dezenformasyonu saniyeler içinde süzgeçten geçiren, küresel veri düğümleriyle entegre 
                                ileri seviye yapay zeka doğrulama sistemi.
                            </p>

                            {/* EMERALD SEARCH TERMINAL */}
                            <div className="relative max-w-[750px] group">
                                <div className="absolute -top-3 -left-3 w-6 h-6 border-t-2 border-l-2 border-[#10b981]/20 rounded-tl-xl transition-all group-focus-within:border-[#10b981]" />
                                <div className="absolute -bottom-3 -right-3 w-6 h-6 border-b-2 border-r-2 border-[#10b981]/20 rounded-br-xl transition-all group-focus-within:border-[#10b981]" />

                                <div className="flex items-stretch bg-white/[0.01] backdrop-blur-3xl border border-white/5 shadow-[0_40px_100px_rgba(0,0,0,0.8)] rounded-[2rem] overflow-hidden transition-all duration-500 group-focus-within:bg-white/[0.03] group-focus-within:border-[#10b981]/40">
                                    <div className="flex-1 flex items-center pl-8">
                                        <Search className="w-6 h-6 text-[#10b981] mr-4 opacity-50" />
                                        <input
                                            type="text"
                                            value={inputValue}
                                            onChange={e => setInputValue(e.target.value)}
                                            onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                            placeholder="Analiz edilecek iddiayı buraya bırakın..."
                                            className="w-full bg-transparent py-7 text-lg text-white placeholder:text-white/10 outline-none font-bold"
                                        />
                                    </div>
                                    <div className="p-2 flex items-center">
                                        <button 
                                            onClick={handleSearch} 
                                            className="h-full px-12 rounded-[1.5rem] bg-[#10b981] hover:bg-[#059669] transition-all font-black uppercase text-[11px] tracking-[0.3em] text-[#050a06] shadow-xl flex items-center gap-3 active:scale-95"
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

            {/* DOĞRULAMA RAPORU POPUP (GLOBE INTERACTION) */}
            <AnimatePresence>
                {selectedCity && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 pointer-events-none">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="w-full max-w-[500px] bg-[#080c08]/95 backdrop-blur-3xl border border-white/5 rounded-[32px] shadow-[0_32px_100px_rgba(0,0,0,0.9)] pointer-events-auto overflow-hidden text-white"
                        >
                            <div className="bg-white/5 p-6 flex justify-between items-center border-b border-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em] font-mono">Analiz Raporu</span>
                                </div>
                                <button onClick={() => setSelectedCity(null)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:bg-white/10 transition-colors"><X className="w-5 h-5" /></button>
                            </div>
                            <div className="p-8">
                                <div className="flex items-center gap-2 text-[11px] font-black text-[#10b981] uppercase tracking-widest mb-4"><MapPin className="w-3.5 h-3.5" />{selectedCity.name}, {selectedCity.country}</div>
                                <h3 className="text-2xl font-bold text-white mb-6 leading-tight">{selectedCity.claim}</h3>
                                <div className="grid grid-cols-2 gap-4 mb-8">
                                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                        <span className="text-[9px] font-black text-white/40 uppercase tracking-widest block mb-1 font-mono">DURUM</span>
                                        <div className={`text-[12px] font-black ${selectedCity.verdict === 'DOĞRULANDI' ? 'text-emerald-400' : selectedCity.verdict === 'YANILTICI' ? 'text-rose-400' : 'text-amber-400'}`}>{selectedCity.verdict}</div>
                                    </div>
                                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                        <span className="text-[9px] font-black text-white/40 uppercase tracking-widest block mb-1 font-mono">KAYNAK</span>
                                        <div className="text-[12px] font-black text-white/80">{selectedCity.source}</div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-white/30 font-mono uppercase"><Clock className="w-3.5 h-3.5" />{selectedCity.time}</div>
                                    <Link href={`/verify?text=${encodeURIComponent(selectedCity.claim)}`} className="text-[11px] font-black text-[#10b981] uppercase tracking-widest flex items-center gap-2 hover:text-white transition-colors">DETAYLI ANALİZ <ArrowRight className="w-4 h-4" /></Link>
                                </div>
                            </div>
                        </motion.div>
                        <div className="absolute inset-0 z-[-1] pointer-events-auto bg-black/60 backdrop-blur-sm" onClick={() => setSelectedCity(null)} />
                    </div>
                )}
            </AnimatePresence>

            {/* EMERALD CONTENT SECTIONS */}
            <section className="py-24 bg-[#050a06] relative z-20 border-b border-white/5">
                <div className="max-w-[1400px] mx-auto px-6 md:px-12">
                    <div className="flex items-center gap-4 mb-12">
                        <div className="h-px flex-1 bg-white/5" />
                        <h2 className="text-[11px] font-black text-[#10b981] uppercase tracking-[0.5em] font-mono whitespace-nowrap opacity-40">GÜNCEL DOĞRULAMALAR // REPORTS</h2>
                        <div className="h-px flex-1 bg-white/5" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-5">
                            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} className="group bg-white/[0.01] border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl hover:bg-white/[0.02] transition-all duration-700">
                                <div className="aspect-[16/10] bg-black relative overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#050a06] via-transparent to-transparent z-10" />
                                    <div className="absolute top-6 left-6 z-20 px-3 py-1 bg-[#10b981] text-[#050a06] text-[9px] font-black uppercase tracking-widest rounded-full shadow-lg">AI ANALİZİ</div>
                                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072')] bg-cover bg-center group-hover:scale-110 transition-transform duration-1000 opacity-30" />
                                </div>
                                <div className="p-10">
                                    <h3 className="text-3xl font-bold text-white leading-tight mb-6 group-hover:text-[#10b981] transition-colors line-clamp-2">
                                        {latestNews[0]?.title || "Yapay Zeka Destekli Doğrulama Ağı TR-01 Aktif"}
                                    </h3>
                                    <p className="text-white/50 text-sm leading-relaxed mb-8 line-clamp-3">
                                        Sistemimiz, son 24 saat içinde yayılan iddiaları 12 milyondan fazla doğrulanmış veri noktasıyla karşılaştırarak analiz ediyor.
                                    </p>
                                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden flex">
                                        <div className="h-full bg-emerald-500 shadow-[0_0_10px_#10b981]" style={{ width: '75%' }} />
                                        <div className="h-full bg-[#10b981]/40" style={{ width: '25%' }} />
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        <div className="lg:col-span-4 space-y-6">
                            <h4 className="px-2 text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-4 font-mono">SON ANALİZLER</h4>
                            {latestNews.slice(1, 5).map((news, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="flex gap-6 p-5 rounded-3xl hover:bg-white/[0.02] transition-all cursor-pointer border border-transparent hover:border-white/5 group">
                                    <div className="w-16 h-16 bg-white/5 rounded-2xl flex-shrink-0 flex items-center justify-center border border-white/5 group-hover:border-[#10b981]/30 transition-colors">
                                        <Globe className="w-6 h-6 text-[#10b981] opacity-20 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                    <div className="flex flex-col justify-center">
                                        <span className="text-[9px] font-black text-[#10b981] uppercase tracking-widest mb-1.5">{news.category || 'GENEL'}</span>
                                        <h5 className="text-[13px] font-bold text-white/80 leading-snug line-clamp-2 group-hover:text-white transition-colors">{news.title}</h5>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        <div className="lg:col-span-3 space-y-6">
                            <div className="bg-white/[0.01] border border-white/5 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity"><Cpu className="w-20 h-20 -rotate-12 translate-x-6 -translate-y-6" /></div>
                                <h4 className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.3em] mb-8 font-mono">SİSTEM ANALİTİĞİ</h4>
                                <div className="space-y-6 relative z-10">
                                    <div>
                                        <div className="flex justify-between items-end mb-2">
                                            <span className="text-[11px] font-bold text-white/30 uppercase tracking-widest">Aktif Node'lar</span>
                                            <span className="text-xl font-black font-mono text-[#10b981]">1,428</span>
                                        </div>
                                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                            <motion.div initial={{ width: 0 }} whileInView={{ width: '88%' }} className="h-full bg-gradient-to-r from-[#10b981] to-[#34d399]" />
                                        </div>
                                    </div>
                                    <div className="pt-6 border-t border-white/5 space-y-4">
                                        <div className="flex items-center gap-3 text-[10px] font-bold text-white/50">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                                            API: STABİL
                                        </div>
                                        <div className="flex items-center gap-3 text-[10px] font-bold text-white/50">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                                            ANALİZ: AKTİF
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* DARK MODE TRENDING SECTION */}
            <section className="py-32 bg-[#050a06] relative z-20">
                <div className="max-w-[1400px] mx-auto px-6 md:px-12">
                    <div className="flex justify-between items-end mb-20">
                        <div>
                            <span className="text-[11px] font-black text-[#10b981] uppercase tracking-[0.4em] mb-4 block font-mono">DOĞRULAMA MERKEZİ</span>
                            <h3 className="text-4xl md:text-5xl font-bold text-white tracking-tight italic">Trend Analizler.</h3>
                        </div>
                        <Link href="/explore" className="group flex items-center gap-3 text-[11px] font-black uppercase tracking-widest text-[#10b981] hover:text-white transition-all font-mono">
                            TÜMÜNÜ İNCELE <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {trendingChecks.map((check, i) => (
                            <Link key={i} href={`/verify?text=${encodeURIComponent(check.claim)}`} className="group bg-white/[0.01] border border-white/5 p-10 rounded-[2.5rem] hover:bg-white/[0.02] hover:border-[#10b981]/30 hover:shadow-[0_20px_60px_rgba(0,0,0,0.8)] transition-all duration-500 flex flex-col h-[380px]">
                                <span className="text-[9px] font-black text-[#10b981] uppercase tracking-widest mb-6 block font-mono">{check.verdict}</span>
                                <h4 className="text-xl font-bold text-white/90 mb-auto group-hover:text-white transition-colors">{check.claim}</h4>
                                <div className="pt-8 mt-8 border-t border-white/5">
                                    <div className="flex justify-between items-center text-[10px] font-black uppercase mb-3">
                                        <span className="text-white/20 tracking-widest">GÜVEN SKORU</span>
                                        <span className="text-[#10b981] font-mono">{check.fact_score?.toFixed(0)}%</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-[#10b981] to-[#34d399]" style={{width:`${check.fact_score}%`}}/>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
            
            <SourcesShowcase />
            <Newsletter />
            <Footer />
        </main>
    )
}
