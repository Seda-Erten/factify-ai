'use client'
import { motion } from 'framer-motion'
import { Database, Cpu, Share2 } from 'lucide-react'

const sources = [
    { name: 'BBC World', status: 'AKTİF', color: 'bg-rose-400' },
    { name: 'Reuters', status: 'SENKRON', color: 'bg-[#F2D5D4]' },
    { name: 'Anadolu Ajansı', status: 'GÜVENLİ', color: 'bg-[#D4B773]' },
    { name: 'Associated Press', status: 'AKTİF', color: 'bg-emerald-400' },
    { name: 'TRT Haber', status: 'DOĞRULANDI', color: 'bg-[#B59954]' },
    { name: 'Hürriyet', status: 'AKIŞTA', color: 'bg-[#A5A5C0]' }
]

export default function SourcesShowcase() {
    return (
        <section className="relative py-32 z-10 bg-white/40 backdrop-blur-md border-t border-white/50 overflow-hidden">
            <div className="absolute left-[34px] md:left-[64px] xl:left-[112px] top-0 bottom-0 w-px bg-white/60 z-0" />
            
            <div className="absolute inset-0 opacity-10 pointer-events-none" 
                 style={{ backgroundImage: 'radial-gradient(circle, #D4B773 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            
            <div className="max-w-7xl mx-auto px-6 md:px-14 pl-16 md:pl-28 xl:pl-44 relative z-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-24 gap-12">
                    <div>
                        <p className="text-[11px] font-black text-[#B59954] uppercase tracking-[0.3em] mb-6 font-mono drop-shadow-sm">Veri Kaynaklarımız</p>
                        <h2 className="text-4xl md:text-5xl font-bold text-[#2D2D44] tracking-tight leading-none" style={{ fontFamily: 'Georgia, serif' }}>
                            Bilgi Kaynak <span className="italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-[#D4B773] to-[#B59954]">Ekosistemi.</span>
                        </h2>
                    </div>
                    <div className="flex gap-16 font-mono">
                        <div className="flex flex-col">
                            <span className="text-4xl font-black text-[#2D2D44] mb-2 drop-shadow-sm">2.4M</span>
                            <span className="text-[10px] font-bold text-[#A5A5C0] uppercase tracking-widest">HABER_VERİSİ</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-4xl font-black text-[#B59954] mb-2 drop-shadow-sm">12</span>
                            <span className="text-[10px] font-bold text-[#A5A5C0] uppercase tracking-widest">AKTİF_KANAL</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-white/50 border border-white shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-3xl overflow-hidden backdrop-blur-xl">
                    {sources.map((source, idx) => (
                        <motion.div 
                            key={source.name}
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ delay: idx * 0.05 }}
                            className="bg-white/80 p-10 flex flex-col items-center justify-center text-center group cursor-pointer hover:bg-white transition-all duration-500"
                        >
                            <div className={`w-3.5 h-3.5 rounded-full ${source.color} mb-6 shadow-md shadow-current group-hover:scale-150 transition-transform`} />
                            <h4 className="text-[#2C2C3E] text-[11px] font-black uppercase tracking-widest mb-3 group-hover:text-[#B59954] transition-colors">{source.name}</h4>
                            <span className="text-[9px] font-bold font-mono text-[#A5A5C0] uppercase tracking-widest">{source.status}</span>
                        </motion.div>
                    ))}
                </div>

                <div className="mt-24 grid md:grid-cols-3 gap-16 pt-16 border-t border-white/60">
                    <div className="flex gap-6 group">
                        <div className="w-16 h-16 bg-white/80 backdrop-blur-md rounded-2xl flex items-center justify-center flex-shrink-0 border border-white shadow-sm group-hover:border-[#D4B773] group-hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] transition-all">
                            <Database className="w-7 h-7 text-[#B59954]" />
                        </div>
                        <div>
                            <h5 className="text-[#2D2D44] text-[13px] font-black uppercase tracking-widest mb-3">Vektörel Bellek</h5>
                            <p className="text-[#5C5C7A] text-sm font-medium leading-relaxed">Tüm haber verileri pgvector altyapısı ile semantik uzayda eş zamanlı işlenir.</p>
                        </div>
                    </div>
                    <div className="flex gap-6 group">
                        <div className="w-16 h-16 bg-white/80 backdrop-blur-md rounded-2xl flex items-center justify-center flex-shrink-0 border border-white shadow-sm group-hover:border-[#D4B773] group-hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] transition-all">
                            <Cpu className="w-7 h-7 text-[#D4B773]" />
                        </div>
                        <div>
                            <h5 className="text-[#2D2D44] text-[13px] font-black uppercase tracking-widest mb-3">Yapay Zeka Analizi</h5>
                            <p className="text-[#5C5C7A] text-sm font-medium leading-relaxed">Gelişmiş NLI motoru, her iddia için detaylı doğruluk testi uygular.</p>
                        </div>
                    </div>
                    <div className="flex gap-6 group">
                        <div className="w-16 h-16 bg-white/80 backdrop-blur-md rounded-2xl flex items-center justify-center flex-shrink-0 border border-white shadow-sm group-hover:border-[#D4B773] group-hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] transition-all">
                            <Share2 className="w-7 h-7 text-[#F2D5D4]" />
                        </div>
                        <div>
                            <h5 className="text-[#2D2D44] text-[13px] font-black uppercase tracking-widest mb-3">Global Kaynaklar</h5>
                            <p className="text-[#5C5C7A] text-sm font-medium leading-relaxed">AP, Reuters ve Anadolu Ajansı gibi global haber ağları ile 7/24 senkronizasyon.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
