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
    Award,
    Info,
    Fingerprint,
    Lock,
    Settings,
    Globe,
    ShieldAlert
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getProfile, updateProfile } from '../../utils/supabase-helpers'
import Link from 'next/link'

export default function ProfilePage() {
    const { user, t, refreshProfile } = useAuth()
    const [fullName, setFullName] = useState('')
    const [bio, setBio] = useState('')
    const [avatarUrl, setAvatarUrl] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
        if (user) {
            fetchProfile()
        }
    }, [user])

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

    if (!mounted || !user) return null

    return (
        <main className="min-h-screen bg-[#FDFCFB] selection:bg-[#D4B773]/30 relative flex flex-col pt-32 pb-20">
            {/* BRAND BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFDF0]/80 via-[#FDF0CA]/80 to-[#E8CE90]/80 opacity-60 pointer-events-none" />
            <div className="fixed inset-0 z-0" style={{
                background: 'radial-gradient(circle at 85% 15%, rgba(212, 183, 115, 0.2), transparent 40%), radial-gradient(circle at 15% 85%, rgba(45, 45, 68, 0.05), transparent 40%)',
                filter: 'blur(100px)'
            }} />
            
            <div className="max-w-[1200px] mx-auto w-full px-6 md:px-14 lg:px-24 relative z-10">
                <header className="mb-16 border-b border-black/5 pb-12 flex flex-col md:flex-row md:items-end justify-between gap-10">
                    <div className="space-y-4">
                        <Link href="/dashboard" className="inline-flex items-center gap-3 text-slate-400 hover:text-[#B59954] transition-all text-[9px] font-black uppercase tracking-[0.5em] mb-6 group">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> BACK_TO_COMMAND_CENTER
                        </Link>
                        <h1 className="text-5xl md:text-6xl font-black text-[#2D2D44] tracking-tight uppercase leading-[0.95]">
                            Profil <span className="font-serif italic lowercase font-normal text-[#B59954]">konfigürasyonu.</span>
                        </h1>
                    </div>
                    <div className="text-[10px] font-black text-[#B59954] uppercase tracking-[0.3em] italic flex items-center gap-4 bg-white/80 backdrop-blur-xl px-8 py-4 rounded-full border border-slate-100 shadow-xl">
                        <Shield className="w-5 h-5 text-emerald-500" />
                        ACCESS_LEVEL: LEVEL_4_ANALYST
                    </div>
                </header>

                <div className="grid lg:grid-cols-12 gap-16">
                    {/* Left Info Column */}
                    <div className="lg:col-span-4 self-start">
                        <div className="bg-white border border-slate-100 p-12 rounded-[3.5rem] shadow-[0_30px_80px_rgba(0,0,0,0.03)] text-center relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#B59954] to-[#D4B773]" />
                            
                            <div className="relative inline-block mb-10">
                                <div className="w-40 h-40 rounded-full border-[6px] border-white bg-slate-50 flex items-center justify-center overflow-hidden shadow-2xl relative group/avatar">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover group-hover/avatar:scale-110 transition-transform duration-700" />
                                    ) : (
                                        <User className="w-16 h-16 text-slate-200" />
                                    )}
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const url = prompt('Profil Fotoğrafı URL\'si girin:')
                                            if (url) setAvatarUrl(url)
                                        }}
                                        className="absolute inset-0 bg-[#2D2D44]/60 opacity-0 group-hover/avatar:opacity-100 transition-all duration-300 flex flex-col items-center justify-center text-white backdrop-blur-sm"
                                    >
                                        <Camera className="w-6 h-6 mb-2" />
                                        <span className="text-[8px] font-black uppercase tracking-widest">Update Photo</span>
                                    </button>
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-[#B59954] text-white p-3.5 rounded-2xl shadow-xl border-4 border-white rotate-12">
                                    <Fingerprint className="w-5 h-5" />
                                </div>
                            </div>
                            
                            <h3 className="text-3xl font-black text-[#2D2D44] mb-3 tracking-tighter">{fullName || user.email?.split('@')[0]}</h3>
                            <p className="text-[10px] font-black text-[#B59954] uppercase tracking-[0.4em] mb-10 font-mono">ID: {user.id.substring(0, 8)}</p>
                            
                            <div className="space-y-6 text-left border-t border-slate-50 pt-10">
                                <div className="space-y-1">
                                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Sistem E-postası</p>
                                    <div className="flex items-center gap-3 text-[11px] font-bold text-[#2D2D44] break-all">
                                        <Mail className="w-4 h-4 text-[#B59954] shrink-0" />
                                        <span>{user.email}</span>
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Katılım Tarihi</p>
                                    <div className="flex items-center gap-3 text-[11px] font-bold text-[#2D2D44]">
                                        <Clock className="w-4 h-4 text-[#B59954] shrink-0" />
                                        <span>{new Date(user.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Form Column */}
                    <div className="lg:col-span-8">
                        <form onSubmit={handleUpdateProfile} className="bg-white border border-slate-100 p-16 rounded-[4rem] shadow-[0_40px_120px_rgba(0,0,0,0.04)] space-y-12">
                            <div className="flex items-center gap-6 border-b border-slate-50 pb-8">
                                <div className="w-12 h-12 bg-[#B59954]/10 rounded-2xl flex items-center justify-center">
                                    <Settings className="w-6 h-6 text-[#B59954]" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-[#2D2D44] uppercase tracking-tight">Kimlik Ayarları</h3>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Update your personal identification records</p>
                                </div>
                            </div>
                            
                            <AnimatePresence mode="wait">
                                {success && (
                                    <motion.div 
                                        key="success-message"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="p-6 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-[0.2em] rounded-[2rem] flex items-center gap-4 shadow-sm"
                                    >
                                        <div className="w-8 h-8 bg-emerald-500 text-white rounded-full flex items-center justify-center shrink-0">
                                            <CheckCircle2 className="w-4 h-4" />
                                        </div>
                                        SİSTEM_GÜNCELLEMESİ_BAŞARILI // VERİLER_SENKRONİZE_EDİLDİ
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="grid md:grid-cols-2 gap-10">
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-[#2D2D44] uppercase tracking-[0.3em] ml-6 block">Analist Tam İsmi</label>
                                    <input 
                                        type="text" 
                                        className="w-full px-10 py-5 bg-slate-50/50 border border-slate-100 rounded-[2rem] focus:border-[#B59954] focus:bg-white outline-none text-sm font-black text-[#2D2D44] transition-all shadow-inner"
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                        placeholder="İsminizi girin"
                                    />
                                </div>
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-[#2D2D44] uppercase tracking-[0.3em] ml-6 block">Güvenli E-posta</label>
                                    <div className="w-full px-10 py-5 bg-slate-100/30 border border-slate-100 rounded-[2rem] text-slate-400 text-sm font-black flex items-center justify-between cursor-not-allowed">
                                        {user.email}
                                        <Lock className="w-4 h-4 opacity-30" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-[#2D2D44] uppercase tracking-[0.3em] ml-6 block">Analitik Biyografi</label>
                                <textarea 
                                    className="w-full px-10 py-8 bg-slate-50/50 border border-slate-100 rounded-[3rem] focus:border-[#B59954] focus:bg-white outline-none text-sm font-black text-[#2D2D44] transition-all min-h-[160px] resize-none shadow-inner"
                                    value={bio}
                                    onChange={e => setBio(e.target.value)}
                                    placeholder="Profesyonel yetkinliklerinizden bahsedin..."
                                />
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-[#2D2D44] uppercase tracking-[0.3em] ml-6 block">AVATAR_PATH_URL</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        className="w-full px-10 py-5 bg-slate-50/50 border border-slate-100 rounded-[2rem] focus:border-[#B59954] focus:bg-white outline-none text-[12px] font-mono font-bold text-[#B59954] transition-all shadow-inner pr-20"
                                        value={avatarUrl}
                                        onChange={e => setAvatarUrl(e.target.value)}
                                        placeholder="Örn: https://images.unsplash.com/..."
                                    />
                                    <div className="absolute right-6 top-1/2 -translate-y-1/2 p-2 bg-white rounded-lg shadow-sm">
                                        <Globe className="w-4 h-4 text-slate-300" />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-10 border-t border-slate-50 flex justify-end">
                                <button 
                                    type="submit"
                                    disabled={loading}
                                    className="px-16 py-6 bg-[#2D2D44] hover:bg-[#B59954] disabled:opacity-50 text-white text-[12px] font-black tracking-[0.5em] uppercase transition-all shadow-2xl hover:scale-[1.03] active:scale-95 rounded-full flex items-center gap-4"
                                >
                                    {loading ? 'YÜKLENİYOR...' : (
                                        <>
                                            <Save className="w-5 h-5" /> VERİLERİ_SİSTEME_İŞLE
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        <div className="mt-16 p-12 bg-rose-50/50 border border-rose-100 rounded-[4rem] text-[#2D2D44] flex flex-col md:flex-row items-center gap-10">
                             <div className="w-20 h-20 bg-white rounded-[2rem] shadow-xl flex items-center justify-center shrink-0">
                                <ShieldAlert className="w-10 h-10 text-rose-500" />
                             </div>
                             <div className="flex-1 text-center md:text-left space-y-3">
                                 <h4 className="text-xl font-black text-rose-600 uppercase tracking-tight">Kritik Hesap İşlemleri</h4>
                                 <p className="text-xs font-medium leading-relaxed opacity-60 max-w-md">
                                    Hesabınızı dondurmak veya verilerinizi tamamen silmek geri alınamaz bir işlemdir. Lütfen bu kararı vermeden önce verilerinizi yedeklediğinizden emin olun.
                                 </p>
                             </div>
                             <button className="px-8 py-4 bg-white border border-rose-200 text-[10px] font-black text-rose-600 uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all rounded-full shadow-lg">Hesabı Sil</button>
                        </div>
                    </div>
                </div>

                <div className="mt-40 pt-16 border-t border-black/5 flex justify-between items-center text-[10px] font-black text-slate-300 uppercase tracking-[0.5em] italic">
                    <span>FACTCHECK_ID_MANAGEMENT // 2026</span>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-[#B59954] opacity-20" />
                        <span>ENCRYPTED_SESSION</span>
                    </div>
                </div>
            </div>
        </main>
    )
}
