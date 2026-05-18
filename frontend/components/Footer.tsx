'use client'
import Link from 'next/link'
import { Shield, ArrowRight, ArrowUp } from 'lucide-react'
import { motion } from 'framer-motion'

// Custom Brand Icons (SVG)
const XIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
)
const LinkedinIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
)
const DiscordIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037 19.736 19.736 0 0 0-4.885 1.515.069.069 0 0 0-.032.027C.533 9.048-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.23 10.23 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.419-2.157 2.419zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42.01 1.333-.946 2.419-2.157 2.419z"/></svg>
)

export default function Footer() {
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <footer className="bg-[#020402] pt-24 pb-12 px-6 md:px-14 border-t border-white/5 relative overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-px bg-gradient-to-r from-transparent via-[#10b981]/20 to-transparent" />
            
            <div className="max-w-7xl mx-auto relative z-10">
                {/* TOP SECTION: PLATFORMA KATILIN (Subscription) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 mb-24 items-start">
                    <div className="space-y-6">
                        <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter leading-none">
                            Platforma Katılın
                        </h2>
                        <p className="text-white/50 text-lg md:text-xl font-medium leading-relaxed max-w-xl">
                            Sistemimize kayıt olarak anlık çapraz kaynak incelemelerine, veri seti özetlerine ve yapay zeka doğrulama raporlarına doğrudan erişim sağlayın.
                        </p>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div className="relative group max-w-md lg:max-w-none">
                            <input 
                                type="email" 
                                placeholder="Kurumsal e-posta adresiniz..."
                                className="w-full bg-white/[0.02] border border-white/10 rounded-2xl px-8 py-6 text-white outline-none focus:border-[#10b981]/40 focus:bg-white/[0.04] transition-all font-bold placeholder:text-white/20"
                            />
                            <button className="absolute right-3 top-3 bottom-3 px-8 bg-[#10b981] hover:bg-[#34d399] text-[#050a06] rounded-xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 flex items-center gap-2">
                                ABONE OL <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* MIDDLE SECTION: LINKS & BRAND */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-12 border-t border-white/5 pt-20 mb-20">
                    <div className="col-span-2 lg:col-span-4 space-y-8">
                        <Link href="/" className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#10b981]/10 rounded-xl flex items-center justify-center border border-[#10b981]/20 hover:border-[#10b981]/40 transition-all">
                                <svg className="w-5 h-5 text-[#10b981]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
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
                        <p className="text-white/40 text-sm leading-relaxed font-medium max-w-xs">
                            Küresel bilgi kirliliğine karşı yapay zeka tabanlı ileri düzey doğrulama ve analiz çözümleri sunan istihbarat platformu.
                        </p>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                        <h4 className="text-white text-xs font-black uppercase tracking-[0.2em]">Keşfet</h4>
                        <ul className="space-y-4">
                            {['Haber Akışı', 'Doğrulama Merkezi', 'Analiz Paneli', 'API Dokümantasyonu'].map((item) => (
                                <li key={item}><Link href="#" className="text-white/40 hover:text-[#10b981] text-[13px] font-bold transition-colors">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                        <h4 className="text-white text-xs font-black uppercase tracking-[0.2em]">Kurumsal</h4>
                        <ul className="space-y-4">
                            {['Yöntemlerimiz', 'Etik İlkeler', 'Hakkımızda', 'İletişim'].map((item) => (
                                <li key={item}><Link href="#" className="text-white/40 hover:text-[#10b981] text-[13px] font-bold transition-colors">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="col-span-2 lg:col-span-4 flex flex-col items-start lg:items-end gap-8">
                        <div className="flex gap-4">
                            {[XIcon, LinkedinIcon, DiscordIcon].map((Icon, i) => (
                                <button key={i} className="w-12 h-12 rounded-xl bg-white/[0.02] border border-white/10 flex items-center justify-center text-white/30 hover:text-[#10b981] hover:border-[#10b981]/30 transition-all group">
                                    <Icon />
                                </button>
                            ))}
                        </div>
                        <button 
                            onClick={scrollToTop}
                            className="w-12 h-12 rounded-full bg-white/[0.02] border border-white/10 flex items-center justify-center text-white/20 hover:text-[#10b981] transition-all"
                        >
                            <ArrowUp className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* BOTTOM SECTION */}
                <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                    <p className="text-[11px] font-bold text-white/20 uppercase tracking-widest font-mono">
                        © 2026 Factify AI Doğrulama Sistemi
                    </p>
                    <div className="flex gap-10 text-[11px] font-bold text-white/20 uppercase tracking-widest font-mono">
                        <Link href="#" className="hover:text-white transition-colors">Kullanım Şartları</Link>
                        <Link href="#" className="hover:text-white transition-colors">Gizlilik Politikası</Link>
                        <Link href="#" className="hover:text-white transition-colors">Çerez Ayarları</Link>
                    </div>
                </div>
            </div>
        </footer>
    )
}
