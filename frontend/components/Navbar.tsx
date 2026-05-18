'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../utils/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, User, LogOut, Menu, X, ChevronDown, Activity, LayoutDashboard, Settings, Search } from 'lucide-react'

import { usePathname } from 'next/navigation'
import { useAuth } from '../contexts/AuthContext'

export default function Navbar() {
    const pathname = usePathname()
    const { user, profile, signOut } = useAuth()
    const [isScrolled, setIsScrolled] = useState(false)
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const [isVisible, setIsVisible] = useState(true)
    const [lastScrollY, setLastScrollY] = useState(0)
    
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [authLoading, setAuthLoading] = useState(false)
    const [authError, setAuthError] = useState<string | null>(null)
    const [isRegisterMode, setIsRegisterMode] = useState(false)

    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY
            if (currentScrollY < lastScrollY || currentScrollY < 10) {
                setIsVisible(true)
            } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
                setIsVisible(false)
            }
            setLastScrollY(currentScrollY)
            setIsScrolled(currentScrollY > 20)
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [lastScrollY])

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setAuthLoading(true); setAuthError(null)
        if (isRegisterMode) {
            const { error } = await supabase.auth.signUp({ email, password })
            if (error) setAuthError(error.message)
            else {
                alert('Kayıt başarılı! Lütfen e-postanızı doğrulayın.')
                setIsLoginModalOpen(false)
            }
        } else {
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) setAuthError(error.message)
            else setIsLoginModalOpen(false)
        }
        setAuthLoading(false)
    }

    const navLinks = [
        { name: 'ANASAYFA', href: '/' },
        { name: 'DOĞRULAMA', href: '/verify' },
        { name: 'KEŞFET', href: '/explore' },
    ]

    return (
        <>
            <nav 
                style={{ transform: isVisible ? 'translateY(0)' : 'translateY(-100%)', transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}
                className={`fixed top-0 left-0 right-0 z-50 flex justify-center py-6 transition-all duration-500 ${isScrolled ? 'px-4' : 'px-0'}`}
            >
                <motion.div 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className={`flex items-center justify-between w-full max-w-[1240px] px-10 py-4 transition-all duration-500 rounded-full border border-white/5 
                        ${isScrolled 
                            ? 'bg-[#050a06]/80 backdrop-blur-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-white/10' 
                            : 'bg-white/[0.01] backdrop-blur-sm'}`}
                >
                    {/* Logo - Emerald Noir */}
                    <Link href="/" className="flex items-center gap-4 group">
                        <div className="p-2.5 rounded-xl bg-[#10b981]/10 border border-[#10b981]/20 group-hover:bg-[#10b981]/20 group-hover:border-[#10b981]/40 transition-all shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                            <svg className="w-5 h-5 text-[#10b981] group-hover:rotate-6 transition-transform duration-500" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" className="opacity-20" />
                                <path d="M9 17V7H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M9 12H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M13 17L15 19L19 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <span className="text-xl font-black tracking-tighter text-white font-mono">
                            FACTIFY<span className="text-[#10b981]">_</span>AI
                        </span>
                    </Link>

                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center gap-4">
                        {navLinks.map((link) => (
                            <Link 
                                key={link.name} 
                                href={link.href}
                                className={`px-5 py-2 text-[10px] font-black transition-all tracking-[0.2em] uppercase font-mono
                                    ${pathname === link.href ? 'text-[#10b981]' : 'text-white/40 hover:text-white'}`}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </div>

                    {/* Integrated Search for Explore Page */}
                    {pathname === '/explore' && (
                        <div className="hidden lg:flex items-center flex-1 max-w-sm px-6">
                            <div className="relative w-full group">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20 group-focus-within:text-[#10b981] transition-colors" />
                                <input 
                                    type="text"
                                    placeholder="HABER_ARA..."
                                    id="global-news-search"
                                    className="w-full pl-10 pr-4 py-2.5 bg-white/[0.02] border border-white/5 rounded-xl outline-none focus:border-[#10b981]/30 transition-all text-[10px] font-black font-mono"
                                    onChange={(e) => {
                                        const event = new CustomEvent('newsSearch', { detail: e.target.value })
                                        window.dispatchEvent(event)
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-6">
                        {user ? (
                            <div className="relative">
                                <button 
                                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                    className="flex items-center gap-4 p-1.5 transition-all border-l border-white/5 pl-6"
                                >
                                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-black uppercase italic transition-all overflow-hidden border-2 border-white/5 bg-[#050a06] text-[#10b981] shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                                        {profile?.avatar_url ? (
                                            <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                        ) : (
                                            (profile?.full_name || user.email)?.substring(0, 1).toUpperCase()
                                        )}
                                    </div>
                                    <div className="flex flex-col items-start">
                                        <span className="text-[10px] font-black hidden sm:inline uppercase tracking-[0.2em] text-white">
                                            {profile?.full_name || user.email?.split('@')[0]}
                                        </span>
                                        <span className="text-[7px] font-black text-[#10b981] uppercase tracking-[0.3em] font-mono">AKTİF KULLANICI</span>
                                    </div>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform text-white/20 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>
                                
                                <AnimatePresence>
                                    {isDropdownOpen && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            className="absolute right-0 mt-6 w-64 bg-[#080c08] border border-white/10 p-2 shadow-2xl rounded-2xl overflow-hidden backdrop-blur-3xl"
                                        >
                                            <div className="px-6 py-5 border-b border-white/5 mb-1 bg-white/[0.02]">
                                                <p className="text-[8px] text-[#10b981] font-black uppercase tracking-[0.3em] mb-2 font-mono">OTURUM AÇILDI</p>
                                                <p className="text-[11px] text-white truncate font-black uppercase font-mono">
                                                    {profile?.full_name || user.email?.split('@')[0]}
                                                </p>
                                            </div>
                                            
                                            <Link 
                                                href="/dashboard"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-white/60 hover:text-white hover:bg-white/5 transition-all text-[9px] font-black uppercase tracking-widest border-b border-white/5 group font-mono"
                                            >
                                                <LayoutDashboard className="w-4 h-4 text-[#10b981]" /> ANALİZ PANELİ
                                            </Link>

                                            <Link 
                                                href="/profile"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-white/60 hover:text-white hover:bg-white/5 transition-all text-[9px] font-black uppercase tracking-widest border-b border-white/5 group font-mono"
                                            >
                                                <Settings className="w-4 h-4 text-[#10b981]" /> PROFİLİM
                                            </Link>

                                            <button 
                                                onClick={() => signOut()}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-rose-500 hover:bg-rose-500/10 transition-all text-[9px] font-black uppercase tracking-widest font-mono"
                                            >
                                                <LogOut className="w-4 h-4" /> OTURUMU KAPAT
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <div className="flex items-center gap-4">
                                <button 
                                    onClick={() => { setIsRegisterMode(false); setIsLoginModalOpen(true); }}
                                    className="hidden md:block text-[10px] font-black tracking-[0.2em] uppercase text-white/40 hover:text-white transition-colors font-mono"
                                >
                                    GİRİŞ YAP
                                </button>
                                <button 
                                    onClick={() => { setIsRegisterMode(true); setIsLoginModalOpen(true); }}
                                    className="px-8 py-3 bg-[#10b981] text-[#050a06] text-[10px] font-black tracking-[0.3em] uppercase transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:scale-105 active:scale-95 rounded-full font-mono"
                                >
                                    KAYIT OL
                                </button>
                            </div>
                        )}
                        
                        <button 
                            className="md:hidden p-2 text-white/60"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? <X /> : <Menu />}
                        </button>
                    </div>
                </motion.div>
            </nav>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div 
                        initial={{ opacity: 0, x: '100%' }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: '100%' }}
                        className="fixed inset-0 z-40 bg-[#050a06] md:hidden flex flex-col items-center justify-center gap-8 p-10"
                    >
                         <button 
                            className="absolute top-10 right-10 p-4 text-[#10b981]"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            <X className="w-8 h-8" />
                        </button>
                        {navLinks.map((link) => (
                            <Link 
                                key={link.name} 
                                href={link.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="text-3xl font-black text-white hover:text-[#10b981] tracking-widest uppercase font-mono"
                            >
                                {link.name}
                            </Link>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Login Modal - Forensic Style */}
            <AnimatePresence>
                {isLoginModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-[#050a06]/80 backdrop-blur-xl"
                            onClick={() => setIsLoginModalOpen(false)}
                        />
                        <motion.div 
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="relative w-full max-w-[450px] bg-[#080c08] border border-white/10 p-12 shadow-2xl rounded-[3rem] text-center overflow-hidden"
                        >
                             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#10b981] to-transparent opacity-40" />
                             
                            <button 
                                className="absolute top-8 right-8 p-2 text-white/20 hover:text-[#10b981] transition-all"
                                onClick={() => setIsLoginModalOpen(false)}
                            >
                                <X className="w-6 h-6" />
                            </button>
                            
                            <div className="mb-10">
                                <div className="inline-flex p-5 bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl mb-6 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                                    <Shield className="w-10 h-10 text-[#10b981]" />
                                </div>
                                <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight font-mono">
                                    {isRegisterMode ? 'SİSTEME KAYIT' : 'SİSTEME GİRİŞ'}
                                </h2>
                                <p className="text-[#10b981] text-[10px] font-black uppercase tracking-[0.4em] italic font-mono opacity-60">
                                    {isRegisterMode ? 'YENİ KULLANICI PROFİLİ OLUŞTURUN' : 'GÜVENLİ KİMLİK DOĞRULAMA'}
                                </p>
                            </div>

                            {authError && (
                                <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[9px] font-black text-left uppercase tracking-widest font-mono">
                                    [SYSTEM_ERROR]: {authError}
                                </div>
                            )}

                            <form onSubmit={handleAuth} className="space-y-6 text-left">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono ml-4">E-POSTA</label>
                                    <input 
                                        type="email" 
                                        required
                                        className="w-full px-6 py-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-[#10b981]/40 focus:bg-white/10 transition-all text-sm font-black font-mono placeholder:text-white/10"
                                        placeholder="user@factcheck.ai"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black text-white/30 uppercase tracking-widest font-mono ml-4">SECURE_HASH_KEY</label>
                                    <input 
                                        type="password" 
                                        required
                                        className="w-full px-6 py-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-[#10b981]/40 focus:bg-white/10 transition-all text-sm font-black font-mono placeholder:text-white/10"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                    />
                                </div>

                                <button 
                                    type="submit"
                                    disabled={authLoading}
                                    className="w-full mt-6 py-6 bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 text-[#050a06] text-xs font-black tracking-[0.5em] uppercase transition-all shadow-[0_0_30px_rgba(16,185,129,0.2)] rounded-2xl font-mono"
                                >
                                    {authLoading ? 'ESTABLISHING_CONNECTION...' : (isRegisterMode ? 'INITIALIZE_ACCOUNT' : 'AUTHORIZE_NODE')}
                                </button>
                            </form>

                            <div className="mt-10 pt-8 border-t border-white/5">
                                <button 
                                    onClick={() => setIsRegisterMode(!isRegisterMode)}
                                    className="text-[9px] font-black text-white/30 hover:text-[#10b981] uppercase tracking-[0.3em] transition-all font-mono"
                                >
                                    {isRegisterMode ? '>> BACK_TO_LOGIN' : '>> CREATE_NEW_ACCESS_NODE'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    )
}
