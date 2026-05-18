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

const formatCategoryName = (cat: string) => {
    if (!cat) return 'ANALİZ';
    const mapping: Record<string, string> = {
        'gundem': 'GÜNDEM',
        'dunya': 'DÜNYA',
        'politika': 'POLİTİKA',
        'siyaset': 'POLİTİKA',
        'ekonomi': 'EKONOMİ',
        'finans': 'EKONOMİ',
        'teknoloji': 'TEKNOLOJİ',
        'Teknoloji / Yapay Zeka': 'TEKNOLOJİ',
        'bilim': 'TEKNOLOJİ',
        'saglik': 'SAĞLIK',
        'spor': 'SPOR',
        'genel': 'GENEL',
        'kultur': 'KÜLTÜR',
        'sanat': 'KÜLTÜR',
        'yasam': 'YAŞAM',
        'egitim': 'EĞİTİM'
    };
    return mapping[cat.toLowerCase()] || cat.toUpperCase();
}

export default function ExploreFeedPage() {
    const { user } = useAuth()
    const [searchTerm, setSearchTerm] = useState('')
    const [activeTab, setActiveTab] = useState('Sana Özel')
    const [newsItems, setNewsItems] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [interactions, setInteractions] = useState<Record<string, {like: boolean, trust: boolean, suspect: boolean}>>({})
    
    // Premium Settings Modal States
    const [showSettings, setShowSettings] = useState(false)
    const [aiDepth, setAiDepth] = useState('academic')
    const [soundEffects, setSoundEffects] = useState(true)
    const [realTimeStream, setRealTimeStream] = useState(true)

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
        { id: 'SAĞLIK', icon: Activity, label: 'Sağlık' },
        { id: 'SPOR', icon: Trophy, label: 'Spor' },
        { id: 'EĞİTİM', icon: BookOpen, label: 'Eğitim' },
        { id: 'KÜLTÜR', icon: Palette, label: 'Kültür-Sanat' }
    ]

    return (
        <main className="h-screen w-full bg-[#020402] text-white selection:bg-[#10b981]/30 overflow-hidden flex flex-col pt-20">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,_#0a1a14_0%,_transparent_50%)] pointer-events-none" />
            
            <div className="flex-1 flex overflow-hidden relative z-10">
                {/* INTELLIGENCE SIDEBAR */}
                <aside className="w-80 bg-[#050a06]/80 backdrop-blur-3xl border border-emerald-500/10 rounded-[2rem] hidden lg:flex flex-col p-6 relative mt-12 mb-6 shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#10b981]/15 to-transparent" />
                    
                    <div className="space-y-5 flex-1 overflow-y-auto no-scrollbar pt-2">
                        <section>
                            <div className="flex items-center gap-2 mb-1.5 opacity-40">
                                <Cpu className="w-3 h-3 text-[#10b981]" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.4em] font-mono">ÖZEL AKIŞLAR</h4>
                            </div>
                            <nav className="space-y-0.5">
                                {[
                                    { id: 'Sana Özel', icon: LayoutDashboard, label: 'Kişisel Akış' },
                                    { id: 'Trendler', icon: TrendingUp, label: 'Trend Analizi' }
                                ].map(item => (
                                    <button 
                                        key={item.id}
                                        onClick={() => setActiveTab(item.id)}
                                        className={`w-full flex items-center gap-4 px-5 py-1.5 rounded-xl transition-all duration-300 relative group overflow-hidden ${activeTab === item.id ? 'text-[#10b981] bg-[#10b981]/5 border border-[#10b981]/20' : 'text-white/20 hover:text-white/50 hover:bg-white/5'}`}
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
                                        className={`flex items-center gap-4 px-5 py-1 rounded-xl transition-all duration-300 ${activeTab === cat.id ? 'text-[#10b981] bg-[#10b981]/5 border border-[#10b981]/10' : 'text-white/20 hover:text-white/40'}`}
                                    >
                                        <cat.icon className="w-4 h-4" />
                                        <span className="text-[13px] font-black uppercase tracking-widest font-mono">{cat.label}</span>
                                    </button>
                                ))}
                            </nav>
                        </section>
                    </div>

                    <div className="mt-auto pt-4 border-t border-white/5">
                        <button 
                            onClick={() => setShowSettings(true)}
                            className="w-full flex items-center gap-4 p-3.5 bg-white/[0.02] rounded-2xl border border-white/5 opacity-40 hover:opacity-100 transition-opacity cursor-pointer text-white hover:bg-white/5 hover:border-[#10b981]/20 transition-all text-left"
                        >
                            <Settings className="w-4 h-4 text-[#10b981]" />
                            <span className="text-[9px] font-black uppercase tracking-widest font-mono">Ayarlar</span>
                        </button>
                    </div>
                </aside>

                {/* CONTENT AREA */}
                <div className="flex-1 relative bg-black overflow-hidden">
                    <div className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar scroll-smooth">
                        {activeTab === 'Sana Özel' && !user ? (
                            <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                                <User className="w-16 h-16 mb-6 opacity-50" />
                                <span className="text-[12px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono mb-2">KİMLİK DOĞRULAMASI GEREKLİ</span>
                                <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono text-center max-w-xs leading-relaxed">
                                    Size özel haber akışını (SANA ÖZEL) görebilmek için sisteme giriş yapmalısınız.
                                </span>
                            </div>
                        ) : loading ? (
                            <div className="w-full h-full flex flex-col items-center justify-center space-y-6">
                                <div className="w-16 h-16 border-2 border-[#10b981]/10 border-t-[#10b981] rounded-full animate-spin" />
                                <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.5em] font-mono">Veri İşleniyor</span>
                            </div>
                        ) : newsItems.length === 0 ? (
                            activeTab === 'Sana Özel' ? (
                                <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                                    <Cpu className="w-16 h-16 mb-6 opacity-50 animate-pulse text-[#10b981]" />
                                    <span className="text-[12px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono mb-2">ALGORİTMA ÖĞRENİYOR</span>
                                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono text-center max-w-xs leading-relaxed">
                                        Sana özel bir akış oluşturabilmemiz için haberleri doğrulaman veya oylaman (güvenilir/şüpheli) gerekiyor. Keşfetmeye "Gündem" veya "Trendler" sekmesinden başlayabilirsin.
                                    </span>
                                </div>
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                                    <AlertTriangle className="w-12 h-12 mb-4" />
                                    <span className="text-[11px] font-black uppercase tracking-widest font-mono">DOSYA BULUNAMADI</span>
                                </div>
                            )
                        ) : (
                            newsItems.map((item) => {
                                if (!item || !item.id) return null;
                                const nId = item.id.toString()
                                const inter = interactions[nId] || { like: false, trust: false, suspect: false }
                                
                                // Dynamic reactive counts
                                const initialLike = item.user_interaction?.like || false
                                let likeCount = item.stats?.like || 0
                                if (inter.like !== initialLike) {
                                    likeCount += inter.like ? 1 : -1
                                }
                                
                                const initialTrust = item.user_interaction?.trust || false
                                let trustCount = item.stats?.vote_trust || 0
                                if (inter.trust !== initialTrust) {
                                    trustCount += inter.trust ? 1 : -1
                                }
                                
                                const initialSuspect = item.user_interaction?.suspect || false
                                let suspectCount = item.stats?.vote_suspicious || 0
                                if (inter.suspect !== initialSuspect) {
                                    suspectCount += inter.suspect ? 1 : -1
                                }
                                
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
                                                            {formatCategoryName(item.category)}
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

                                                {/* Text Area (Fixed & Balanced) */}
                                                <div className="flex-1 flex flex-col justify-center mb-6">
                                                    {/* Title */}
                                                    <h2 className="text-xl lg:text-2xl font-black leading-tight text-white mb-4">
                                                        {item.title}
                                                    </h2>

                                                    {/* Content (Just enough for 2-3 sentences) */}
                                                    {item.content && (
                                                        <p className="text-white/60 text-[13px] lg:text-[14px] leading-relaxed line-clamp-5 font-medium">
                                                            {item.content}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Primary CTAs */}
                                                <div className="flex items-center gap-2 mb-4">
                                                    <Link
                                                        href={`/verify?text=${encodeURIComponent(item.title)}`}
                                                        className="flex items-center gap-2 px-5 py-3 bg-[#10b981] text-black rounded-xl text-[11px] font-black uppercase tracking-widest font-mono hover:bg-[#0d9c6e] transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_-5px_rgba(16,185,129,0.4)]"
                                                    >
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        Raporu Gör
                                                    </Link>

                                                    {(item.url) && (
                                                        <a
                                                            href={item.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 text-white/60 rounded-xl text-[11px] font-black uppercase tracking-widest font-mono hover:bg-white/10 hover:text-white transition-all"
                                                        >
                                                            <Globe className="w-3.5 h-3.5" />
                                                            Kaynağa Git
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
                                                        <span>{likeCount}</span>
                                                    </button>

                                                    <button 
                                                        onClick={() => handleInteract(nId, 'trust')}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 text-[10px] font-black font-mono ${inter.trust ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'bg-white/5 border-white/10 text-white/40 hover:border-blue-500/50'}`}
                                                    >
                                                        <ShieldCheck className="w-3.5 h-3.5" />
                                                        Güvenli ({trustCount})
                                                    </button>

                                                    <button 
                                                        onClick={() => handleInteract(nId, 'suspect')}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 text-[10px] font-black font-mono ${inter.suspect ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-white/5 border-white/10 text-white/40 hover:border-red-500/50'}`}
                                                    >
                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                        Şüpheli ({suspectCount})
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

            {/* SETTINGS MODAL */}
            <AnimatePresence>
                {showSettings && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        {/* Backdrop */}
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowSettings(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        />
                        
                        {/* Modal Box */}
                        <motion.div 
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="relative w-full max-w-md bg-[#050a06]/90 border border-emerald-500/20 rounded-[3rem] p-10 shadow-2xl backdrop-blur-3xl space-y-8 z-10"
                        >
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <Settings className="w-5 h-5 text-[#10b981]" />
                                    <h3 className="text-lg font-black uppercase tracking-wider text-white">Sistem Ayarları</h3>
                                </div>
                                <button 
                                    onClick={() => setShowSettings(false)}
                                    className="text-white/40 hover:text-white text-xs font-black uppercase tracking-widest font-mono bg-white/5 px-4 py-2 rounded-full border border-white/5 hover:bg-white/10 transition-all"
                                >
                                    Kapat
                                </button>
                            </div>
                            
                            <div className="w-full h-px bg-white/10" />
                            
                            {/* Settings Content */}
                            <div className="space-y-6">
                                {/* AI Depth */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest font-mono">Teyit Derinliği</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button 
                                            onClick={() => setAiDepth('fast')}
                                            className={`px-4 py-3 rounded-2xl border text-[11px] font-black uppercase tracking-widest font-mono transition-all ${aiDepth === 'fast' ? 'bg-[#10b981]/10 border-[#10b981] text-[#10b981]' : 'bg-white/5 border-white/5 text-white/40 hover:text-white'}`}
                                        >
                                            Hızlı Tarama
                                        </button>
                                        <button 
                                            onClick={() => setAiDepth('academic')}
                                            className={`px-4 py-3 rounded-2xl border text-[11px] font-black uppercase tracking-widest font-mono transition-all ${aiDepth === 'academic' ? 'bg-[#10b981]/10 border-[#10b981] text-[#10b981]' : 'bg-white/5 border-white/5 text-white/40 hover:text-white'}`}
                                        >
                                            Akademik Analiz
                                        </button>
                                    </div>
                                </div>
                                
                                {/* Sound Toggles */}
                                <div className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl">
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-[11px] font-black uppercase tracking-widest font-mono text-white">Ses Efektleri</span>
                                        <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider font-mono">Teyit bildirim sesleri</span>
                                    </div>
                                    <button 
                                        onClick={() => setSoundEffects(!soundEffects)}
                                        className={`w-12 h-6 rounded-full p-1 transition-all ${soundEffects ? 'bg-[#10b981]' : 'bg-white/10'}`}
                                    >
                                        <div className={`w-4 h-4 rounded-full bg-black transition-all ${soundEffects ? 'translate-x-6' : 'translate-x-0'}`} />
                                    </button>
                                </div>

                                {/* Stream Toggles */}
                                <div className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl">
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-[11px] font-black uppercase tracking-widest font-mono text-white">Canlı Veri Akışı</span>
                                        <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider font-mono">Anlık doğrulama beslemesi</span>
                                    </div>
                                    <button 
                                        onClick={() => setRealTimeStream(!realTimeStream)}
                                        className={`w-12 h-6 rounded-full p-1 transition-all ${realTimeStream ? 'bg-[#10b981]' : 'bg-white/10'}`}
                                    >
                                        <div className={`w-4 h-4 rounded-full bg-black transition-all ${realTimeStream ? 'translate-x-6' : 'translate-x-0'}`} />
                                    </button>
                                </div>
                            </div>

                            <div className="w-full h-px bg-white/10" />

                            <Link 
                                href="/profile" 
                                onClick={() => setShowSettings(false)}
                                className="w-full py-4 bg-white/5 border border-[#10b981]/20 hover:bg-[#10b981]/10 text-white rounded-2xl flex items-center justify-center gap-3 transition-all"
                            >
                                <User className="w-4 h-4 text-[#10b981]" />
                                <span className="text-[10px] font-black uppercase tracking-widest font-mono">Gelişmiş Profil Ayarları</span>
                            </Link>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </main>
    )
}
