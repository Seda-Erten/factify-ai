'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Database, Cpu, Share2, Globe, ShieldCheck } from 'lucide-react'
import { getGlobalStats, getSources } from '../utils/supabase-helpers'

export default function SourcesShowcase() {
    const [stats, setStats] = useState<any>(null)
    const [activeSources, setActiveSources] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchData() {
            try {
                const [s, src] = await Promise.all([
                    getGlobalStats(),
                    getSources()
                ])
                setStats(s)
                setActiveSources(src.slice(0, 6)) // Show first 6 sources
            } catch (err) {
                console.error('SourcesShowcase fetchData error:', err)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [])

    return (
        <section className="relative py-20 z-10 bg-[#050a06] border-t border-white/5 overflow-hidden">
            {/* Tactical Grid Overlay */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none" 
              style={{ 
                backgroundImage: 'linear-gradient(rgba(16,185,129,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.2) 1px, transparent 1px)', 
                backgroundSize: '40px 40px' 
              }} 
            />
            
            <div className="max-w-7xl mx-auto px-6 md:px-14 relative z-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-12 border-b border-white/5 pb-12">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_8px_#10b981]" />
                            <p className="text-[11px] font-black text-[#10b981] uppercase tracking-[0.4em] font-mono">Veri Kaynaklarımız</p>
                        </div>
                        <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-none uppercase">
                            Bilgi Kaynak <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic lowercase font-normal">Ekosistemi.</span>
                        </h2>
                    </div>
                    <div className="flex gap-16 font-mono">
                        <div className="flex flex-col">
                            <span className="text-2xl font-black text-white mb-2 shadow-[0_0_20px_rgba(255,255,255,0.05)]">
                                {stats ? (stats.totalNews > 1000 ? (stats.totalNews / 1000).toFixed(1) + 'K' : stats.totalNews) : '...'}
                            </span>
                            <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">HABER_VERİSİ</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-2xl font-black text-[#10b981] mb-2 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                                {stats ? stats.totalSources : '...'}
                            </span>
                            <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">AKTİF_KAYNAK</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-white/5 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-3xl shadow-2xl">
                    {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="bg-white/[0.01] p-12 animate-pulse border-r border-white/5" />
                        ))
                    ) : activeSources.map((source, idx) => (
                        <motion.div 
                            key={source.id}
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ delay: idx * 0.05 }}
                            className="bg-white/[0.01] p-6 flex flex-col items-center justify-center text-center group cursor-pointer hover:bg-white/[0.03] transition-all duration-500 border-r border-white/5 last:border-0"
                        >
                            <div className="w-3 h-3 rounded-full bg-emerald-500 mb-6 shadow-[0_0_10px_#10b981] group-hover:scale-150 transition-transform" />
                            <h4 className="text-white/60 text-[11px] font-black uppercase tracking-widest mb-3 group-hover:text-[#10b981] transition-colors">{source.name}</h4>
                            <span className="text-[9px] font-bold font-mono text-white/20 uppercase tracking-widest">AKTİF</span>
                        </motion.div>
                    ))}
                </div>

                <div className="mt-12 grid md:grid-cols-3 gap-16 pt-10 border-t border-white/5">
                    <div className="flex gap-6 group">
                        <div className="w-14 h-14 bg-white/[0.02] backdrop-blur-3xl rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/5 shadow-2xl group-hover:border-[#10b981]/40 transition-all">
                            <Database className="w-6 h-6 text-[#10b981]" />
                        </div>
                        <div>
                            <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-3 font-mono">Vektörel Bellek</h5>
                            <p className="text-white/40 text-sm font-medium leading-relaxed">Tüm haber verileri pgvector altyapısı ile semantik uzayda eş zamanlı işlenir.</p>
                        </div>
                    </div>
                    <div className="flex gap-6 group">
                        <div className="w-14 h-14 bg-white/[0.02] backdrop-blur-3xl rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/5 shadow-2xl group-hover:border-[#10b981]/40 transition-all">
                            <Cpu className="w-6 h-6 text-emerald-500" />
                        </div>
                        <div>
                            <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-3 font-mono">Yapay Zeka Analizi</h5>
                            <p className="text-white/40 text-sm font-medium leading-relaxed">Gelişmiş NLI motoru, her iddia için detaylı doğruluk testi uygular.</p>
                        </div>
                    </div>
                    <div className="flex gap-6 group">
                        <div className="w-14 h-14 bg-white/[0.02] backdrop-blur-3xl rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/5 shadow-2xl group-hover:border-[#10b981]/40 transition-all">
                            <Share2 className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                            <h5 className="text-white text-[13px] font-black uppercase tracking-widest mb-3 font-mono">Global Kaynaklar</h5>
                            <p className="text-white/40 text-sm font-medium leading-relaxed">AP, Reuters ve Anadolu Ajansı gibi global haber ağları ile 7/24 senkronizasyon.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
