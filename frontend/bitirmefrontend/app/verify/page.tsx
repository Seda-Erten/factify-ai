'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    Shield, 
    Search, 
    Activity, 
    CheckCircle2, 
    AlertTriangle, 
    XCircle, 
    Globe, 
    Zap, 
    Clock, 
    BarChart3, 
    ExternalLink, 
    ArrowLeft,
    Info,
    ChevronRight,
    Loader2,
    BookOpen,
    Sparkles,
    FileText,
    Database
} from 'lucide-react'
import { verifyClaim } from '../api-client'

/* ── Typographic Loaders ── */
const ANALYSIS_STAGES = [
    { label: 'SEMANTİK SORGULAMA', icon: <Search className="w-4 h-4" /> },
    { label: 'KAYNAK VERİ TABANI TARAMASI', icon: <Database className="w-4 h-4" /> },
    { label: 'ÇAPRAZ DOĞRULAMA PROTOKOLÜ', icon: <Activity className="w-4 h-4" /> },
    { label: 'METRİK HESAPLAMA', icon: <Zap className="w-4 h-4" /> },
]

export default function VerifyPage() {
    const searchParams = useSearchParams()
    const [analysisText, setAnalysisText] = useState('')
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [analysisResult, setAnalysisResult] = useState<any>(null)
    const [analysisError, setAnalysisError] = useState<string | null>(null)
    const [activeStage, setActiveStage] = useState(-1)
    const autoTriggered = useRef(false)

    useEffect(() => {
        const textFromUrl = searchParams.get('text')
        const autoAnalyze = searchParams.get('auto')
        if (textFromUrl && !autoTriggered.current) {
            setAnalysisText(decodeURIComponent(textFromUrl))
            if (autoAnalyze === 'true') {
                autoTriggered.current = true
                setTimeout(() => handleAnalyze(), 500)
            }
        }
    }, [searchParams])

    useEffect(() => {
        if (!isAnalyzing) { setActiveStage(-1); return }
        let stage = 0
        setActiveStage(0)
        const interval = setInterval(() => {
            stage++
            if (stage < 4) setActiveStage(stage)
            else clearInterval(interval)
        }, 1200)
        return () => clearInterval(interval)
    }, [isAnalyzing])

    const handleAnalyze = async () => {
        if (!analysisText.trim()) return
        setIsAnalyzing(true); setAnalysisError(null); setAnalysisResult(null)
        try {
            const data = await verifyClaim(analysisText)
            setAnalysisResult(data)
        } catch (err: any) {
            setAnalysisError(err.message || 'Analiz sırasında bir veri tabanı hatası oluştu.')
        } finally { setIsAnalyzing(false) }
    }

    const getVerdictData = (v: string) => {
        if (!v) return { color: 'text-[#09090B]', border: 'border-slate-200', bg: 'bg-white', label: 'ANALİZ TAMAMLANDI' }
        const u = v.toUpperCase()
        if (u.includes('EVET') || u.includes('DOĞRULANDI')) return { color: 'text-emerald-700', border: 'border-emerald-700', bg: 'bg-emerald-50', label: 'TAM DOĞRULAMA' }
        if (u.includes('HAYIR') || u.includes('YALANLANDI')) return { color: 'text-red-700', border: 'border-red-700', bg: 'bg-red-50', label: 'DEZENFORMASYON' }
        return { color: 'text-amber-700', border: 'border-amber-700', bg: 'bg-amber-50', label: 'TARTIŞMALI İÇERİK' }
    }

    const verdict = getVerdictData(analysisResult?.verdict)

    return (
        <main className="min-h-screen bg-white pt-32 pb-32 px-8 font-body">
            <div className="max-w-[1000px] mx-auto">
                {/* Header - Editorial Authority */}
                <div className="mb-20 border-b-4 border-[#09090B] pb-10">
                    <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-[#09090B] transition-colors text-[10px] font-bold uppercase tracking-[0.4em] mb-12">
                        <ArrowLeft className="w-4 h-4" /> ANA AKIŞA DÖN
                    </Link>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                        <div>
                            <p className="text-[10px] font-bold text-[#D97706] uppercase tracking-[0.4em] mb-4">DOĞRULAMA ANALİZ MERKEZİ</p>
                            <h1 className="text-5xl font-bold font-serif text-[#09090B] tracking-tight leading-none uppercase">Veri <span className="italic">Sorgulama.</span></h1>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
                            PROTOTİP V5.2 // ADLİ HABER ANALİZİ
                        </div>
                    </div>
                </div>

                {/* Input Terminal - Serious News Feed Style */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mb-20"
                >
                    <div className="bg-white border-2 border-[#09090B] overflow-hidden shadow-editorial">
                        <div className="flex items-center justify-between px-10 py-6 bg-slate-50 border-b border-slate-200">
                            <span className="text-[10px] font-bold text-[#09090B] uppercase tracking-[0.4em] flex items-center gap-3 italic">
                                <Activity className={`w-4 h-4 ${isAnalyzing ? 'animate-pulse text-[#0047AB]' : ''}`} />
                                {isAnalyzing ? 'MERKEZİ VERİ TABANI SORGULANIYOR' : 'SİSTEM ANALİZE HAZIR'}
                            </span>
                            <div className="flex gap-2">
                                <div className="w-2 h-2 rounded-full bg-slate-200" />
                                <div className="w-2 h-2 rounded-full bg-slate-200" />
                            </div>
                        </div>

                        <div className="relative">
                            <textarea 
                                value={analysisText}
                                onChange={(e) => setAnalysisText(e.target.value)}
                                placeholder="Analiz edilecek haber metnini veya resmi iddiayı buraya girin..."
                                className="w-full min-h-[200px] bg-transparent text-[#09090B] p-12 outline-none resize-none text-xl leading-relaxed italic placeholder:text-slate-700 font-extrabold"
                            />
                        </div>

                        <div className="flex flex-col md:flex-row items-center justify-between p-10 bg-slate-50 border-t border-slate-200 gap-8">
                            <div className="flex gap-6">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">PROTOKOL</span>
                                    <span className="text-xs font-bold text-[#09090B]">IEEE-2026/FACT</span>
                                </div>
                                <div className="w-px h-10 bg-slate-200" />
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">DOĞRULUK</span>
                                    <span className="text-xs font-bold text-[#09090B]">YÜKSEK HASSASİYET</span>
                                </div>
                            </div>
                            <button 
                                onClick={handleAnalyze}
                                disabled={isAnalyzing || !analysisText.trim()}
                                className="btn-editorial w-full md:w-auto px-16 shadow-lg"
                            >
                                {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin mr-4" /> : null}
                                {isAnalyzing ? 'ANALİZ EDİLİYOR' : 'SORGULAMAYI BAŞLAT'}
                            </button>
                        </div>
                    </div>
                </motion.div>

                {/* Analysis Pipeline - Typographic & Minimal */}
                <AnimatePresence>
                    {isAnalyzing && (
                        <div className="mb-24 space-y-6">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.5em] text-center mb-10">ANALİTİK İŞLEM SIRASI</p>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                {ANALYSIS_STAGES.map((s, i) => (
                                    <div 
                                        key={i} 
                                        className={`p-6 border-b-4 transition-all duration-500 ${
                                            i === activeStage 
                                                ? 'border-[#D97706] bg-amber-50/30' 
                                                : i < activeStage 
                                                    ? 'border-emerald-600 bg-white opacity-70' 
                                                    : 'border-slate-200 bg-white opacity-40'
                                        }`}
                                    >
                                        <div className="flex flex-col gap-3">
                                            <span className={`text-[9px] font-bold uppercase tracking-widest ${i === activeStage ? 'text-[#D97706]' : 'text-slate-600'}`}>0{i+1}</span>
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#09090B] leading-tight">{s.label}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </AnimatePresence>

                {/* Result Section - Intelligence Report Style */}
                <AnimatePresence>
                    {analysisResult && !isAnalyzing && (
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-16"
                        >
                            {/* Verdict Header - Serif Authority */}
                            <div className={`p-16 border-l-[12px] ${verdict.border} ${verdict.bg} shadow-editorial relative overflow-hidden`}>
                                <div className="absolute top-0 right-0 p-12 opacity-[0.03]">
                                    <Shield className="w-40 h-40 text-[#09090B]" />
                                </div>
                                <div className="relative space-y-8">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-3 h-3 rounded-full ${verdict.color === 'text-emerald-700' ? 'bg-emerald-600' : verdict.color === 'text-red-700' ? 'bg-red-600' : 'bg-amber-600'} animate-pulse`} />
                                        <span className={`text-[11px] font-bold uppercase tracking-[0.4em] ${verdict.color} italic font-serif`}>RESMİ ANALİZ RAPORU</span>
                                    </div>
                                    <h2 className={`text-7xl font-bold font-serif ${verdict.color} tracking-tight leading-none uppercase`}>{verdict.label}</h2>
                                    <div className="flex flex-wrap items-center gap-10 pt-4 border-t border-slate-200">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">REFERANS KAYNAKLAR</span>
                                            <span className="text-xs font-bold text-[#09090B] uppercase">{analysisResult.similar_news?.length || 0} BAĞIMSIZ KURUM</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">GÜVEN KATMANI</span>
                                            <span className="text-xs font-bold text-[#09090B] uppercase">KRİTİK / AKREDİTE</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Evidence Body - Two Column Data */}
                            <div className="grid md:grid-cols-12 gap-16">
                                <div className="md:col-span-8 space-y-16">
                                    {/* Abstract Section */}
                                    <div className="space-y-10">
                                        <h3 className="text-2xl font-bold font-serif text-[#09090B] pb-6 border-b-2 border-slate-100 flex items-center gap-3">
                                            <FileText className="w-6 h-6 text-[#D97706]" /> ÖZET VE BULGULAR
                                        </h3>
                                        <p className="text-2xl font-bold font-serif text-[#09090B] leading-relaxed italic border-l-8 border-slate-200 pl-10">
                                            {analysisResult.xai_explanation}
                                        </p>
                                    </div>

                                    {/* Data Visuals - Clean Matrix */}
                                    <div className="bg-[#09090B] p-16 shadow-editorial text-white fine-grid">
                                        <h3 className="text-2xl font-bold font-serif italic mb-12 border-b border-white/10 pb-6 uppercase tracking-widest">Analitik Metrikler.</h3>
                                        <div className="grid sm:grid-cols-2 gap-16">
                                            {[
                                                { label: 'İÇERİK TUTARLILIĞI', value: analysisResult.llm_truth_score },
                                                { label: 'KAYNAK OTORİTESİ', value: analysisResult.source_diversity_score },
                                                { label: 'BAĞLAMSAL UYUM', value: analysisResult.llm_claim_analysis_score },
                                                { label: 'ZAMANSAL DOĞRULUK', value: analysisResult.temporal_penalty_score },
                                            ].map((m, i) => (
                                                <div key={i} className="space-y-5">
                                                    <div className="flex justify-between items-end">
                                                        <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">{m.label}</span>
                                                        <span className="text-3xl font-bold font-serif">%{Math.round(m.value * 100)}</span>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-white/10">
                                                        <motion.div 
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${m.value * 100}%` }}
                                                            transition={{ delay: 0.5 + i * 0.1, duration: 1.2 }}
                                                            className="h-full bg-[#D97706] shadow-[0_0_10px_rgba(217,119,6,0.5)] transition-all"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Sidebar - Source Logs */}
                                <div className="md:col-span-4">
                                    <p className="text-[11px] font-bold text-[#D97706] uppercase tracking-[0.4em] mb-4 italic">FACTCHECK // GÜNCEL ANALİZLER</p>
                                    <div className="space-y-8">
                                        {analysisResult.similar_news?.map((n: any, i: number) => (
                                            <div key={i} className="pb-10 border-b border-slate-100 group">
                                                <div className="flex justify-between items-center mb-4">
                                                    <span className="text-[10px] data-mono font-bold text-[#D97706] uppercase">Uyum Score: %{Math.round(n.semantic_similarity_score * 100)}</span>
                                                    <ExternalLink className="w-4 h-4 text-slate-200 group-hover:text-[#09090B] transition-colors" />
                                                </div>
                                                <h4 className="text-lg font-bold font-serif text-[#09090B] leading-tight mb-4 group-hover:underline">{n.title}</h4>
                                                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest leading-relaxed">
                                                    {n.content?.substring(0, 100)}...
                                                </p>
                                                <a href={n.url} target="_blank" className="mt-6 inline-block text-[9px] font-bold text-[#09090B] border-b border-[#09090B] group-hover:text-[#D97706] group-hover:border-[#D97706] transition-all">KAYNAĞA GİT</a>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Footer Signature */}
                <div className="mt-40 pt-16 border-t font-mono text-[10px] text-slate-400 flex justify-between uppercase tracking-widest">
                    <span>FACTCHECK PROTOCOL ALPHA 5.2.0</span>
                    <span className="italic">VERIFIED DATA ONLY // 2026</span>
                </div>
            </div>
        </main>
    )
}
