'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, X, Mail, Lock, User, ArrowRight, Fingerprint, Activity } from 'lucide-react'
import { supabase } from '../utils/supabase'
import { useAuth } from '../contexts/AuthContext'

interface AuthModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const { t } = useAuth()
    const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true); setError(null); setSuccess(null)
        
        try {
            if (tab === 'login') {
                const { error } = await supabase.auth.signInWithPassword({ email, password })
                if (error) throw error
                onClose()
            } else if (tab === 'register') {
                const { data, error } = await supabase.auth.signUp({ 
                    email, 
                    password,
                    options: { data: { full_name: fullName } }
                })
                if (error) throw error
                
                if (data.session) {
                    setSuccess('Kayıt başarılı! Giriş yapıldı.')
                    setTimeout(() => onClose(), 1500)
                } else {
                    setSuccess('Kayıt başarılı! Şimdi giriş yapabilirsiniz.')
                    setTab('login')
                }
            } else if (tab === 'forgot') {
                const { error } = await supabase.auth.resetPasswordForEmail(email)
                if (error) throw error
                setSuccess('Şifre sıfırlama bağlantısı gönderildi.')
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#050a06]/80 backdrop-blur-xl"
                onClick={onClose}
            />
            
            <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                className="relative w-full max-w-[480px] bg-[#080c08] border border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] rounded-[2.5rem] overflow-hidden backdrop-blur-3xl"
            >
                {/* Header Section */}
                <div className="relative p-12 bg-white/[0.02] border-b border-white/5 text-center">
                    <button 
                        onClick={onClose}
                        className="absolute top-8 right-8 p-2 text-white/20 hover:text-[#10b981] transition-all"
                    >
                        <X className="w-6 h-6" />
                    </button>
                    
                    <div className="inline-flex p-5 bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl mb-6 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                        <Shield className="w-10 h-10 text-[#10b981]" />
                    </div>
                    <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight font-mono">{t('auth_title')}</h2>
                    <p className="text-[#10b981] text-[10px] font-black uppercase tracking-[0.4em] italic font-mono opacity-60">{t('auth_subtitle')}</p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/5 bg-transparent">
                    {(['login', 'register', 'forgot'] as const).map((tId) => (
                        <button 
                            key={tId}
                            onClick={() => setTab(tId)}
                            className={`flex-1 py-5 text-[9px] font-black uppercase tracking-[0.3em] transition-all font-mono
                                ${tab === tId 
                                    ? 'text-[#10b981] border-b-2 border-[#10b981] bg-white/[0.02]' 
                                    : 'text-white/20 hover:text-white/40'}`}
                        >
                            {tId === 'login' ? 'Giriş_Yap' : tId === 'register' ? 'Kayıt_Ol' : 'Şifremi_Unuttum'}
                        </button>
                    ))}
                </div>

                {/* Form Section */}
                <form onSubmit={handleAuth} className="p-12 space-y-8">
                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="p-5 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[9px] font-black uppercase tracking-widest font-mono"
                        >
                            [SYSTEM_ERROR]: {error}
                        </motion.div>
                    )}
                    
                    {success && (
                        <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="p-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-black uppercase tracking-widest font-mono"
                        >
                            [SUCCESS]: {success}
                        </motion.div>
                    )}

                    <div className="space-y-6">
                        {tab === 'register' && (
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono ml-4">Analist_İsim</label>
                                <div className="relative">
                                    <User className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-white/10" />
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full pl-14 pr-6 py-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-[#10b981]/40 focus:bg-white/10 transition-all text-sm font-black font-mono placeholder:text-white/10"
                                        placeholder="AD SOYAD"
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}
                        
                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono ml-4">Analist_Email</label>
                            <div className="relative">
                                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-white/10" />
                                <input 
                                    type="email" 
                                    required
                                    className="w-full pl-14 pr-6 py-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-[#10b981]/40 focus:bg-white/10 transition-all text-sm font-black font-mono placeholder:text-white/10"
                                    placeholder="user@factcheck.ai"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        {tab !== 'forgot' && (
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono ml-4">Hash_Key</label>
                                <div className="relative">
                                    <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-white/10" />
                                    <input 
                                        type="password" 
                                        required
                                        className="w-full pl-14 pr-6 py-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-[#10b981]/40 focus:bg-white/10 transition-all text-sm font-black font-mono placeholder:text-white/10"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <button 
                        type="submit"
                        disabled={loading}
                        className="w-full mt-6 py-6 bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 text-[#050a06] text-xs font-black tracking-[0.5em] uppercase transition-all shadow-[0_0_30px_rgba(16,185,129,0.2)] rounded-2xl flex items-center justify-center gap-3 font-mono"
                    >
                        {loading ? 'ESTABLISHING_CONNECTION...' : (
                            <>
                                {tab === 'login' ? 'SİSTEME_BAĞLAN' : tab === 'register' ? 'KAYDI_BAŞLAT' : 'LİNK_GÖNDER'}
                                <ArrowRight className="w-5 h-5" />
                            </>
                        )}
                    </button>
                    
                    {tab === 'login' && (
                        <div className="flex items-center justify-center gap-4 pt-4">
                            <div className="h-px w-6 bg-white/5" />
                            <p className="text-center text-[9px] text-white/20 font-black uppercase tracking-widest font-mono">
                                HENÜZ_KAYITLI_DEĞİLSENİZ:
                                <button type="button" onClick={() => setTab('register')} className="ml-2 text-[#10b981] hover:underline transition-all underline-offset-4">KAYDOLUN_{">>"}</button>
                            </p>
                            <div className="h-px w-6 bg-white/5" />
                        </div>
                    )}
                </form>
            </motion.div>
        </div>
    )
}
