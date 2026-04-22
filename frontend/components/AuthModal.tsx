'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, X, Mail, Lock, User, ArrowRight } from 'lucide-react'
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
                className="absolute inset-0 bg-[#09090B]/80 backdrop-blur-md"
                onClick={onClose}
            />
            
            <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                className="relative w-full max-w-[480px] bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
                {/* Header Section */}
                <div className="relative p-12 bg-slate-50 border-b border-slate-100 text-center">
                    <button 
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 text-slate-300 hover:text-black transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    
                    <div className="inline-flex p-4 bg-white border border-slate-200 rounded-sm mb-6 shadow-sm">
                        <Shield className="w-8 h-8 text-[#09090B]" />
                    </div>
                    <h2 className="text-3xl font-bold font-serif text-[#09090B] mb-2">{t('auth_title')}</h2>
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] italic">{t('auth_subtitle')}</p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-100 bg-white">
                    <button 
                        onClick={() => setTab('login')}
                        className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all ${tab === 'login' ? 'text-[#D97706] border-b-2 border-[#D97706]' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {t('auth_login_tab')}
                    </button>
                    <button 
                        onClick={() => setTab('register')}
                        className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all ${tab === 'register' ? 'text-[#D97706] border-b-2 border-[#D97706]' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {t('auth_register_tab')}
                    </button>
                    <button 
                        onClick={() => setTab('forgot')}
                        className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all ${tab === 'forgot' ? 'text-[#D97706] border-b-2 border-[#D97706]' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {t('auth_forgot_tab')}
                    </button>
                </div>

                {/* Form Section */}
                <form onSubmit={handleAuth} className="p-12 space-y-6">
                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="p-4 bg-red-50 border-l-4 border-red-600 text-red-700 text-[10px] font-bold uppercase"
                        >
                            Hata: {error}
                        </motion.div>
                    )}
                    
                    {success && (
                        <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="p-4 bg-emerald-50 border-l-4 border-emerald-600 text-emerald-700 text-[10px] font-bold uppercase"
                        >
                            {success}
                        </motion.div>
                    )}

                    <div className="space-y-4">
                        {tab === 'register' && (
                            <div>
                                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">{t('auth_full_name')}</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 focus:border-[#D97706] outline-none text-sm font-bold transition-all"
                                        placeholder="Ad Soyad"
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}
                        
                        <div>
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">{t('auth_email')}</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input 
                                    type="email" 
                                    required
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 focus:border-[#D97706] outline-none text-sm font-bold transition-all"
                                    placeholder="ornek@haber.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                />
                            </div>
                        </div>

                        {tab !== 'forgot' && (
                            <div>
                                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">{t('auth_password')}</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input 
                                        type="password" 
                                        required
                                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 focus:border-[#D97706] outline-none text-sm font-bold transition-all"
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
                        className="w-full py-5 bg-[#09090B] hover:bg-[#D97706] disabled:opacity-50 text-white text-[11px] font-bold tracking-[0.4em] uppercase transition-all shadow-lg flex items-center justify-center gap-3"
                    >
                        {loading ? 'İşleniyor...' : (
                            <>
                                {tab === 'login' ? t('auth_submit_login') : tab === 'register' ? t('auth_submit_register') : 'Sıfırlama Linki Gönder'}
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                    
                    {tab === 'login' && (
                        <p className="text-center text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                            Henüz hesabınız yok mu? 
                            <button type="button" onClick={() => setTab('register')} className="ml-2 text-[#D97706] hover:underline">Kaydolun</button>
                        </p>
                    )}
                </form>
            </motion.div>
        </div>
    )
}
