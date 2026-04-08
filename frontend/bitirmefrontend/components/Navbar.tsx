'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../utils/supabase'

const ShieldIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" stroke="rgba(99,102,241,0.8)" />
    </svg>
)

export default function Navbar() {
    const [user, setUser] = useState<any>(null)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [authLoading, setAuthLoading] = useState(false)
    const [authError, setAuthError] = useState<string | null>(null)
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)

    const getUsername = (email: string) => {
        if (!email) return 'Kullanıcı'
        const parts = email.split('@')
        return parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
    }

    const getInitials = (email: string) => {
        if (!email) return 'FC'
        return email.substring(0, 2).toUpperCase()
    }

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user || null)
        })
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null)
        })
        return () => subscription.unsubscribe()
    }, [])

    useEffect(() => {
        const handleScroll = () => {
            const h = document.getElementById('header')
            if (h) { window.scrollY > 50 ? h.classList.add('scrolled') : h.classList.remove('scrolled') }
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const openLogin = () => { setAuthError(null); document.getElementById('loginModal')?.classList.add('active') }
    const closeLogin = (e?: React.MouseEvent) => {
        if (!e || (e.target as HTMLElement).id === 'loginModal') {
            document.getElementById('loginModal')?.classList.remove('active')
            setAuthError(null)
        }
    }

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!email.trim() || !password.trim()) { setAuthError('Lütfen e-posta ve şifre girin.'); return }
        setAuthLoading(true); setAuthError(null)
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setAuthError(error.message)
        else closeLogin()
        setAuthLoading(false)
    }

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!email.trim() || !password.trim()) { setAuthError('Lütfen e-posta ve şifre girin.'); return }
        setAuthLoading(true); setAuthError(null)
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) setAuthError(error.message)
        else setAuthError('Kayıt başarılı! Lütfen giriş yapın.')
        setAuthLoading(false)
    }

    const handleSignOut = async () => { await supabase.auth.signOut() }

    return (
        <>
            <header className="header" id="header">
                <Link href="/" className="logo">
                    <div className="logo-icon"><ShieldIcon /></div>
                    FactCheck<span>-AI</span>
                </Link>
                <nav className="nav-main">
                    <Link href="/" className="nav-link">Ana Sayfa</Link>
                    <Link href="/verify" className="nav-link">Doğrulama</Link>
                    <Link href="/explore" className="nav-link">Keşfet</Link>
                </nav>
                <div className="header-actions">
                    {user ? (
                        <div style={{ position: 'relative' }}>
                            <button
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                                    padding: '5px 14px 5px 5px', borderRadius: '100px', cursor: 'pointer', color: '#F1F5F9',
                                    transition: 'all 0.2s', fontFamily: 'var(--font)', fontSize: '0.8125rem'
                                }}
                                className="profile-btn"
                            >
                                <div style={{
                                    width: '28px', height: '28px', borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #6366F1, #818CF8)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.6875rem', fontWeight: 700
                                }}>
                                    {getInitials(user.email)}
                                </div>
                                <span style={{ fontWeight: 500 }}>{getUsername(user.email)}</span>
                            </button>

                            {isDropdownOpen && (
                                <div style={{
                                    position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                                    background: 'rgba(17,22,35,0.95)', backdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px',
                                    padding: '6px', minWidth: '180px',
                                    boxShadow: '0 12px 40px rgba(0,0,0,0.6)', zIndex: 100,
                                }}>
                                    <div style={{ padding: '8px 10px', borderBottom: '1px solid rgba(255,255,255,0.04)', marginBottom: '4px' }}>
                                        <div style={{ fontSize: '0.6875rem', color: '#475569' }}>Giriş yapıldı</div>
                                        <div style={{ fontSize: '0.8125rem', color: '#F1F5F9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div>
                                    </div>
                                    <button onClick={handleSignOut} className="dropdown-item" style={{
                                        width: '100%', textAlign: 'left', background: 'transparent', border: 'none',
                                        color: '#EF4444', padding: '8px 10px', borderRadius: '8px', cursor: 'pointer',
                                        fontSize: '0.8125rem', fontFamily: 'var(--font)'
                                    }}>
                                        Çıkış Yap
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <button className="btn-ghost" onClick={openLogin}>Giriş Yap</button>
                            <button className="btn-primary" onClick={openLogin}>Başla</button>
                        </>
                    )}
                </div>
            </header>

            {/* Login Modal */}
            <div className="modal-overlay" id="loginModal" onClick={closeLogin}>
                <div className="modal-box">
                    <button className="modal-close" type="button" onClick={() => closeLogin()}>✕</button>
                    <div className="modal-header">
                        <h2>Hoş Geldiniz</h2>
                        <p>Devam etmek için giriş yapın</p>
                    </div>

                    {authError && <div style={{ background: 'rgba(239,68,68,0.08)', color: '#FCA5A5', padding: '8px 12px', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.8125rem', textAlign: 'center', border: '1px solid rgba(239,68,68,0.15)' }}>{authError}</div>}

                    <div className="form-group">
                        <label>E-posta</label>
                        <input type="email" className="form-input" placeholder="E-posta adresiniz" value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label>Şifre</label>
                        <input type="password" className="form-input" placeholder="Şifreniz" value={password} onChange={e => setPassword(e.target.value)} />
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '1rem' }}>
                        <button type="button" className="login-btn" style={{ flex: 1 }} onClick={handleLogin} disabled={authLoading}>
                            {authLoading ? 'İşleniyor...' : 'Giriş Yap'}
                        </button>
                        <button type="button" className="btn-ghost" style={{ flex: 1, border: '1px solid rgba(255,255,255,0.08)' }} onClick={handleRegister} disabled={authLoading}>
                            Kayıt Ol
                        </button>
                    </div>

                    <div className="modal-divider">veya</div>
                    <div className="social-login">
                        <button className="social-btn">G</button>
                        <button className="social-btn">f</button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .profile-btn:hover { background: rgba(255,255,255,0.08) !important; }
                .dropdown-item:hover { background: rgba(255,255,255,0.04) !important; }
            `}</style>
        </>
    )
}
