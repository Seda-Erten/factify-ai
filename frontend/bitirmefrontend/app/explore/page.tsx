'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, Share2, Link as LinkIcon, ChevronDown, CheckCircle2, XCircle, AlertTriangle, Zap, ArrowLeft, MoreHorizontal, Sparkles, FileText, Globe } from 'lucide-react'

const REPORTS_FEED = [
    {
        id: 1,
        sourceType: 'RESMİ RAPOR',
        title: 'Merkez Bankası Dijital Ekonomi Strateji Belgesi',
        desc: 'Para politikalarındaki dijitalleşme süreci ve yeni nesil finans teknolojileri üzerine hazırlanan kapsamlı teknik analiz.',
        img: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
        evidence: '24',
        exactScore: 99,
        verdict: 'DOĞRULANDI'
    },
    {
        id: 2,
        sourceType: 'TEKNİK ANALİZ',
        title: 'Kuantum İşleme Hızlarında Yeni Küresel Rekor',
        desc: 'Yarı iletken endüstrisindeki yeni buluşların siber güvenlik protokolleri üzerindeki etkileri ve doğrulanmış laboratuvar sonuçları.',
        img: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
        evidence: '42',
        exactScore: 96,
        verdict: 'DOĞRULANDI'
    },
    {
        id: 3,
        sourceType: 'HABER ANALİZİ',
        title: 'Küresel İklim Paktı: Sosyal Medya İddiaları',
        desc: 'Zirve sonrası yayılan taslak metin iddialarının resmi kaynaklar ve akademik yayınlarla karşılaştırmalı analizi.',
        img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&q=80',
        evidence: '9',
        exactScore: 56,
        verdict: 'TARTIŞMALI'
    },
]

