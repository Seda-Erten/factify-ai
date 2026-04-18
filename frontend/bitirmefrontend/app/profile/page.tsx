'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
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
    Lock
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
            // Fallback to auth metadata if profile row doesn't exist yet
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
            
            <div className="max-w-[1100px] mx-auto w-full px-6 md:px-14 lg:px-20 relative z-10">
                <header className="mb-12 border-b border-white/40 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <Link href="/dashboard" className="inline-flex items-center gap-2 text-slate-400 hover:text-[#B59954] transition-colors text-[10px] font-black uppercase tracking-[0.4em] mb-8">
                            <ArrowLeft className="w-4 h-4" /> KONTROL PANELİNE DÖN
                        </Link>
                        <h1 className="text-4xl font-black text-[#2D2D44] tracking-tight uppercase flex items-center gap-4">
                            PROFİL <span className="font-serif italic lowercase font-normal text-[#B59954]">ayarları.</span>
                        </h1>
                    </div>
                    <div className="text-[10px] font-black text-[#B59954] uppercase tracking-widest italic flex items-center gap-3 bg-white/60 px-5 py-2.5 rounded-full border border-white shadow-sm">
                        <Award className="w-5 h-5" />
                        ÜYELİK TARİHİ // {new Date(user.created_at).toLocaleDateString('tr-TR')}
                    </div>
                </header>

                <div className="grid lg:grid-cols-12 gap-16">
                    {/* Left Info Column */}
                    <div className="lg:col-span-4 self-start">
                        <div className="bg-white/60 backdrop-blur-3xl border border-white p-10 rounded-[3rem] shadow-xl text-center">
                            <div className="relative inline-block mb-8">
                                <div className="w-32 h-32 rounded-full border-4 border-white bg-slate-50 flex items-center justify-center overflow-hidden shadow-2xl mb-4 relative group">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-12 h-12 text-slate-200" />
                                    )}
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const url = prompt('Profil Fotoğrafı URL\'si girin (örn: unsplash linki):')
                                            if (url) setAvatarUrl(url)
                                        }}
                                        className="absolute inset-0 bg-[#B59954]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                                    >
                                        <Camera className="w-6 h-6" />
                                    </button>
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2.5 rounded-full shadow-lg border-2 border-white">
                                    <Shield className="w-4 h-4" />
                                </div>
                            </div>
                            
                            <h3 className="text-2xl font-black text-[#2D2D44] mb-2">{fullName || user.email?.split('@')[0]}</h3>
                            <p className="text-[10px] font-black text-[#B59954] uppercase tracking-widest mb-6">Analist Mevkii</p>
                            
                            <div className="h-px bg-slate-100 mb-6" />
                            
                            <div className="space-y-4 text-left">
                                <div className="flex items-center gap-3 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    <Mail className="w-4 h-4 text-[#B59954]" />
                                    <span className="truncate">{user.email}</span>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    <Fingerprint className="w-4 h-4 text-[#B59954]" />
                                    <span>Durum: Akredite</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Form Column */}
                    <div className="lg:col-span-8">
                        <form onSubmit={handleUpdateProfile} className="bg-white/80 backdrop-blur-3xl border border-white p-12 rounded-[3.5rem] shadow-2xl space-y-10">
                            <div className="flex items-center gap-4 border-b border-slate-50 pb-6">
                                <Info className="w-6 h-6 text-[#B59954]" />
                                <h3 className="text-xl font-black text-[#2D2D44] uppercase tracking-widest">Kişisel Bilgiler</h3>
                            </div>
                            
                            {success && (
                                <motion.div 
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="p-5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3"
                                >
                                    <CheckCircle2 className="w-4 h-4" /> PROFİL BAŞARIYLA GÜNCELLENDİ
                                </motion.div>
                            )}

                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 block">Tam İsim</label>
                                    <input 
                                        type="text" 
                                        className="w-full px-8 py-4 bg-slate-50/50 border border-slate-100 rounded-3xl focus:border-[#B59954] outline-none text-sm font-black text-[#2D2D44] transition-all"
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                        placeholder="İsminizi girin"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 block">E-posta (Doğrulanmış)</label>
                                    <div className="w-full px-8 py-4 bg-slate-100/50 border border-slate-100 rounded-3xl text-slate-400 text-sm font-black flex items-center justify-between">
                                        {user.email}
                                        <Lock className="w-4 h-4" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 block">Kısa Biyografi</label>
                                <textarea 
                                    className="w-full px-8 py-6 bg-slate-50/50 border border-slate-100 rounded-[2.5rem] focus:border-[#B59954] outline-none text-sm font-black text-[#2D2D44] transition-all min-h-[140px] resize-none"
                                    value={bio}
                                    onChange={e => setBio(e.target.value)}
                                    placeholder="Profesyonel yetkinliklerinizden bahsedin..."
                                />
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 block">Profil Fotoğrafı URL</label>
                                <input 
                                    type="text" 
                                    className="w-full px-8 py-4 bg-slate-50/50 border border-slate-100 rounded-3xl focus:border-[#B59954] outline-none text-sm font-black text-[#2D2D44] transition-all"
                                    value={avatarUrl}
                                    onChange={e => setAvatarUrl(e.target.value)}
                                    placeholder="Örn: https://images.unsplash.com/..."
                                />
                            </div>

                            <div className="pt-8 border-t border-slate-50 flex justify-end">
                                <button 
                                    type="submit"
                                    disabled={loading}
                                    className="px-12 py-5 bg-[#D4B773] hover:bg-[#B59954] disabled:opacity-50 text-white text-[11px] font-black tracking-[0.4em] uppercase transition-all shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-95 rounded-full flex items-center gap-3"
                                >
                                    {loading ? 'Güncelleniyor...' : (
                                        <>
                                            <Save className="w-4 h-4" /> Değişiklikleri Kaydet
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        <div className="mt-12 p-10 bg-white/20 border border-red-100 rounded-[3rem] text-[#2D2D44]">
                             <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-4 italic">Kritik Bölge</h4>
                             <p className="text-xs font-medium leading-relaxed mb-6 opacity-60">
                                Hesabınızı dondurmak veya verilerinizi tamamen silmek için sistem yöneticisi ile iletişime geçin.
                             </p>
                             <button className="text-[10px] font-black text-red-600 underline uppercase tracking-widest hover:text-red-700">Verileri Silme Talebi Gönder</button>
                        </div>
                    </div>
                </div>

                <div className="mt-40 pt-16 border-t border-white/40 font-black text-[10px] text-slate-300 flex justify-between uppercase tracking-[0.4em] italic leading-tight">
                    <span>FACTCHECK PROFILE V.2026</span>
                    <span>USER_SECURE_ACCESS // ENCRYPT_MODE</span>
                </div>
            </div>
        </main>
    )
}
