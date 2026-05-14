'use client'

import { motion } from 'framer-motion'
import { ShieldCheck, Clock, ArrowRight, ExternalLink, Zap } from 'lucide-react'

interface NewsCardProps {
    item: {
        id: string | number
        title: string
        category: string
        image_url?: string
        source_name?: string
        score?: number
        timestamp?: string | number
        interactions?: number
        url?: string
    }
    variant?: 'user' | 'popular' | 'trend'
}

export default function NewsCard({ item, variant = 'trend' }: NewsCardProps) {
    const isUser = variant === 'user'
    const scoreColor = (item.score || 0) > 70 ? 'text-emerald-400' : (item.score || 0) > 40 ? 'text-amber-400' : 'text-rose-400'
    const scoreBg = (item.score || 0) > 70 ? 'bg-emerald-500/10' : (item.score || 0) > 40 ? 'bg-amber-500/10' : 'bg-rose-500/10'

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -5 }}
            className="group relative bg-[#0a110b]/40 backdrop-blur-md border border-white/5 rounded-3xl overflow-hidden hover:border-[#10b981]/30 transition-all duration-500 shadow-2xl"
        >
            {/* Image Section */}
            <div className="relative h-48 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a110b] to-transparent z-10 opacity-60" />
                {item.image_url ? (
                    <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700 opacity-70 group-hover:opacity-100"
                    />
                ) : (
                    <div className="w-full h-full bg-[#10b981]/5 flex items-center justify-center">
                        <Zap className="w-12 h-12 text-[#10b981]/10" />
                    </div>
                )}
                
                {/* Category Badge */}
                <div className="absolute top-4 left-4 z-20">
                    <span className="px-3 py-1 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-[9px] font-black text-white/80 uppercase tracking-widest font-mono">
                        {item.category}
                    </span>
                </div>

                {/* Score Badge (for User Analyses) */}
                {isUser && item.score !== undefined && (
                    <div className={`absolute top-4 right-4 z-20 px-3 py-1 ${scoreBg} border border-white/5 rounded-full backdrop-blur-md`}>
                        <div className="flex items-center gap-1.5">
                            <ShieldCheck className={`w-3 h-3 ${scoreColor}`} />
                            <span className={`text-[10px] font-bold ${scoreColor}`}>%{item.score} GÜVEN</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Content Section */}
            <div className="p-6">
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-[10px] font-black text-[#10b981] uppercase tracking-tighter font-mono">{item.source_name || 'Global Kaynak'}</span>
                    <span className="w-1 h-1 rounded-full bg-white/10" />
                    <div className="flex items-center gap-1 text-white/30 text-[9px] font-mono">
                        <Clock className="w-2.5 h-2.5" />
                        {item.timestamp || (item as any).published_at ? new Date(item.timestamp || (item as any).published_at).toLocaleDateString('tr-TR') : 'Canlı'}
                    </div>
                </div>

                <h3 className="text-sm font-bold text-white/90 leading-snug mb-4 line-clamp-2 group-hover:text-[#10b981] transition-colors">
                    {item.title}
                </h3>

                <div className="flex items-center justify-between mt-auto">
                    {item.interactions !== undefined ? (
                        <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest">
                            {item.interactions} Etkileşim
                        </div>
                    ) : (
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="w-5 h-5 rounded-full border border-[#0a110b] bg-white/5 flex items-center justify-center overflow-hidden">
                                    <div className="w-full h-full bg-gradient-to-br from-[#10b981]/20 to-transparent" />
                                </div>
                            ))}
                        </div>
                    )}
                    
                    <a 
                        href={item.url || '#'} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-white/5 rounded-full text-white/40 hover:text-[#10b981] hover:bg-[#10b981]/10 transition-all"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                </div>
            </div>

            {/* Bottom Glow Line */}
            <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#10b981]/0 to-transparent group-hover:via-[#10b981]/50 transition-all duration-500" />
        </motion.div>
    )
}