export default function ExplorePage() {
    const [activeIndex, setActiveIndex] = useState(0)
    const containerRef = useRef<HTMLDivElement>(null)

    const handleScroll = () => {
        if (!containerRef.current) return
        const { scrollTop, clientHeight } = containerRef.current
        const index = Math.round(scrollTop / clientHeight)
        if (index !== activeIndex) setActiveIndex(index)
    }

    const activeReport = REPORTS_FEED[activeIndex] || REPORTS_FEED[0]
    
    const getVerdictStyle = (v: string) => {
        if (v === 'DOĞRULANDI') return { color: 'text-emerald-700', border: 'border-emerald-700', bg: 'bg-emerald-50', icon: <CheckCircle2 /> }
        if (v === 'YALANLANDI') return { color: 'text-red-700', border: 'border-red-700', bg: 'bg-red-50', icon: <XCircle /> }
        return { color: 'text-amber-700', border: 'border-amber-700', bg: 'bg-amber-50', icon: <AlertTriangle /> }
    }

    return (
        <div className="relative h-screen w-full bg-[#FAF9F6] overflow-hidden flex justify-center selection:bg-[#D97706]/20">
            
            {/* Background dynamic soft blur - Minimal and High-End */}
            <AnimatePresence mode="wait">
                <motion.div 
                    key={activeIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.05 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5 }}
                    className="absolute inset-0 z-0 bg-cover bg-center blur-[120px] scale-110 grayscale"
                    style={{ backgroundImage: `url(${activeReport.img})` }}
                />
            </AnimatePresence>

            {/* Back Button - Editorial Style */}
            <div className="absolute top-10 left-10 z-[60]">
                <Link href="/" className="p-4 bg-white border-2 border-[#09090B] hover:bg-[#09090B] hover:text-white transition-all block group shadow-editorial">
                    <ArrowLeft className="w-6 h-6" />
                </Link>
            </div>

            {/* Vertical Feed Container */}
            <div ref={containerRef} onScroll={handleScroll} className="relative z-10 h-screen w-full max-w-[480px] overflow-y-scroll snap-y snap-mandatory scrollbar-none">
                {REPORTS_FEED.map((report, idx) => {
                    const style = getVerdictStyle(report.verdict)
                    return (
                        <div key={report.id} className="h-screen w-full snap-start relative flex flex-col justify-end p-8 pb-32">
                            {/* Card Frame - Digital Journal Aesthetic */}
                            <div className="absolute inset-2 z-[-1] overflow-hidden border-2 border-[#09090B] bg-white shadow-editorial">
                                <img src={report.img} alt={report.title} className="w-full h-full object-cover filter grayscale contrast-125" />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent" />
                            </div>

                            {/* Content Lower - Professional Typography */}
                            <div className="relative z-20 flex gap-8 items-end">
                                <div className="flex-1 pb-4">
                                    <motion.div 
                                        initial={{ y: 20, opacity: 0 }}
                                        whileInView={{ y: 0, opacity: 1 }}
                                        transition={{ duration: 0.6 }}
                                    >
                                        <div className="flex items-center gap-3 mb-6">
                                            <span className="text-[9px] font-bold text-white bg-[#D97706] px-5 py-2 uppercase tracking-[0.3em] font-body">{report.sourceType}</span>
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        </div>
                                        <h2 className="text-3xl font-bold font-serif text-white leading-tight mb-6 tracking-tight">{report.title}</h2>
                                        <p className="text-sm text-white/80 line-clamp-3 mb-2 font-medium leading-relaxed italic pr-6 pb-4 border-b border-white/10">"{report.desc}"</p>
                                    </motion.div>
                                </div>

                                {/* Actions - Sharp Tech Interface */}
                                <div className="flex flex-col gap-6 items-center pb-6">
                                    <motion.div 
                                        whileHover={{ scale: 1.1 }}
                                        className="w-16 h-16 flex flex-col items-center justify-center bg-white border-2 border-[#09090B] text-[#09090B] shadow-lg"
                                    >
                                        <span className="text-2xl font-bold font-serif leading-none tracking-tighter">%{report.exactScore}</span>
                                        <span className="text-[8px] font-bold text-slate-600 uppercase tracking-tighter mt-1">TRUST</span>
                                    </motion.div>

                                    <button className="flex flex-col items-center gap-2 group">
                                        <div className="w-12 h-12 bg-white/10 border border-white/20 flex items-center justify-center group-hover:bg-[#D97706] transition-all">
                                            <LinkIcon className="w-5 h-5 text-white" />
                                        </div>
                                        <span className="text-[8px] font-bold text-white/50 tracking-[0.2em] group-hover:text-white transition-colors uppercase">{report.evidence} REF</span>
                                    </button>

                                    <button className="flex flex-col items-center gap-2 group">
                                        <div className="w-12 h-12 bg-white/10 border border-white/20 flex items-center justify-center group-hover:bg-[#09090B] transition-all">
                                            <Share2 className="w-5 h-5 text-white" />
                                        </div>
                                        <span className="text-[8px] font-bold text-white/50 tracking-[0.2em] uppercase">SHARE</span>
                                    </button>

                                    <Link href={`/verify?text=${encodeURIComponent(report.title)}`} className="mt-4 flex flex-col items-center gap-2 group">
                                        <div className="w-14 h-14 bg-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-all border-2 border-[#09090B]">
                                            <FileText className="w-6 h-6 text-[#09090B]" />
                                        </div>
                                        <span className="text-[8px] font-bold text-white uppercase tracking-[0.3em] group-hover:text-[#D97706] transition-colors mt-2">REPORT</span>
                                    </Link>
                                </div>
                            </div>

                            {/* Verdict Stamp - Forensic News Stamp Style */}
                            <AnimatePresence>
                                {idx === activeIndex && (
                                    <motion.div 
                                        initial={{ scale: 2, opacity: 0, rotate: -10 }}
                                        animate={{ scale: 1, opacity: 1, rotate: -5 }}
                                        transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.5 }}
                                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[45] pointer-events-none px-10 py-6 border-[6px] ${style.border} ${style.bg} shadow-2xl backdrop-blur-md`}
                                    >
                                        <div className="flex flex-col items-center">
                                            <div className={`mb-2 scale-[1.5] ${style.color}`}>{style.icon}</div>
                                            <span className={`text-4xl font-bold font-serif ${style.color} uppercase tracking-tighter`}>{report.verdict}</span>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )
                })}
            </div>

            {/* Scroll Indicator - High Contrast Editorial */}
            <div className="absolute right-10 top-1/2 -translate-y-1/2 flex flex-col gap-4 opacity-50">
                {REPORTS_FEED.map((_, i) => (
                    <motion.div 
                        key={i} 
                        initial={false}
                        animate={{ height: i === activeIndex ? 40 : 8, backgroundColor: i === activeIndex ? '#09090B' : '#CBD5E1' }}
                        className="w-1.5 transition-all duration-700" 
                    />
                ))}
            </div>
            
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 text-slate-300 font-bold text-[9px] uppercase tracking-[0.6em]">
                <Globe className="w-3 h-3" /> ULUSLARARASI AKIŞ // V5.2
            </div>
        </div>
    )
}
