'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    User, 
    Mail, 
    Shield, 
    Camera, 
    Save, 
    ArrowLeft,
    CheckCircle2,
    Clock,
    Fingerprint,
    Lock,
    Settings,
    Globe,
    ShieldAlert,
    Heart
} from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '../../contexts/AuthContext'
import { getProfile, updateProfile, getUserInteractions, trackInteraction } from '../../utils/supabase-helpers'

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

export default function ProfilePage() {
    const { user, t, refreshProfile } = useAuth()
    const [fullName, setFullName] = useState('')
    const [bio, setBio] = useState('')
    const [avatarUrl, setAvatarUrl] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [activeTab, setActiveTab] = useState<'settings' | 'likes' | 'trust' | 'suspect'>('settings')
    const [interactedNews, setInteractedNews] = useState<any[]>([])
    const [interactionsLoading, setInteractionsLoading] = useState(false)
    const [localActiveStates, setLocalActiveStates] = useState<Record<string, boolean>>({})

    useEffect(() => {
        setMounted(true)
        if (user) {
            fetchProfile()
        }
    }, [user])

    useEffect(() => {
        if (activeTab !== 'settings' && user) {
            fetchInteractions()
        }
    }, [activeTab, user])

    const fetchProfile = async () => {
        if (!user) return
        const { data } = await getProfile(user.id)
        if (data) {
            setFullName(data.full_name || '')
            setBio(data.bio || '')
            setAvatarUrl(data.avatar_url || '')
        } else {
            setFullName(user.user_metadata?.full_name || '')
            setAvatarUrl(user.user_metadata?.avatar_url || '')
        }
    }

    const fetchInteractions = async () => {
        if (!user) return
        setInteractionsLoading(true)
        const actionMap: Record<string, string> = {
            'likes': 'like',
            'trust': 'vote_trust',
            'suspect': 'vote_suspicious'
        }
        const { data } = await getUserInteractions(user.id, actionMap[activeTab])
        if (data) {
            setInteractedNews(data)
            // Her kart için aktiflik durumunu başlangıçta true (mühürlü) yapıyoruz
            const initialStates: Record<string, boolean> = {}
            data.forEach((item: any) => {
                initialStates[item.id.toString()] = true
            })
            setLocalActiveStates(initialStates)
        }
        setInteractionsLoading(false)
    }

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user) return
        setLoading(true); setSuccess(false)
        
        const { error } = await updateProfile(user.id, {
            full_name: fullName,
            bio: bio,
            avatar_url: avatarUrl
        })

        if (!error) {
            await refreshProfile()
            setSuccess(true)
            setTimeout(() => setSuccess(false), 3000)
        }
        setLoading(false)
    }

    const handleRemoveInteraction = async (e: React.MouseEvent, newsId: number) => {
        e.preventDefault()
        e.stopPropagation()
        if (!user) return

        const nId = newsId.toString()
        const nextState = !localActiveStates[nId]

        // Anında arayüzde pasif/aktif durumunu güncelle (Premium Geri Alma UX)
        setLocalActiveStates(prev => ({ ...prev, [nId]: nextState }))

        const actionMap: Record<string, string> = {
            'likes': 'like',
            'trust': 'vote_trust',
            'suspect': 'vote_suspicious'
        }
        
        await trackInteraction(user.id, newsId, actionMap[activeTab])
    }

    if (!mounted || !user) return null

    return (
        <main className="min-h-screen bg-[#050a06] selection:bg-[#10b981]/30 relative flex flex-col pt-32 pb-20">
            {/* EMERALD NOIR BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-[#050a06]" />
            <div className="fixed inset-0 z-0 opacity-20" style={{
                background: 'radial-gradient(circle at 85% 15%, rgba(16, 185, 129, 0.1), transparent 40%), radial-gradient(circle at 15% 85%, rgba(16, 185, 129, 0.05), transparent 40%)',
                filter: 'blur(100px)'
            }} />
            
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none" 
              style={{ 
                backgroundImage: 'linear-gradient(rgba(16,185,129,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.2) 1px, transparent 1px)', 
                backgroundSize: '40px 40px' 
              }} 
            />

            <div className="max-w-[1200px] mx-auto w-full px-6 md:px-14 lg:px-24 relative z-10">
                <header className="mb-16 border-b border-white/5 pb-12 flex flex-col md:flex-row md:items-end justify-between gap-10">
                    <div className="space-y-4">
                        <Link href="/dashboard" className="inline-flex items-center gap-3 text-white/20 hover:text-[#10b981] transition-all text-[9px] font-black uppercase tracking-[0.5em] mb-6 group font-mono">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> KONTROL PANELİNE DÖN
                        </Link>
                        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight uppercase leading-[0.95]">
                            Profil <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic lowercase font-normal">konfigürasyonu.</span>
                        </h1>
                    </div>
                    <div className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.3em] italic flex items-center gap-4 bg-white/5 backdrop-blur-3xl px-8 py-4 rounded-full border border-white/5 shadow-2xl font-mono">
                        <Shield className="w-5 h-5 text-emerald-500 shadow-[0_0_8px_#10b981]" />
                        ROL: BİLGİ DOĞRULAYICI
                    </div>
                </header>

                {/* ADVANCED TAB NAVIGATION */}
                <div className="flex flex-wrap items-center gap-2 mb-12 p-1.5 bg-white/[0.02] border border-white/5 rounded-2xl w-fit">
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest font-mono transition-all flex items-center gap-3 ${activeTab === 'settings' ? 'bg-[#10b981] text-[#050a06] shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'text-white/30 hover:text-white/60'}`}
                    >
                        <Settings className="w-4 h-4" /> HESAP
                    </button>
                    <button 
                        onClick={() => setActiveTab('likes')}
                        className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest font-mono transition-all flex items-center gap-3 ${activeTab === 'likes' ? 'bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]' : 'text-white/30 hover:text-white/60'}`}
                    >
                        <Heart className="w-4 h-4" /> BEĞENİLER
                    </button>
                    <button 
                        onClick={() => setActiveTab('trust')}
                        className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest font-mono transition-all flex items-center gap-3 ${activeTab === 'trust' ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'text-white/30 hover:text-white/60'}`}
                    >
                        <Shield className="w-4 h-4" /> GÜVENİLENLER
                    </button>
                    <button 
                        onClick={() => setActiveTab('suspect')}
                        className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest font-mono transition-all flex items-center gap-3 ${activeTab === 'suspect' ? 'bg-amber-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.3)]' : 'text-white/30 hover:text-white/60'}`}
                    >
                        <ShieldAlert className="w-4 h-4" /> ŞÜPHELİLER
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {activeTab === 'settings' ? (
                        <motion.div 
                            key="settings-tab"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="grid lg:grid-cols-12 gap-16"
                        >
                            <div className="lg:col-span-4 self-start">
                                <div className="bg-white/[0.01] border border-white/5 p-12 rounded-[3.5rem] shadow-2xl text-center relative overflow-hidden group backdrop-blur-3xl">
                                    <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#10b981] to-[#34d399]" />
                                    <div className="relative inline-block mb-10">
                                        <div className="w-40 h-40 rounded-full border-[6px] border-[#050a06] bg-white/5 flex items-center justify-center overflow-hidden shadow-2xl relative group/avatar">
                                            {avatarUrl ? (
                                                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover group-hover/avatar:scale-110 transition-transform duration-700 opacity-80" />
                                            ) : (
                                                <User className="w-16 h-16 text-white/10" />
                                            )}
                                            <button type="button" onClick={() => { const url = prompt('URL:'); if (url) setAvatarUrl(url) }} className="absolute inset-0 bg-[#050a06]/80 opacity-0 group-hover/avatar:opacity-100 transition-all duration-300 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                                                <Camera className="w-6 h-6 mb-2 text-[#10b981]" />
                                                <span className="text-[8px] font-black uppercase tracking-widest font-mono">Update Photo</span>
                                            </button>
                                        </div>
                                        <div className="absolute -bottom-2 -right-2 bg-[#10b981] text-[#050a06] p-3.5 rounded-2xl shadow-xl border-4 border-[#050a06] rotate-12">
                                            <Fingerprint className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <h3 className="text-3xl font-black text-white mb-3 tracking-tighter">{fullName || user.email?.split('@')[0]}</h3>
                                    <p className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.4em] mb-10 font-mono opacity-60">ID: {user.id.substring(0, 8)}</p>
                                    <div className="space-y-6 text-left border-t border-white/5 pt-10">
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest font-mono">E-posta</p>
                                            <div className="flex items-center gap-3 text-[11px] font-bold text-white/70 break-all">
                                                <Mail className="w-4 h-4 text-[#10b981] shrink-0 opacity-40" />
                                                <span>{user.email}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="lg:col-span-8">
                                <form onSubmit={handleUpdateProfile} className="bg-white/[0.01] border border-white/5 p-16 rounded-[4rem] shadow-2xl space-y-12 backdrop-blur-3xl">
                                    <div className="flex items-center gap-6 border-b border-white/5 pb-8">
                                        <div className="w-12 h-12 bg-[#10b981]/10 rounded-2xl flex items-center justify-center border border-[#10b981]/20">
                                            <Settings className="w-6 h-6 text-[#10b981]" />
                                        </div>
                                        <div><h3 className="text-2xl font-black text-white uppercase tracking-tight">Kimlik Ayarları</h3></div>
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-10">
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-white/30 uppercase tracking-widest ml-6 block font-mono">Tam İsim</label>
                                            <input type="text" className="w-full px-10 py-5 bg-white/5 border border-white/5 rounded-[2rem] text-white outline-none focus:border-[#10b981]/40" value={fullName} onChange={e => setFullName(e.target.value)} />
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-white/30 uppercase tracking-widest ml-6 block font-mono">E-posta</label>
                                            <div className="w-full px-10 py-5 bg-white/5 border border-white/5 rounded-[2rem] text-white/20">{user.email}</div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black text-white/30 uppercase tracking-widest ml-6 block font-mono">Analitik Biyografi</label>
                                        <textarea className="w-full px-10 py-8 bg-white/5 border border-white/5 rounded-[3rem] text-white outline-none min-h-[160px] resize-none" value={bio} onChange={e => setBio(e.target.value)} />
                                    </div>
                                    <div className="flex justify-end pt-8">
                                        <button type="submit" disabled={loading} className="px-16 py-6 bg-[#10b981] text-[#050a06] text-[12px] font-black uppercase tracking-widest rounded-full hover:scale-105 transition-all">
                                            {loading ? 'YÜKLENİYOR...' : 'VERİLERİ_SİSTEME_İŞLE'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="interactions-tab"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-12"
                        >
                            <div className="flex items-center gap-6 border-b border-white/5 pb-8">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${activeTab === 'likes' ? 'bg-rose-500/10 border-rose-500/20 text-rose-500' : activeTab === 'trust' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
                                    {activeTab === 'likes' ? <Heart className="w-6 h-6" /> : activeTab === 'trust' ? <Shield className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">
                                        {activeTab === 'likes' ? 'Beğenilenler' : activeTab === 'trust' ? 'Güvenilenler' : 'Şüpheliler'}
                                    </h3>
                                    <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest font-mono">Sizin tarafınızdan mühürlenmiş içerikler</p>
                                </div>
                            </div>

                            {interactionsLoading ? (
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                                    {[1,2,3].map(i => <div key={i} className="aspect-square bg-white/5 rounded-[2rem] animate-pulse" />)}
                                </div>
                            ) : interactedNews.length > 0 ? (
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                                    <AnimatePresence mode="popLayout">
                                        {interactedNews.map((news) => (
                                            <motion.div
                                                key={news.id}
                                                layout
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.8 }}
                                                transition={{ duration: 0.3 }}
                                                className="relative aspect-[4/5] w-full"
                                            >
                                                <Link 
                                                    href={`/verify?text=${encodeURIComponent(news.title)}`} 
                                                    className={`group relative w-full h-full block bg-white/[0.02] rounded-[2.5rem] overflow-hidden border transition-all duration-500 shadow-2xl 
                                                        ${localActiveStates[news.id.toString()] !== false 
                                                            ? 'border-white/5 hover:border-[#10b981]/40' 
                                                            : 'border-white/[0.02] opacity-30 grayscale'}`}
                                                >
                                                    {/* Background Image with Overlay */}
                                                    <img 
                                                        src={news.image_url || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c'} 
                                                        className="w-full h-full object-cover opacity-20 group-hover:opacity-40 transition-all duration-700 group-hover:scale-110" 
                                                        onError={(e) => {
                                                            const target = e.target as HTMLImageElement;
                                                            if (!target.src.includes('unsplash')) {
                                                                target.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c';
                                                            }
                                                        }}
                                                        alt={news.title}
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-[#050a06] via-[#050a06]/40 to-transparent" />
                                                    
                                                    {/* Top Metadata */}
                                                    <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-20">
                                                        <span className="px-3 py-1 bg-[#10b981]/10 border border-[#10b981]/20 rounded-lg text-[8px] font-black text-[#10b981] uppercase tracking-widest font-mono">
                                                            {formatCategoryName(news.category)}
                                                        </span>
                                                        <button 
                                                            onClick={(e) => handleRemoveInteraction(e, news.id)}
                                                            className={`w-8 h-8 rounded-full backdrop-blur-md border transition-all duration-300 flex items-center justify-center group/btn z-30
                                                                ${localActiveStates[news.id.toString()] !== false 
                                                                    ? 'bg-black/40 border-white/10 hover:bg-rose-500/20 hover:border-rose-500/40' 
                                                                    : 'bg-white/5 border-white/5 hover:border-emerald-500/30'}`}
                                                            title={localActiveStates[news.id.toString()] !== false ? "Mührü Kaldır" : "Mührü Geri Yükle"}
                                                        >
                                                            {activeTab === 'likes' ? (
                                                                <Heart className={`w-3.5 h-3.5 transition-all ${localActiveStates[news.id.toString()] !== false ? 'text-rose-500 fill-rose-500 group-hover/btn:text-rose-400 group-hover/btn:scale-90' : 'text-white/20 group-hover/btn:text-[#10b981] group-hover/btn:scale-110'}`} />
                                                            ) : activeTab === 'trust' ? (
                                                                <Shield className={`w-3.5 h-3.5 transition-all ${localActiveStates[news.id.toString()] !== false ? 'text-emerald-500 group-hover/btn:text-rose-500 group-hover/btn:scale-90' : 'text-white/20 group-hover/btn:text-[#10b981] group-hover/btn:scale-110'}`} />
                                                            ) : (
                                                                <ShieldAlert className={`w-3.5 h-3.5 transition-all ${localActiveStates[news.id.toString()] !== false ? 'text-amber-500 group-hover/btn:text-rose-500 group-hover/btn:scale-90' : 'text-white/20 group-hover/btn:text-[#10b981] group-hover/btn:scale-110'}`} />
                                                            )}
                                                        </button>
                                                    </div>

                                                    {/* Bottom Content */}
                                                    <div className="absolute inset-x-8 bottom-8 space-y-3">
                                                        <div className="flex items-center gap-2 text-[8px] font-black text-white/20 uppercase tracking-[0.2em] font-mono">
                                                            <Clock className="w-2.5 h-2.5" />
                                                            {news.published_at ? new Date(news.published_at).toLocaleDateString('tr-TR') : 'YENİ_VERİ'}
                                                        </div>
                                                        <h4 className="text-sm md:text-base font-black text-white leading-tight tracking-tight group-hover:text-[#10b981] transition-colors line-clamp-3">
                                                            {news.title}
                                                        </h4>
                                                        <div className="h-0.5 w-0 group-hover:w-12 bg-[#10b981] transition-all duration-500" />
                                                    </div>
                                                </Link>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            ) : (
                                <div className="py-20 text-center space-y-4 bg-white/[0.01] border border-white/5 rounded-[4rem]">
                                    <ShieldAlert className="w-12 h-12 text-white/10 mx-auto" />
                                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest font-mono">Hala hiçbir içeriği mühürlemediniz.</p>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* BOTTOM ACTIONS SECTION (Common) */}
                <div className="mt-16 p-12 bg-rose-500/5 border border-rose-500/10 rounded-[4rem] text-white flex flex-col md:flex-row items-center gap-10 backdrop-blur-3xl">
                    <div className="w-20 h-20 bg-white/5 rounded-[2rem] border border-white/5 shadow-xl flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-10 h-10 text-rose-500" />
                    </div>
                    <div className="flex-1 text-center md:text-left space-y-3">
                        <h4 className="text-xl font-black text-rose-500 uppercase tracking-tight">Kritik Hesap İşlemleri</h4>
                        <p className="text-xs font-medium opacity-40 max-w-md">Hesabınızı dondurmak veya verilerinizi silmek geri alınamaz.</p>
                    </div>
                    <button className="px-8 py-4 bg-white/5 border border-rose-500/20 text-[10px] font-black text-rose-500 uppercase rounded-full hover:bg-rose-600 transition-all">HESABI SİL</button>
                </div>

                <div className="mt-40 pt-16 border-t border-white/5 flex justify-between items-center text-[10px] font-black text-white/10 uppercase tracking-[0.5em] italic font-mono">
                    <span>HESAP KİMLİK YÖNETİMİ</span>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-[#10b981] opacity-20" />
                        <span>GÜVENLİ OTURUM</span>
                    </div>
                </div>
            </div>
        </main>
    )
}
