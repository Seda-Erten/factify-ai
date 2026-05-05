'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    ShieldCheck, Heart, Share2, Play, Zap, Compass, TrendingUp, Layers,
    Search, Activity, Radio, LayoutDashboard, Settings, User, AlertTriangle,
    Globe, Trophy, Palette, BookOpen, Fingerprint, Eye, Cpu
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getExploreNews, trackInteraction } from '../../utils/supabase-helpers'

export default function ExploreFeedPage() {
    const { user } = useAuth()
    const [searchTerm, setSearchTerm] = useState('')
    const [activeTab, setActiveTab] = useState('Sana Özel')
    const [newsItems, setNewsItems] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [interactions, setInteractions] = useState<Record<string, {like: boolean, trust: boolean, suspect: boolean}>>({})

    useEffect(() => {
        if (user !== undefined) {
            fetchNews()
        }
    }, [activeTab, searchTerm, user])

    const fetchNews = async () => {
        try {
            setLoading(true)
            const { data, error } = await getExploreNews(activeTab, searchTerm, user?.id)
            if (data) {
                setNewsItems(data)
                const initialInteractions: any = {}
                data.forEach((item: any) => {
                    initialInteractions[item.id.toString()] = item.user_interaction || { like: false, trust: false, suspect: false }
                })
                setInteractions(initialInteractions)
            }
        } catch (err) {
            console.error("Fetch News Error:", err)
        } finally {
            setLoading(false)
        }
    }

    const handleInteract = async (newsId: string, type: 'like' | 'trust' | 'suspect') => {
        if (!user) return
        const currentInt = interactions[newsId] || { like: false, trust: false, suspect: false }
        const isTurningOn = !currentInt[type]
        
        setInteractions(prev => {
            const current = prev[newsId] || { like: false, trust: false, suspect: false }
            const next = { ...current, [type]: isTurningOn }
            if (type === 'trust' && next.trust) next.suspect = false
            if (type === 'suspect' && next.suspect) next.trust = false
            return { ...prev, [newsId]: next }
        })

        await trackInteraction(user.id, parseInt(newsId), type === 'like' ? 'like' : type === 'trust' ? 'vote_trust' : 'vote_suspicious')
    }

    const categories = [
        { id: 'GÜNDEM', icon: Zap, label: 'Gündem' },
        { id: 'DÜNYA', icon: Globe, label: 'Dünya' },
        { id: 'POLİTİKA', icon: Radio, label: 'Politika' },
        { id: 'EKONOMİ', icon: TrendingUp, label: 'Ekonomi' },
        { id: 'TEKNOLOJİ', icon: Cpu, label: 'Teknoloji' },
        { id: 'BİLİM', icon: Layers, label: 'Bilim' },
        { id: 'SAĞLIK', icon: Activity, label: 'Sağlık' },
        { id: 'SPOR', icon: Trophy, label: 'Spor' },
        { id: 'KÜLTÜR', icon: Palette, label: 'Kültür-Sanat' },
        { id: 'EĞİTİM', icon: BookOpen, label: 'Eğitim' }
    ]

    return (
        <main className="h-screen w-full bg-[#020402] text-white selection:bg-[#10b981]/30 overflow-hidden flex flex-col pt-20">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,_#0a1a14_0%,_transparent_50%)] pointer-events-none" />
            
            <div className="flex-1 flex overflow-hidden relative z-10">
                {/* INTELLIGENCE SIDEBAR */}
                <aside className="w-80 bg-[#050a06]/80 backdrop-blur-3xl border-r border-emerald-500/10 hidden lg:flex flex-col p-8 relative">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#10b981]/30 to-transparent" />
                    
                    <div className="space-y-2">
                        <section>
                            <div className="flex items-center gap-2 mb-1.5 opacity-40">
                                <Cpu className="w-3 h-3 text-[#10b981]" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.4em] font-mono">İSTİHBARAT</h4>
                            </div>
                            <nav className="space-y-0.5">
                                {[
                                    { id: 'Sana Özel', icon: LayoutDashboard, label: 'Kişisel Akış' },
                                    { id: 'Trendler', icon: TrendingUp, label: 'Trend Analizi' }
                                ].map(item => (
                                    <button 
                                        key={item.id}
                                        onClick={() => setActiveTab(item.id)}
                                        className={`w-full flex items-center gap-4 px-5 py-2 rounded-xl transition-all duration-300 relative group overflow-hidden ${activeTab === item.id ? 'text-[#10b981] bg-[#10b981]/5 border border-[#10b981]/20' : 'text-white/20 hover:text-white/50 hover:bg-white/5'}`}
                                    >
                                        <item.icon className={`w-4 h-4 ${activeTab === item.id ? 'animate-pulse' : ''}`} />
                                        <span className="text-[13px] font-black uppercase tracking-widest font-mono">{item.label}</span>
                                    </button>
                                ))}
                            </nav>
                        </section>

                        <section>
                            <div className="flex items-center gap-2 mb-1.5 opacity-40">
                                <Fingerprint className="w-3 h-3 text-[#10b981]" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.4em] font-mono">KATEGORİLER</h4>
                            </div>
                            <nav className="grid grid-cols-1 gap-0.5">
                                {categories.map(cat => (
                                    <button 
                                        key={cat.id}
                                        onClick={() => setActiveTab(cat.id)}
                                        className={`flex items-center gap-4 px-5 py-1.5 rounded-xl transition-all duration-300 ${activeTab === cat.id ? 'text-[#10b981] bg-[#10b981]/5 border border-[#10b981]/10' : 'text-white/20 hover:text-white/40'}`}
                                    >
                                        <cat.icon className="w-4 h-4" />
                                        <span className="text-[13px] font-black uppercase tracking-widest font-mono">{cat.label}</span>
                                    </button>
                                ))}
                            </nav>
                        </section>
                    </div>

                    <div className="mt-auto pt-8 border-t border-white/5">
                        <div className="flex items-center gap-4 p-4 bg-white/[0.02] rounded-2xl border border-white/5 opacity-40 hover:opacity-100 transition-opacity cursor-pointer">
                            <Settings className="w-4 h-4" />
                            <span className="text-[9px] font-black uppercase tracking-widest font-mono">Ayarlar</span>
                        </div>
                    </div>
                </aside>

                {/* CONTENT AREA */}
                <div className="flex-1 relative bg-black overflow-hidden">
                    <div className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth">
                        {loading ? (
                            <div className="w-full h-full flex flex-col items-center justify-center space-y-6">
                                <div className="w-16 h-16 border-2 border-[#10b981]/10 border-t-[#10b981] rounded-full animate-spin" />
                                <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.5em] font-mono">Veri İşleniyor</span>
                            </div>
                        ) : newsItems.length === 0 ? (
                            <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                                <AlertTriangle className="w-12 h-12 mb-4" />
                                <span className="text-[11px] font-black uppercase tracking-widest font-mono">DOSYA BULUNAMADI</span>
                            </div>
                        ) : (
                            newsItems.map((item) => {
                                if (!item || !item.id) return null;
                                const nId = item.id.toString()
                                const inter = interactions[nId] || { like: false, trust: false, suspect: false }
                                
                                return (
                                    <section key={item.id} className="w-full h-full snap-start snap-always relative overflow-hidden flex items-center justify-center p-4 lg:p-12">
                                        {/* Card Container */}
                                        <div className="w-full max-w-5xl h-full lg:h-[85%] bg-[#080c08] rounded-[2.5rem] overflow-hidden relative border border-white/5 flex flex-col lg:flex-row group">
                                            {/* Corners */}
                                            <div className="absolute top-8 left-8 w-6 h-6 border-t-2 border-l-2 border-[#10b981]/20 z-20" />
                                            <div className="absolute top-8 right-8 w-6 h-6 border-t-2 border-r-2 border-[#10b981]/20 z-20" />
                                            <div className="absolute bottom-8 left-8 w-6 h-6 border-b-2 border-l-2 border-[#10b981]/20 z-20" />
                                            <div className="absolute bottom-8 right-8 w-6 h-6 border-b-2 border-r-2 border-[#10b981]/20 z-20" />

                                            {/* Visual Area */}
                                            <div className="w-full lg:w-[45%] h-[40%] lg:h-full relative overflow-hidden bg-black">
                                                <img 
                                                    src={item.image_url || `https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=1080`} 
                                                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-1000"
                                                    alt={item.title}
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-r from-[#080c08] via-transparent to-transparent hidden lg:block" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-[#080c08] via-transparent to-transparent lg:hidden" />
                                                
                                                <div className="absolute top-12 left-12 z-30">
                                                    <div className="px-4 py-2 bg-[#10b981] rounded-full flex items-center gap-2 shadow-2xl">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                                        <span className="text-[10px] font-black text-black uppercase tracking-widest font-mono">
                                                            {item.category || 'ANALİZ'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Content Area */}
                                            <div className="flex-1 p-6 lg:p-10 flex flex-col justify-center relative overflow-hidden">
                                                {/* Source & Date */}
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/10">
                                                        <Globe className="w-3 h-3 text-[#10b981]" />
                                                        {item.source_url ? (
                                                            <a 
                                                                href={item.source_url} 
                                                                target="_blank" 
                                                                rel="noopener noreferrer"
                                                                className="text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono hover:text-white transition-colors"
                                                                onClick={e => e.stopPropagation()}
                                                            >
                                                                {item.source_name || 'Kaynak'}
                                                            </a>
                                                        ) : (
                                                            <span className="text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono">
                                                                {item.source_name || 'Kaynak'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-white/20 text-[10px] font-mono">
                                                        {new Date(item.published_at || Date.now()).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                                                    </span>
                                                </div>

                                                {/* Title */}
                                                <h2 className="text-xl lg:text-3xl font-black leading-tight text-white mb-2 line-clamp-2">
                                                    {item.title}
                                                </h2>

                                                {/* First sentences - prominent but smaller font */}
                                                {item.content && (
                                                    <p className="text-white/80 text-xs lg:text-sm font-semibold leading-relaxed mb-2 line-clamp-3">
                                                        {item.content.split(/[.!?]/).slice(0, 2).join('. ').trim()}.
                                                    </p>
                                                )}

                                                {/* Rest of content - even smaller and muted */}
                                                {item.content && item.content.split(/[.!?]/).length > 2 && (
                                                    <p className="text-white/30 text-[10px] lg:text-[11px] leading-relaxed mb-4 line-clamp-2 font-light">
                                                        {item.content.split(/[.!?]/).slice(2).join('. ').trim()}
                                                    </p>
                                                )}

                                                {/* Primary CTAs */}
                                                <div className="flex items-center gap-2 mb-4">
                                                    <Link
                                                        href={`/verify?text=${encodeURIComponent(item.title)}`}
                                                        className="flex items-center gap-2 px-5 py-3 bg-[#10b981] text-black rounded-xl text-[11px] font-black uppercase tracking-widest font-mono hover:bg-[#0d9c6e] transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_-5px_rgba(16,185,129,0.4)]"
                                                    >
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        Raporu Gör
                                                    </Link>

                                                    {(item.source_url || item.url) && (
                                                        <a
                                                            href={item.source_url || item.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 text-white/60 rounded-xl text-[11px] font-black uppercase tracking-widest font-mono hover:bg-white/10 hover:text-white transition-all"
                                                        >
                                                            <Globe className="w-3.5 h-3.5" />
                                                            Kaynak
                                                        </a>
                                                    )}
                                                </div>

                                                {/* Interaction Bar */}
                                                <div className="flex items-center gap-2 pt-4 border-t border-white/5">
                                                    <button 
                                                        onClick={() => handleInteract(nId, 'like')}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 text-[10px] font-black font-mono ${inter.like ? 'bg-rose-500 border-rose-500 text-white' : 'bg-white/5 border-white/10 text-white/40 hover:border-rose-500/50 hover:text-rose-400'}`}
                                                    >
                                                        <Heart className={`w-3.5 h-3.5 ${inter.like ? 'fill-current' : ''}`} />
                                                        <span>{item.stats?.like || 0}</span>
                                                    </button>

                                                    <button 
                                                        onClick={() => handleInteract(nId, 'trust')}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 text-[10px] font-black font-mono ${inter.trust ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'bg-white/5 border-white/10 text-white/40 hover:border-blue-500/50'}`}
                                                    >
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        Güvenli ({item.stats?.vote_trust || 0})
                                                    </button>

                                                    <button 
                                                        onClick={() => handleInteract(nId, 'suspect')}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 text-[10px] font-black font-mono ${inter.suspect ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-white/5 border-white/10 text-white/40 hover:border-red-500/50'}`}
                                                    >
                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                        Şüpheli ({item.stats?.vote_suspicious || 0})
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                )
                            })
                        )}
                    </div>
                </div>
            </div>
        </main>
    )
}
