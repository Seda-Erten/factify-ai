'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, ArrowRight, Search, Activity, Globe, Database, Cpu, X, Clock, MapPin } from 'lucide-react'
import type { CityData } from '../components/HeroScene'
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
        { verdict: 'STABLE', title: 'Global intelligence network synchronized...', sources: { name: 'SYSTEM' } }
    ]

    return (
        <div className="w-full border-t border-white/10 bg-[#2D2D44]/95 backdrop-blur-2xl py-3.5 relative overflow-hidden shadow-[0_-15px_40px_rgb(0,0,0,0.08)]">
            <div className="px-8 md:px-16 xl:px-28 flex items-center justify-between gap-10">
                <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[#B59954] animate-pulse shadow-[0_0_12px_rgba(143,177,232,0.9)]" />
                    <span className="text-[10px] font-black text-[#B59954] uppercase tracking-[0.4em] font-mono leading-none">Ağ_Akışı</span>
                </div>

                <div className="flex-1 overflow-hidden h-4 relative">
                    <AnimatePresence mode="wait">
                        <motion.div key={activeRow} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
                            transition={{ duration: 0.6, ease: "circOut" }} className="flex items-center gap-6"
                        >
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest font-mono shadow-sm bg-white/10 border border-white/20 ${rows[activeRow].verdict === 'DOĞRULANDI' ? 'text-emerald-400' :
                                    rows[activeRow].verdict === 'YANILTICI' ? 'text-rose-400' : 'text-[#B59954]'
                                }`}>
                                {rows[activeRow].verdict || 'INTEL'}
                            </span>
                            <span className="text-[11px] text-white/90 font-medium truncate italic leading-none">
                                "{rows[activeRow].title}"
                            </span>
                            <span className="text-[9px] text-[#A5A5C0]/60 font-mono hidden lg:block uppercase tracking-widest">
                                NODE_{rows[activeRow].sources?.name || 'SYS'} // {mounted ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                            </span>
                        </motion.div>
                    </AnimatePresence>
                </div>

                <div className="hidden md:flex items-center gap-4 text-[#A5A5C0] font-mono text-[9px] flex-shrink-0 uppercase tracking-widest font-bold">
                    <span>Alpha 6.0.2</span>
                    <div className="w-px h-3 bg-white/20" />
                    <Activity className="w-4 h-4 text-[#B59954] animate-pulse" />
                </div>
            </div>
        </div>
    )
}

export default function Home() {
    const [mounted, setMounted] = useState(false)
    const [inputValue, setInputValue] = useState('')
    const [trendingChecks, setTrendingChecks] = useState<any[]>([])
    const [selectedCity, setSelectedCity] = useState<CityData | null>(null)

    useEffect(() => {
        setMounted(true)
        const fetchTrending = async () => {
            const checksRes = await getSystemTrendingChecks(4)
            if (checksRes.data) setTrendingChecks(checksRes.data)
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

    if (!mounted) return <div className="min-h-screen bg-[#FDFCFB]" />

    return (
        <main className="relative overflow-x-hidden selection:bg-[#D4B773]/50 selection:text-[#2C2C3E]">
            {/* ETHEREAL SKY MESH BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFDF0]/80 via-[#FDF0CA]/80 to-[#E8CE90]/80 opacity-60 pointer-events-none" />
            <div className="fixed inset-0 z-0" style={{
                background: 'radial-gradient(circle at 15% 50%, rgba(242, 213, 212, 0.4), transparent 50%), radial-gradient(circle at 85% 30%, rgba(143, 177, 232, 0.4), transparent 50%)',
                filter: 'blur(60px)'
            }} />

            {/* HERO SECTION */}
            <section className="relative h-screen min-h-[750px] flex flex-col z-10 border-b border-white/50">
                <div className="absolute inset-0 z-0"><HeroScene /></div>

                {/* Fade down to content area */}
                <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-white/60 via-transparent to-transparent" />

                <div className="relative z-20 flex flex-col h-full pointer-events-none">
                    <div className="h-[88px] flex-shrink-0" />
                    <div className="flex-1 flex flex-col justify-center px-8 md:px-16 xl:px-28 max-w-[950px] pointer-events-auto">
                        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                            <h1 className="font-bold leading-[1.05] tracking-tight text-[#2D2D44] mb-8 drop-shadow-sm" style={{ fontSize: 'clamp(2.5rem, 5vw, 4.5rem)' }}>
                                Haberleri <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4B773] to-[#B59954] italic pb-2 pr-2 inline-block">Yapay Zeka</span> ile<br />
                                Doğrulayın.
                            </h1>

                            <p className="text-[#5C5C7A] font-medium text-lg md:text-xl max-w-xl mb-12 leading-relaxed">
                                Bilgi kirliliğini durdurun. Her iddiayı anında küresel kaynaklarla çapraz analiz eden yenilikçi şeffaflık platformu.
                            </p>

                            <div className="flex items-stretch max-w-[650px] bg-white/70 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-full focus-within:border-[#D4B773] focus-within:ring-4 ring-[#D4B773]/30 transition-all p-1.5 group relative hover:bg-white/90">
                                <Search className="w-5 h-5 text-[#A5A5C0] group-focus-within:text-[#B59954] transition-colors self-center ml-6" />
                                <input
                                    type="text"
                                    value={inputValue}
                                    onChange={e => setInputValue(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                    placeholder="Doğrulanacak iddiayı veya metni girin..."
                                    className="flex-1 bg-transparent py-5 px-5 text-[15px] text-[#2C2C3E] placeholder:text-[#A5A5C0] outline-none font-bold"
                                />
                                <button onClick={handleSearch} className="px-10 rounded-full bg-gradient-to-r from-[#FDF0CA] to-[#B59954] hover:opacity-90 transition-opacity font-black uppercase text-[12px] tracking-widest text-[#2D2D44] shadow-md flex items-center gap-2">
                                    Sorgula <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </motion.div>
                    </div>
                    <ActivityStrip />
                </div>

                {/* INTEL REPORT POPUP */}
                <AnimatePresence>
                    {selectedCity && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 pointer-events-none">
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                className="w-full max-w-[500px] bg-white/80 backdrop-blur-3xl border border-[#FDF0CA] rounded-[32px] shadow-[0_32px_80px_rgba(0,0,0,0.15)] pointer-events-auto overflow-hidden"
                            >
                                {/* Header */}
                                <div className="bg-[#2D2D44] p-6 flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                        <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em] font-mono">İstihbarat Raporu</span>
                                    </div>
                                    <button 
                                        onClick={() => setSelectedCity(null)}
                                        className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Body */}
                                <div className="p-8">
                                    <div className="flex items-center gap-2 text-[11px] font-black text-[#B59954] uppercase tracking-widest mb-4">
                                        <MapPin className="w-3.5 h-3.5" />
                                        {selectedCity.name}, {selectedCity.country}
                                    </div>
                                    
                                    <h3 className="text-2xl font-bold text-[#2D2D44] mb-6 leading-tight">
                                        {selectedCity.claim}
                                    </h3>

                                    <div className="grid grid-cols-2 gap-4 mb-8">
                                        <div className="bg-[#FDF0CA]/30 p-4 rounded-2xl border border-[#FDF0CA]/50">
                                            <span className="text-[9px] font-black text-[#B59954] uppercase tracking-widest block mb-1 font-mono">Doğruluk Durumu</span>
                                            <div className={`text-[12px] font-black ${
                                                selectedCity.verdict === 'DOĞRULANDI' ? 'text-emerald-600' : 
                                                selectedCity.verdict === 'YANILTICI' ? 'text-rose-500' : 'text-amber-500'
                                            }`}>
                                                {selectedCity.verdict}
                                            </div>
                                        </div>
                                        <div className="bg-[#FDF0CA]/30 p-4 rounded-2xl border border-[#FDF0CA]/50">
                                            <span className="text-[9px] font-black text-[#B59954] uppercase tracking-widest block mb-1 font-mono">Kaynak Otorite</span>
                                            <div className="text-[12px] font-black text-[#2D2D44]">
                                                {selectedCity.source}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-6 border-t border-[#FDF0CA]">
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#A5A5C0] font-mono uppercase">
                                            <Clock className="w-3.5 h-3.5" />
                                            Analiz Zamanı: {selectedCity.time}
                                        </div>
                                        <Link 
                                            href={`/verify?text=${encodeURIComponent(selectedCity.claim)}`}
                                            className="text-[11px] font-black text-[#B59954] uppercase tracking-widest flex items-center gap-2 hover:translate-x-1 transition-transform"
                                        >
                                            Detaylı Analiz <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </div>
                            </motion.div>
                            
                            {/* Backdrop click to close */}
                            <div className="absolute inset-0 z-[-1] pointer-events-auto bg-black/5" onClick={() => setSelectedCity(null)} />
                        </div>
                    )}
                </AnimatePresence>
            </section>

            {/* CONTENT AREA */}
            <div className="relative z-20">
                <section className="relative py-32 border-b border-white/50 bg-white/30 backdrop-blur-sm">
                    <div className="max-w-7xl mx-auto px-6 md:px-14">
                        <div className="mb-20 text-center md:text-left">
                            <span className="text-[11px] font-black text-[#B59954] uppercase tracking-[0.3em] mb-4 block font-mono">Güncel Analizler</span>
                            <h2 className="text-4xl md:text-5xl font-bold text-[#2D2D44] tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>
                                En Son <span className="italic font-normal text-[#D4B773] mix-blend-multiply">Doğrulamalar.</span>
                            </h2>
                        </div>

                        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {trendingChecks.map((check, i) => (
                                <motion.div key={check.id || i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                                    className="group relative bg-white/70 backdrop-blur-xl border border-white shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:-translate-y-1 hover:border-[#FDF0CA]/50 rounded-3xl p-8 transition-all duration-300 flex flex-col justify-between h-[280px]">
                                    <div>
                                        <div className="flex justify-between items-start mb-6 font-mono text-[9px]">
                                            <span className={`font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-sm bg-white border border-white ${check.verdict === 'DOĞRULANDI' ? 'text-emerald-500' : 'text-rose-400'
                                                }`}>
                                                {check.verdict}
                                            </span>
                                            <span className="text-[#A5A5C0] font-bold">#{check.id}</span>
                                        </div>
                                        <h3 className="text-[17px] font-bold text-[#2D2D44] leading-snug mb-4 line-clamp-3 group-hover:text-[#B59954] transition-colors">{check.claim}</h3>
                                    </div>
                                    <div className="pt-4 border-t border-white/60">
                                        <div className="flex justify-between items-center mb-3">
                                            <span className="text-[10px] font-black text-[#A5A5C0] uppercase tracking-widest font-mono">Güven Skoru</span>
                                            <span className="text-sm font-black text-[#B59954]">%{check.fact_score?.toFixed(0)}</span>
                                        </div>
                                        <div className="w-full h-2 bg-white/60 rounded-full relative overflow-hidden border border-white/40">
                                            <motion.div initial={{ width: 0 }} whileInView={{ width: `${check.fact_score}%` }} transition={{ duration: 1.5 }} className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#FDF0CA] to-[#B59954]" />
                                        </div>
                                    </div>
                                    <Link href={`/verify?text=${encodeURIComponent(check.claim)}`} className="absolute inset-0 z-10" />
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                <SourcesShowcase />
                <Newsletter />
                <Footer />
            </div>
        </main>
    )
}
