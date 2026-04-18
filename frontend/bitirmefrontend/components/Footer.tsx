'use client'
import Link from 'next/link'
import { ShieldCheck, Globe, Share2, MessageSquare } from 'lucide-react'

export default function Footer() {
    return (
        <footer className="bg-white/60 backdrop-blur-xl pt-24 pb-12 px-6 md:px-14 border-t border-white relative overflow-hidden">
            {/* Subtle Texture for the light base */}
            <div className="absolute inset-0 opacity-20" 
                 style={{ backgroundImage: 'radial-gradient(circle, #FDF0CA 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

            <div className="max-w-7xl mx-auto relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
                    {/* Brand */}
                    <div className="flex flex-col gap-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-md border border-white">
                                <ShieldCheck className="w-7 h-7 text-[#B59954]" />
                            </div>
                            <span className="text-2xl font-black text-[#2D2D44] uppercase tracking-widest font-mono">Fact<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4B773] to-[#B59954]">Check</span></span>
                        </div>
                        <p className="text-[#5C5C7A] text-sm leading-relaxed pr-10 font-medium">
                            Küresel ekosistemdeki dezenformasyonu zarafet ve doğrulukla tespit eden yapay zeka istihbarat platformu.
                        </p>
                        <div className="flex gap-5 mt-4">
                            <Globe className="w-6 h-6 text-[#A5A5C0] hover:text-[#B59954] cursor-pointer transition-colors" />
                            <Share2 className="w-6 h-6 text-[#A5A5C0] hover:text-[#B59954] cursor-pointer transition-colors" />
                            <MessageSquare className="w-6 h-6 text-[#A5A5C0] hover:text-[#B59954] cursor-pointer transition-colors" />
                        </div>
                    </div>

                    {/* Navigation */}
                    <div>
                        <h4 className="text-[#2D2D44] text-[11px] font-black uppercase tracking-widest mb-8 font-mono">Platform</h4>
                        <ul className="flex flex-col gap-5">
                            <li><Link href="/explore" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">Veri Arşivi</Link></li>
                            <li><Link href="/verify" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">Yeni Analiz Başlat</Link></li>
                            <li><Link href="/explore?cat=politik" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">Siyasi Doğrulama</Link></li>
                        </ul>
                    </div>

                    {/* Methodology */}
                    <div>
                        <h4 className="text-[#2D2D44] text-[11px] font-black uppercase tracking-widest mb-8 font-mono">Metodoloji</h4>
                        <ul className="flex flex-col gap-5">
                            <li><Link href="#" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">NLI Çelişki Analizi</Link></li>
                            <li><Link href="#" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">Vektörel Benzerlik</Link></li>
                            <li><Link href="#" className="text-[#5C5C7A] hover:text-[#B59954] text-sm transition-colors font-bold">Bağımsız Kaynak Skoru</Link></li>
                        </ul>
                    </div>

                    {/* Tech Stack */}
                    <div>
                        <h4 className="text-[#2D2D44] text-[11px] font-black uppercase tracking-widest mb-8 font-mono">Sistem Durumu</h4>
                        <div className="bg-white/50 p-6 border border-white rounded-2xl shadow-sm">
                            <div className="flex items-center gap-3 mb-4 bg-white/80 px-4 py-3 rounded-xl border border-white shadow-sm">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.5)] animate-pulse" />
                                <span className="text-[#2D2D44] text-[11px] font-bold tracking-widest uppercase font-mono">Ana_Sunucu // Aktif</span>
                            </div>
                            <div className="flex items-center gap-3 bg-white/80 px-4 py-3 rounded-xl border border-white shadow-sm">
                                <div className="w-2.5 h-2.5 rounded-full bg-[#B59954] shadow-[0_0_15px_rgba(143,177,232,0.5)] animate-pulse" />
                                <span className="text-[#2D2D44] text-[11px] font-bold tracking-widest uppercase font-mono">YZ_Modeli // Hazır</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-12 border-t border-white/50 flex flex-col md:flex-row justify-between items-center gap-8">
                    <p className="text-[10px] font-black text-[#A5A5C0] uppercase tracking-[0.2em] font-mono">
                        © 2026 FactCheck Intelligence // Doğruluk Prensibi
                    </p>
                    <div className="flex gap-12 text-[10px] font-black text-[#A5A5C0] uppercase tracking-widest font-mono">
                        <span className="hover:text-[#B59954] cursor-pointer transition-colors">Kullanım Koşulları</span>
                        <span className="hover:text-[#B59954] cursor-pointer transition-colors">Mimari</span>
                    </div>
                </div>
            </div>
        </footer>
    )
}
