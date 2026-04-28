'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../utils/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, User, LogOut, Menu, X, ChevronDown, BookOpen, Activity, LayoutDashboard } from 'lucide-react'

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

    // Adaptive Theme Logic:
    // Homepage and Explore are Light. Verify is Dark.
    const isHomePage = pathname === '/'
    const isVerifyPage = pathname === '/verify'
    const isExplorePage = pathname === '/explore'
    
    // isDark means: Is the background behind the navbar currently dark?
    // In our new architecture, ONLY the Verify page (Forensic Workstation) was considered dark,
    // but we have transitioned all pages to a professional Light/Champagne theme for consistency.
    // However, if we still have any dark pages, we handle them here.
    const isDark = isVerifyPage && !isScrolled && false // Set to false because everything is light now

    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY
            
            // Show if scrolling up OR at the very top
            if (currentScrollY < lastScrollY || currentScrollY < 10) {
                setIsVisible(true)
            } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
                // Hide if scrolling down and passed 100px
                setIsVisible(false)
            }
            
            setLastScrollY(currentScrollY)
            setIsScrolled(currentScrollY > 20)
        }

        window.addEventListener('scroll', handleScroll)
        return () => {
            window.removeEventListener('scroll', handleScroll)
        }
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
        { name: 'Ana Akış', href: '/' },
        { name: 'Doğrulama Merkezi', href: '/verify' },
        { name: 'Keşfet', href: '/explore' },
    ]

    return (
        <>
            <nav 
                style={{ transform: isVisible ? 'translateY(0)' : 'translateY(-100%)', transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}
                className={`fixed top-0 left-0 right-0 z-50 flex justify-center py-6 ${isScrolled ? 'px-4' : 'px-0'}`}
            >
                <motion.div 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className={`flex items-center justify-between w-full max-w-[1240px] px-10 py-5 transition-all duration-500 
                        ${isScrolled 
                            ? 'bg-white/80 backdrop-blur-xl border border-slate-200 shadow-editorial md:rounded-full' 
                            : 'bg-transparent'}`}
                >
                    {/* Logo - Adaptive */}
                    <Link href="/" className="flex items-center gap-4 group">
                        <div className={`p-2 rounded-sm transition-colors duration-500 ${isDark ? 'bg-white' : 'bg-[#0A192F]'}`}>
                            <Shield className={`w-5 h-5 transition-colors duration-500 ${isDark ? 'text-[#0A192F]' : 'text-white'}`} />
                        </div>
                        <span className={`text-2xl font-bold tracking-tighter font-serif transition-colors duration-500 ${isDark ? 'text-white' : 'text-[#0A192F]'}`}>
                            FactCheck<span className="text-[#D97706]">.</span>
                        </span>
                    </Link>

                    {/* Desktop Menu - Adaptive */}
                    <div className="hidden md:flex items-center gap-4">
                        {navLinks.map((link) => (
                            <Link 
                                key={link.name} 
                                href={link.href}
                                className={`px-5 py-2 text-[13px] font-bold transition-all tracking-widest uppercase 
                                    ${isDark ? 'text-white/70 hover:text-white' : 'text-[#0A192F]/60 hover:text-[#D97706]'}`}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </div>

                    {/* Actions - Adaptive */}
                    <div className="flex items-center gap-8">
                        {user ? (
                            <div className="relative">
                                <button 
                                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                    className={`flex items-center gap-4 p-1.5 transition-all border-l pl-8 ${isDark ? 'border-white/10' : 'border-slate-100'}`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold uppercase italic transition-all overflow-hidden border-2 border-white shadow-sm ${isDark ? 'bg-white text-[#0A192F]' : 'bg-[#0A192F] text-white'}`}>
                                        {profile?.avatar_url ? (
                                            <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                        ) : (
                                            (profile?.full_name || user.email)?.substring(0, 1).toUpperCase()
                                        )}
                                    </div>
                                    <span className={`text-[11px] font-black hidden sm:inline uppercase tracking-[0.2em] ${isDark ? 'text-white' : 'text-[#0A192F]'}`}>
                                        {profile?.full_name || user.email?.split('@')[0]}
                                    </span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''} ${isDark ? 'text-white/40' : 'text-slate-400'}`} />
                                </button>
                                
                                <AnimatePresence>
                                    {isDropdownOpen && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            className="absolute right-0 mt-6 w-64 bg-white border border-slate-100 p-2 shadow-2xl rounded-2xl overflow-hidden"
                                        >
                                            <div className="px-6 py-5 border-b border-slate-50 mb-1 bg-slate-50/50">
                                                <p className="text-[9px] text-[#B59954] font-black uppercase tracking-[0.3em] mb-2">Akredite Analist</p>
                                                <p className="text-[11px] text-[#0A192F] truncate font-black uppercase">
                                                    {profile?.full_name || user.email?.split('@')[0]}
                                                </p>
                                            </div>
                                            
                                            <Link 
                                                href="/dashboard"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-[#0A192F] hover:bg-slate-50 transition-colors text-[10px] font-black uppercase tracking-widest border-b border-slate-50 group"
                                            >
                                                <LayoutDashboard className="w-4 h-4 text-[#B59954] group-hover:scale-110 transition-transform" /> Kontrol Paneli
                                            </Link>

                                            <Link 
                                                href="/profile"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-[#0A192F] hover:bg-slate-50 transition-colors text-[10px] font-black uppercase tracking-widest border-b border-slate-50 group"
                                            >
                                                <User className="w-4 h-4 text-[#B59954] group-hover:scale-110 transition-transform" /> Profil Ayarları
                                            </Link>

                                            <button 
                                                onClick={() => signOut()}
                                                className="w-full flex items-center gap-3 px-6 py-4 text-red-600 hover:bg-red-50 transition-colors text-[10px] font-black uppercase tracking-widest"
                                            >
                                                <LogOut className="w-4 h-4" /> Güvenli Çıkış
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <div className="flex items-center gap-8">
                                <button 
                                    onClick={() => { setIsRegisterMode(false); setIsLoginModalOpen(true); }}
                                    className={`hidden md:block text-[11px] font-bold tracking-widest uppercase transition-colors 
                                        ${isDark ? 'text-white/60 hover:text-white' : 'text-[#0A192F]/60 hover:text-[#D97706]'}`}
                                >
                                    Login
                                </button>
                                <button 
                                    onClick={() => { setIsRegisterMode(true); setIsLoginModalOpen(true); }}
                                    className={`px-10 py-3.5 text-[11px] font-bold tracking-[0.3em] uppercase transition-all shadow-lg hover:scale-105 active:scale-95
                                        ${isDark ? 'bg-white text-[#0A192F] hover:bg-[#D97706] hover:text-white' : 'bg-[#0A192F] text-white hover:bg-[#D97706]'}`}
                                >
                                    Get Started
                                </button>
                            </div>
                        )}
                        
                        <button 
                            className={`md:hidden p-2 transition-colors ${isDark ? 'text-white' : 'text-[#0A192F]'}`}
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
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-40 bg-white md:hidden flex flex-col items-center justify-center gap-8"
                    >
                        {navLinks.map((link) => (
                            <Link 
                                key={link.name} 
                                href={link.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="text-4xl font-bold font-serif text-[#09090B] hover:text-[#D97706]"
                            >
                                {link.name}
                            </Link>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Login Modal - Editorial Style */}
            <AnimatePresence>
                {isLoginModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-[#09090B]/60 backdrop-blur-sm"
                            onClick={() => setIsLoginModalOpen(false)}
                        />
                        <motion.div 
                            initial={{ scale: 0.98, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.98, opacity: 0 }}
                            className="relative w-full max-w-[400px] bg-white border border-slate-200 p-12 shadow-editorial text-center"
                        >
                            <button 
                                className="absolute top-6 right-6 p-2 text-slate-300 hover:text-red-700"
                                onClick={() => setIsLoginModalOpen(false)}
                            >
                                <X className="w-5 h-5" />
                            </button>
                            
                            <div className="mb-10">
                                <div className="inline-flex p-4 bg-slate-50 border border-slate-100 rounded-sm mb-6">
                                    <Shield className="w-8 h-8 text-[#09090B]" />
                                </div>
                                <h2 className="text-3xl font-bold font-serif text-[#09090B] mb-2">
                                    {isRegisterMode ? 'Yeni Kayıt' : 'Akreditasyon'}
                                </h2>
                                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] italic">
                                    {isRegisterMode ? 'Bağımsız Analist Topluluğuna Katılın' : 'Bağımsız Haber Analizi Yetkilendirmesi'}
                                </p>
                            </div>

                            {authError && (
                                <div className="mb-6 p-3 bg-red-50 border-l-4 border-red-700 text-red-700 text-[10px] font-bold text-left uppercase tracking-tighter">
                                    Hata: {authError}
                                </div>
                            )}

                            <form onSubmit={handleAuth} className="space-y-4 text-left">
                                <div>
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Resmi E-posta Adresi</label>
                                    <input 
                                        type="email" 
                                        required
                                        className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-none text-[#09090B] outline-none focus:border-[#D97706] transition-all text-sm font-bold placeholder:text-slate-400"
                                        placeholder="ornek@haber.com"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Şifreleme</label>
                                    <input 
                                        type="password" 
                                        required
                                        className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-none text-[#09090B] outline-none focus:border-[#D97706] transition-all text-sm font-bold placeholder:text-slate-400"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                    />
                                </div>

                                <button 
                                    type="submit"
                                    disabled={authLoading}
                                    className="w-full mt-6 py-5 bg-[#09090B] hover:bg-[#D97706] disabled:opacity-50 text-white text-xs font-bold tracking-[0.4em] uppercase transition-all shadow-md"
                                >
                                    {authLoading ? 'Veritabanı Sorgulanıyor...' : (isRegisterMode ? 'Hesap Oluştur' : 'Sisteme Bağlan')}
                                </button>
                            </form>

                            <div className="mt-8 pt-6 border-t border-slate-50">
                                <button 
                                    onClick={() => setIsRegisterMode(!isRegisterMode)}
                                    className="text-[10px] font-bold text-slate-400 hover:text-[#D97706] uppercase tracking-widest transition-colors"
                                >
                                    {isRegisterMode ? 'Zaten hesabınız var mı? Giriş Yapın' : 'Henüz hesabınız yok mu? Kayıt Olun'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    )
}
