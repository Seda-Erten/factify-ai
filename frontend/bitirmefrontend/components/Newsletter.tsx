'use client'

export default function Newsletter() {
    return (
        <section className="relative py-32 bg-white/40 backdrop-blur-md z-20 border-t border-white/60 overflow-hidden">
            <div className="absolute inset-0 opacity-[0.1]" 
                 style={{ backgroundImage: 'radial-gradient(circle, #B59954 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                 
            <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
                <h3 className="text-4xl font-bold text-[#2D2D44] mb-6 uppercase tracking-widest font-mono drop-shadow-sm">Platforma Katılın</h3>
                <p className="text-[#5C5C7A] font-medium text-lg mb-12 max-w-2xl mx-auto leading-relaxed">Sistemimize kayıt olarak anlık çapraz kaynak incelemelerine, veri seti özetlerine ve yapay zeka doğrulama raporlarına doğrudan erişim sağlayın.</p>
                <form className="flex flex-col sm:flex-row mx-auto max-w-lg bg-white/80 backdrop-blur-xl border border-white p-2 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.06)] focus-within:border-[#D4B773] focus-within:ring-4 focus-within:ring-[#D4B773]/30 transition-all">
                    <input type="email" placeholder="Kurumsal e-posta adresiniz..." className="flex-1 bg-transparent px-6 py-4 sm:py-0 text-[#2D2D44] font-bold outline-none placeholder-[#A5A5C0] font-mono" />
                    <button className="bg-gradient-to-r from-[#FDF0CA] to-[#B59954] hover:opacity-90 rounded-full text-[#2D2D44] font-black px-10 py-5 text-[11px] uppercase tracking-[0.2em] flex justify-center items-center gap-2 shadow-md transition-opacity">
                        ABONE OL
                    </button>
                </form>
                <p className="mt-8 text-[11px] font-bold text-[#A5A5C0] font-mono uppercase tracking-[0.2em]">Alpha_Stage_Protocol // Güvenli Veri Aktarımı</p>
            </div>
        </section>
    )
}
