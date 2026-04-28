'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    CheckCircle2, XCircle, AlertTriangle, Search, 
    Filter, Activity, Cpu, ArrowRight, TrendingUp, Sparkles,
    Compass, PlayCircle, Share2, MessageSquare, Heart, Database, Share,
    Layers, Layout, Globe, ShieldCheck
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getExploreNews, getCategoryPlaceholder, trackInteraction } from '../../utils/supabase-helpers'

export default function ExploreFeedPage() {
    const { user } = useAuth()
    const [searchTerm, setSearchTerm] = useState('')
    const [activeTab, setActiveTab] = useState('Sana Özel')
    const [newsItems, setNewsItems] = useState<any[]>([])
    const [mounted, setMounted] = useState(false)
    const [loading, setLoading] = useState(true)

    // Interaction states { newsId: { like: boolean, trust: boolean, suspect: boolean } }
    const [interactions, setInteractions] = useState<Record<string, {like: boolean, trust: boolean, suspect: boolean}>>({})

    useEffect(() => {
        setMounted(true)
        fetchNews()
    }, [activeTab, searchTerm])

    const fetchNews = async () => {
        setLoading(true)
        const dbCategory = activeTab === 'Sana Özel' ? 'HEPSİ' : activeTab
        const { data } = await getExploreNews(dbCategory, searchTerm, user?.id)
        
        if (data) {
            let processedData = data
            if (activeTab === 'Sana Özel' && !processedData[0]?.algorithmMatch) {
                // If it's a generic "Sana Özel" without algorithm match, shuffle it.
                processedData = data.sort(() => 0.5 - Math.random())
            }
            setNewsItems(processedData)
        }
        setLoading(false)
    }

    const handleInteract = (newsId: string, type: 'like' | 'trust' | 'suspect') => {
        if (!user) return alert('Etkileşimde bulunmak için giriş yapmalısınız (Demo).')
        
        setInteractions(prev => {
            const current = prev[newsId] || { like: false, trust: false, suspect: false }
            
            // If voting trust, remove suspect. If voting suspect, remove trust.
            let nextState = { ...current, [type]: !current[type] }
            if (type === 'trust' && nextState.trust) nextState.suspect = false
            if (type === 'suspect' && nextState.suspect) nextState.trust = false

            return { ...prev, [newsId]: nextState }
        })

        // Track interaction in database (fire and forget)
        const actionMap = { 'like': 'like', 'trust': 'vote_trust', 'suspect': 'vote_suspicious' }
        trackInteraction(user.id, parseInt(newsId), actionMap[type])
    }

    const copyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        alert("Bağlantı kopyalandı!");
    }

    const categories = ['POLİTİKA', 'EKONOMİ', 'TEKNOLOJİ', 'SAĞLIK', 'BİLİM', 'GÜNDEM']

    if (!mounted) return null

    return (
        <main className="h-screen w-full overflow-hidden bg-[#FDFCFB] selection:bg-[#D4B773]/50 selection:text-[#2C2C3E] relative flex flex-col pt-20">
            {/* BRAND CHAMPAGNE GOLD BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFDF0]/80 via-[#FDF0CA]/80 to-[#E8CE90]/80 opacity-60 pointer-events-none" />
            <div className="fixed inset-0 z-0" style={{ 
                background: 'radial-gradient(circle at 10% 40%, rgba(245, 230, 200, 0.4), transparent 50%), radial-gradient(circle at 90% 70%, rgba(212, 183, 115, 0.4), transparent 50%)',
                filter: 'blur(80px)'
            }} />

            <div className="flex-1 max-w-[1600px] mx-auto w-full px-2 sm:px-4 md:px-8 relative z-10 flex flex-col lg:flex-row gap-6 h-full overflow-hidden pb-4">
                
                {/* LEFT SIDEBAR - CLEAN & REFINED */}
                <aside className="lg:w-[320px] xl:w-[360px] flex-shrink-0 h-full overflow-y-auto no-scrollbar py-6 hidden lg:block">
                    <div className="bg-white/60 backdrop-blur-3xl border border-white p-8 rounded-[3rem] shadow-[0_30px_60px_rgb(0,0,0,0.03)] min-h-full flex flex-col">
                        
                        {/* Search */}
                        <div className="bg-white border border-slate-100 p-2 rounded-full shadow-sm focus-within:ring-8 ring-[#B59954]/5 transition-all flex items-center mb-10">
                            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100 shadow-inner">
                                <Search className="w-4 h-4 text-[#B59954]" />
                            </div>
                            <input 
                                type="text"
                                placeholder="Gündemde ara..."
                                className="w-full py-2 px-4 bg-transparent outline-none text-sm font-bold text-[#2D2D44] placeholder:text-slate-300"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="flex-1">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 px-4">Akış Tipi</h3>
                            <button 
                                onClick={() => setActiveTab('Sana Özel')}
                                className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all mb-8 shadow-sm ${activeTab === 'Sana Özel' ? 'bg-[#B59954] text-white shadow-[#B59954]/20 scale-[1.02]' : 'bg-white/40 text-[#2C2C3E] hover:bg-white border border-slate-100'}`}
                            >
                                <Sparkles className={`w-5 h-5 ${activeTab === 'Sana Özel' ? 'text-white' : 'text-[#B59954]'}`} />
                                <span className="font-black text-[13px] tracking-widest uppercase">Size Özel</span>
                            </button>

                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 px-4">Kategoriler</h3>
                            <div className="space-y-1.5">
                                {categories.map((cat) => (
                                    <button 
                                        key={cat}
                                        onClick={() => setActiveTab(cat)}
                                        className={`w-full flex items-center justify-between px-6 py-3.5 rounded-2xl transition-all font-bold text-[13px] ${activeTab === cat ? 'bg-white text-[#B59954] shadow-sm border border-slate-100 scale-[1.02]' : 'text-slate-500 hover:bg-white/60 hover:text-[#2C2C3E]'}`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-2 h-2 rounded-full ${activeTab === cat ? 'bg-[#B59954]' : 'bg-slate-200'}`} />
                                            {cat}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-10 pt-8 border-t border-slate-200">
                            <div className="bg-[#B59954]/5 p-6 rounded-3xl border border-[#B59954]/10">
                                <Layout className="w-5 h-5 text-[#B59954] mb-3" />
                                <h4 className="font-black text-[#2D2D44] text-[11px] uppercase tracking-widest mb-1">Akıllı Akış</h4>
                                <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
                                    Size en uygun haberler ve topluluk oyları yapay zeka tarafından gerçek zamanlı derlenmektedir.
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* MIDDLE COLUMN - REELS/TIKTOK FEED */}
                <section className="flex-1 w-full h-full relative py-6 flex justify-center">
                    {/* Mobile menu */}
                    <div className="lg:hidden absolute top-4 left-0 right-0 z-50 px-4 overflow-x-auto no-scrollbar flex items-center gap-2 pb-2">
                        <button 
                            onClick={() => setActiveTab('Sana Özel')}
                            className={`flex-shrink-0 px-5 py-2.5 rounded-full text-[10px] font-black tracking-widest uppercase transition-all shadow-md ${activeTab === 'Sana Özel' ? 'bg-[#B59954] text-white' : 'bg-white/90 text-slate-500 border border-slate-100'}`}
                        >
                            Size Özel
                        </button>
                        {categories.map((cat) => (
                            <button 
                                key={cat}
                                onClick={() => setActiveTab(cat)}
                                className={`flex-shrink-0 px-5 py-2.5 rounded-full text-[10px] font-black tracking-widest uppercase transition-all shadow-md ${activeTab === cat ? 'bg-white text-[#B59954] border-2 border-[#B59954]' : 'bg-white/60 text-slate-400 border border-slate-200'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <div className="w-full max-w-[540px] h-full overflow-y-auto snap-y snap-mandatory no-scrollbar rounded-[3.5rem]" style={{ scrollBehavior: 'smooth' }}>
                        {loading ? (
                            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-white/40 border border-white rounded-[3.5rem] animate-pulse">
                                <div className="w-12 h-12 border-4 border-[#B59954] border-t-transparent rounded-full animate-spin" />
                            </div>
                        ) : newsItems.length === 0 ? (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-white/40 border border-white rounded-[3.5rem] snap-center">
                                <Activity className="w-16 h-16 text-slate-200 mb-6" />
                                <span className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em]">Üzgünüz, henüz içerik yok</span>
                            </div>
                        ) : (
                            <AnimatePresence>
                                {newsItems.map((item) => {
                                    const nId = item.id.toString()
                                    const inter = interactions[nId] || { like: false, trust: false, suspect: false }
                                    
                                    // Mock community stats logic based on AI verdict
                                    const baseTrust = item.verdict === 'DOĞRULANDI' ? 82 : (item.verdict === 'YANILTICI' ? 14 : 45)
                                    const dynamicTrust = inter.trust ? baseTrust + 1 : (inter.suspect ? baseTrust - 1 : baseTrust)

                                    return (
                                    <div key={item.id} className="w-full h-[calc(100vh-140px)] snap-start snap-always flex items-center justify-center p-2 lg:p-0 mb-8 relative">
                                        
                                        {/* CARD */}
                                        <div className="w-full h-full bg-slate-50 relative rounded-[3rem] overflow-hidden shadow-[0_40px_80px_rgb(0,0,0,0.1)] border border-white group">
                                            
                                            {/* Media */}
                                            <div className="absolute inset-0 grayscale-[0.2] transition-all duration-700 group-hover:scale-110 group-hover:grayscale-0">
                                                <img 
                                                    src={item.image_url || getCategoryPlaceholder(item.category)} 
                                                    alt={item.title} 
                                                    className="w-full h-full object-cover" 
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80" />
                                            </div>

                                            {/* Top Info */}
                                            <div className="absolute top-8 left-8 right-8 flex flex-col gap-3 z-20">
                                                <div className="flex justify-between items-start">
                                                    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/20 shadow-2xl">
                                                        <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-sm">
                                                            <Globe className="w-3.5 h-3.5 text-[#B59954]" />
                                                        </div>
                                                        <span className="text-[10px] text-white font-black uppercase tracking-widest">{item.sources?.name || 'FactCheck News'}</span>
                                                    </div>

                                                    <div className="flex flex-col gap-2 items-end">
                                                        {/* AI Verdict */}
                                                        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-3xl px-4 py-2 rounded-2xl shadow-xl border border-white">
                                                            {item.verdict === 'DOĞRULANDI' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : 
                                                            item.verdict === 'YANILTICI' ? <XCircle className="w-4 h-4 text-rose-500" /> : 
                                                            <AlertTriangle className="w-4 h-4 text-[#B59954]" />}
                                                            <span className={`text-[10px] font-black uppercase tracking-widest ${
                                                                item.verdict === 'DOĞRULANDI' ? 'text-emerald-600' : 
                                                                item.verdict === 'YANILTICI' ? 'text-rose-600' : 'text-[#B59954]'
                                                            }`}>
                                                                {item.verdict || 'İNCELENİYOR'}
                                                            </span>
                                                        </div>
                                                        
                                                        {/* Community Consensus Badge */}
                                                        <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
                                                            <ShieldCheck className={`w-3.5 h-3.5 ${dynamicTrust > 50 ? 'text-emerald-400' : 'text-rose-400'}`}/>
                                                            <span className="text-[9px] font-bold text-white uppercase tracking-wider">Topluluk: %{dynamicTrust} Güven</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Algorithm Match Badge (Personalization Engine) */}
                                                {item.algorithmMatch && (
                                                    <motion.div initial={{opacity:0, y:-10}} animate={{opacity:1, y:0}} className="self-start flex items-center gap-2 bg-[#B59954] px-3 py-1.5 rounded-xl shadow-lg border border-[#D4B773]">
                                                        <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                                                        <span className="text-[9px] font-black text-white uppercase tracking-wider">
                                                            Algoritma: %{item.algorithmMatch.score} Eşleşme
                                                        </span>
                                                    </motion.div>
                                                )}
                                            </div>

                                            {/* Bottom Content */}
                                            <div className="absolute bottom-0 left-0 right-20 p-8 md:p-12 z-20">
                                                <span className="inline-block px-4 py-1.5 bg-[#B59954] text-white text-[10px] font-black uppercase tracking-widest rounded-full mb-4 shadow-xl shadow-[#B59954]/30">
                                                    {item.category || 'GÜNDEM'}
                                                </span>
                                                
                                                <h3 className="text-3xl md:text-4xl font-black text-white mb-4 leading-tight drop-shadow-2xl">
                                                    {item.title}
                                                </h3>
                                                
                                                <p className="text-white/80 font-medium text-base md:text-lg line-clamp-3 mb-8 leading-relaxed drop-shadow-md">
                                                    {item.content || 'Yapay zeka analiz raporu hazırlanıyor...'}
                                                </p>

                                                <Link 
                                                    href={`/verify?text=${encodeURIComponent(item.title)}`}
                                                    className="w-full py-5 bg-white hover:bg-[#D4B773] hover:text-white text-[#2C2C3E] font-black text-[11px] uppercase tracking-[0.3em] rounded-[2rem] transition-all flex items-center justify-center gap-3 shadow-2xl active:scale-95 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 duration-500"
                                                >
                                                    <Search className="w-4 h-4" /> Detaylar ve Analizi Gör
                                                </Link>
                                            </div>

                                            {/* Floating Menu - Interactive Consensus Network */}
                                            <div className="absolute bottom-12 right-6 z-30 flex flex-col gap-5 items-center">
                                                
                                                {/* Like Button */}
                                                <button onClick={() => handleInteract(nId, 'like')} className="group flex flex-col items-center gap-1">
                                                    <div className={`w-14 h-14 rounded-full backdrop-blur-xl border flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-2xl ${inter.like ? 'bg-rose-500 border-rose-400' : 'bg-white/10 border-white/20 hover:bg-rose-500/80'}`}>
                                                        <Heart className={`w-6 h-6 ${inter.like ? 'text-white fill-white' : 'text-white'}`} />
                                                    </div>
                                                    <span className="text-[9px] font-black text-white uppercase tracking-widest opacity-80 shadow-sm mt-1">{inter.like ? '1.2K' : 'Beğen'}</span>
                                                </button>
                                                
                                                {/* Trust Vote */}
                                                <button onClick={() => handleInteract(nId, 'trust')} className="group flex flex-col items-center gap-1">
                                                    <div className={`w-14 h-14 rounded-full backdrop-blur-xl border flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-2xl ${inter.trust ? 'bg-emerald-500 border-emerald-400' : 'bg-white/10 border-white/20 hover:bg-emerald-500/80'}`}>
                                                        <ShieldCheck className={`w-6 h-6 text-white`} />
                                                    </div>
                                                    <span className="text-[9px] font-black text-white uppercase tracking-widest opacity-80 shadow-sm mt-1">Güven</span>
                                                </button>

                                                {/* Suspect Vote */}
                                                <button onClick={() => handleInteract(nId, 'suspect')} className="group flex flex-col items-center gap-1">
                                                    <div className={`w-14 h-14 rounded-full backdrop-blur-xl border flex items-center justify-center hover:scale-110 active:scale-90 transition-all shadow-2xl ${inter.suspect ? 'bg-orange-500 border-orange-400' : 'bg-white/10 border-white/20 hover:bg-orange-500/80'}`}>
                                                        <AlertTriangle className={`w-6 h-6 text-white`} />
                                                    </div>
                                                    <span className="text-[9px] font-black text-white uppercase tracking-widest opacity-80 shadow-sm mt-1">Şüpheli</span>
                                                </button>

                                                {/* Share */}
                                                <button onClick={copyLink} className="group flex flex-col items-center gap-1">
                                                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center hover:bg-white/20 hover:scale-110 active:scale-90 transition-all shadow-2xl mt-2">
                                                        <Share className="w-5 h-5 text-white" />
                                                    </div>
                                                </button>
                                            </div>

                                        </div>
                                    </div>
                                    )
                                })}
                            </AnimatePresence>
                        )}
                    </div>
                </section>
            </div>
        </main>
    )
}
