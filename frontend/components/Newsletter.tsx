'use client'

import { Shield, Send } from 'lucide-react'

export default function Newsletter() {
    return (
        <section className="relative py-16 bg-[#050a06] z-20 border-t border-white/5 overflow-hidden">
            {/* Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#10b981]/5 blur-[120px] rounded-full pointer-events-none" />
            
            <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
                <div className="inline-flex p-3 bg-[#10b981]/10 border border-[#10b981]/20 rounded-2xl mb-6 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                    <Shield className="w-7 h-7 text-[#10b981]" />
                </div>
                
                <h3 className="text-3xl md:text-4xl font-black text-white mb-4 uppercase tracking-tighter font-mono">Platforma Katılın</h3>
                <p className="text-white/40 font-medium text-base mb-8 max-w-2xl mx-auto leading-relaxed">
                    Sistemimize kayıt olarak anlık çapraz kaynak incelemelerine, veri seti özetlerine ve yapay zeka doğrulama raporlarına doğrudan erişim sağlayın.
                </p>
                
                <form className="flex flex-col sm:flex-row mx-auto max-w-xl bg-white/[0.02] backdrop-blur-3xl border border-white/5 p-2 rounded-3xl shadow-2xl focus-within:border-[#10b981]/40 transition-all group">
                    <input 
                        type="email" 
                        placeholder="Kurumsal e-posta adresiniz..." 
                        className="flex-1 bg-transparent px-8 py-5 text-white font-black outline-none placeholder:text-white/10 font-mono text-sm" 
                    />
                    <button className="bg-[#10b981] hover:bg-[#34d399] rounded-2xl text-[#050a06] font-black px-12 py-5 text-[11px] uppercase tracking-[0.3em] flex justify-center items-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-all active:scale-95 font-mono">
                        ABONE_OL <Send className="w-4 h-4" />
                    </button>
                </form>
            </div>
        </section>
    )
}
