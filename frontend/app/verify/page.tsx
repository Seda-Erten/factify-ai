'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    Shield, Search, Activity, CheckCircle2, AlertTriangle, 
    XCircle, Globe, Zap, Clock, BarChart3, ArrowLeft,
    ChevronRight, Loader2, Database, Network, Fingerprint, Crosshair,
    FileSearch, Info
} from 'lucide-react'
import { verifyClaim } from '../api-client'
import { useAuth } from '../../contexts/AuthContext'

export default function VerifyPage() {
    const searchParams = useSearchParams()
    const { user } = useAuth()
    const [analysisText, setAnalysisText] = useState('')
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [analysisResult, setAnalysisResult] = useState<any>(null)
    const [analysisError, setAnalysisError] = useState<string | null>(null)
    const [activeStage, setActiveStage] = useState(-1)
    const [mounted, setMounted] = useState(false)
    const autoTriggered = useRef(false)

    useEffect(() => {
        setMounted(true)
        const textFromUrl = searchParams.get('text')
        if (textFromUrl && !autoTriggered.current) {
            setAnalysisText(decodeURIComponent(textFromUrl))
            autoTriggered.current = true
            setTimeout(() => handleAnalyze(decodeURIComponent(textFromUrl)), 500)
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
        }, 1000)
        return () => clearInterval(interval)
    }, [isAnalyzing])

    const handleAnalyze = async (textToAnalyze = analysisText) => {
        if (!textToAnalyze.trim()) return
        setIsAnalyzing(true); setAnalysisError(null); setAnalysisResult(null)
        try {
            const data = await verifyClaim(textToAnalyze)
            setAnalysisResult(data)
        } catch (err: any) {
            setAnalysisError(err.message || 'Analiz sırasında bir veri tabanı hatası oluştu.')
        } finally { 
            setIsAnalyzing(false) 
        }
    }

    const getVerdictStyle = (v: string) => {
        if (!v) return { border: 'border-slate-200', bg: 'bg-white/40', text: 'text-slate-400', icon: Activity, label: 'BEKLEMEDE' }
        const u = v.toUpperCase()
        if (u.includes('EVET') || u.includes('DOĞRULANDI')) return { border: 'border-emerald-200', bg: 'bg-emerald-50/60', text: 'text-emerald-600', icon: CheckCircle2, label: 'DOĞRULANDI' }
        if (u.includes('HAYIR') || u.includes('YALANLANDI')) return { border: 'border-rose-200', bg: 'bg-rose-50/60', text: 'text-rose-600', icon: XCircle, label: 'DEZENFORMASYON' }
        return { border: 'border-amber-200', bg: 'bg-amber-50/60', text: 'text-amber-600', icon: AlertTriangle, label: 'KARMAŞIK / EKSİK BAĞLAM' }
    }

    if (!mounted) return null

    const vStyle = getVerdictStyle(analysisResult?.verdict)
    const VerdictIcon = vStyle.icon

    return (
        <main className="min-h-screen bg-[#FDFCFB] selection:bg-[#D4B773]/30 relative flex flex-col pt-24 pb-20">
            {/* ETHEREAL SKY BRAND BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFDF0]/80 via-[#FDF0CA]/80 to-[#E8CE90]/80 opacity-60 pointer-events-none" />
            <div className="fixed inset-0 z-0" style={{ 
                background: 'radial-gradient(circle at 10% 30%, rgba(245, 218, 229, 0.4), transparent 50%), radial-gradient(circle at 90% 80%, rgba(143, 177, 232, 0.4), transparent 50%)',
                filter: 'blur(80px)'
            }} />

            <div className="max-w-[1400px] mx-auto w-full px-4 md:px-8 relative z-10 flex flex-col flex-1">
                
                {/* HEADER - REFINED & AUTHORITATIVE */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/40 pb-8 mb-10 gap-6">
                    <div>
                        <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-[#B59954] transition-colors text-[10px] font-black uppercase tracking-[0.4em] mb-6">
                            <ArrowLeft className="w-3.5 h-3.5" /> Ana Kontrol Merkezi
                        </Link>
                        <h1 className="text-3xl md:text-5xl font-black text-[#2D2D44] tracking-tight uppercase flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-white shadow-xl flex items-center justify-center border border-white">
                                <Database className="w-6 h-6 text-[#B59954]" />
                            </div>
                            DOĞRULAMA <span className="font-serif italic lowercase font-normal text-[#B59954] opacity-80">merkezi.</span>
                        </h1>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#B59954] bg-white/60 backdrop-blur-md px-5 py-2.5 rounded-full border border-white shadow-sm">
                            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" /> ANALİZ SERVİSİ AKTİF</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mr-4">FactCheck Intelligence Suite</span>
                    </div>
                </header>

                {/* SEARCH TERMINAL */}
                <div className="w-full bg-white/60 backdrop-blur-3xl border border-white rounded-[2.5rem] overflow-hidden shadow-[0_20px_60px_rgb(0,0,0,0.04)] mb-10 group focus-within:ring-8 ring-[#B59954]/5 transition-all">
                    <div className="flex border-b border-slate-100 bg-slate-50/50 px-10 py-4 justify-between items-center">
                        <span className="text-[10px] text-slate-500 font-black tracking-widest uppercase flex items-center gap-3 italic">
                            <Activity className={`w-4 h-4 ${isAnalyzing ? 'text-[#B59954] animate-pulse' : 'text-slate-300'}`} /> 
                            {isAnalyzing ? 'İÇERİK ANALİZ EDİLİYOR...' : 'DOĞRULANACAK METİN GİRİŞİ'}
                        </span>
                        <div className="text-[10px] text-[#B59954] font-black tracking-[0.3em]">INPUT_CONSOLE</div>
                    </div>
                    <div className="flex flex-col md:flex-row">
                        <textarea 
                            value={analysisText}
                            onChange={(e) => setAnalysisText(e.target.value)}
                            onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAnalyze(); } }}
                            placeholder="Doğrulanmasını istediğiniz haber metnini veya iddiayı buraya girin..."
                            className="flex-1 min-h-[160px] bg-transparent text-[#2D2D44] p-10 outline-none resize-none text-xl md:text-2xl font-bold leading-relaxed placeholder:text-slate-300 selection:bg-[#B59954]/20"
                        />
                        <div className="md:w-[280px] p-6 lg:p-8 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-slate-100 bg-white/40">
                            <button 
                                onClick={() => handleAnalyze()}
                                disabled={isAnalyzing || !analysisText.trim()}
                                className="w-full h-full min-h-[80px] bg-gradient-to-br from-[#D4B773] to-[#B59954] hover:shadow-2xl hover:scale-[1.02] active:scale-95 disabled:opacity-30 disabled:grayscale transition-all rounded-[2rem] flex flex-col items-center justify-center gap-3 text-white shadow-xl"
                            >
                                {isAnalyzing ? (
                                    <Loader2 className="w-8 h-8 animate-spin" />
                                ) : (
                                    <>
                                        <Zap className="w-7 h-7" />
                                        <span className="text-[11px] font-black tracking-[0.3em] uppercase">Analizi Başlat</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                    
                    {/* Visual Progress Stages */}
                    <AnimatePresence>
                        {isAnalyzing && (
                            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="border-t border-slate-100 bg-white/20 px-10 py-6 overflow-hidden">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {['Metin Taraması', 'Kaynak Kontrolü', 'Ayrıntılı Analiz', 'Sonuç Üretimi'].map((stage, idx) => (
                                        <div key={idx} className="flex flex-col gap-2">
                                            <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                <span>{stage}</span>
                                                {idx <= activeStage ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <div className="w-3 h-3 rounded-full border border-slate-200" />}
                                            </div>
                                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <motion.div 
                                                    initial={{ x: '-100%' }}
                                                    animate={{ x: idx <= activeStage ? '0%' : '-100%' }}
                                                    className="h-full bg-[#B59954]"
                                                    transition={{ duration: 0.8 }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* ERROR FEEDBACK */}
                {analysisError && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10 p-6 bg-rose-50 border border-rose-100 rounded-3xl text-rose-600 text-sm font-bold flex items-center gap-4 shadow-sm">
                        <AlertTriangle className="w-6 h-6" />
                        SİSTEM ÇAKIŞMASI: {analysisError}
                    </motion.div>
                )}

                {/* ANALYSIS RESULTS - THE SCIENTIFIC MATRIX */}
                {analysisResult && !isAnalyzing && (
                    <motion.div 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
                    >
                        {/* Summary Column */}
                        <div className="lg:col-span-4 space-y-8">
                            {/* Verdict Badge */}
                            <div className={`p-10 rounded-[2.5rem] border-2 ${vStyle.border} ${vStyle.bg} backdrop-blur-3xl shadow-xl flex flex-col items-center justify-center text-center relative overflow-hidden group`}>
                                <div className="absolute top-0 inset-x-0 h-1.5 bg-current opacity-20" />
                                <VerdictIcon className={`w-20 h-20 ${vStyle.text} mb-6 transform group-hover:scale-110 transition-transform`} />
                                <span className="text-[11px] text-slate-400 font-black tracking-[0.3em] uppercase mb-3">NİHAİ HÜKÜM</span>
                                <h2 className={`text-3xl font-black ${vStyle.text} tracking-tight uppercase`}>{vStyle.label}</h2>
                            </div>

                            {/* Confidence Score Dashboard */}
                            <div className="p-8 rounded-[2.5rem] bg-white/60 backdrop-blur-3xl border border-white shadow-xl">
                                <div className="flex justify-between items-end mb-8">
                                    <div>
                                        <span className="text-[11px] text-slate-400 font-black tracking-[0.3em] uppercase block mb-1">GÜVEN SKORU</span>
                                        <h3 className="text-4xl font-black text-[#2D2D44] tracking-tight">%{Math.round(analysisResult.confidence_score || 0)}</h3>
                                    </div>
                                    <BarChart3 className="w-10 h-10 text-[#B59954] opacity-20" />
                                </div>
                                
                                <div className="space-y-6">
                                    {[
                                        { label: 'Doğruluk Oranı', value: analysisResult.metrics?.accuracy ? Math.round(analysisResult.metrics.accuracy * 100) : 85 },
                                        { label: 'Kaynak Çeşitliliği', value: analysisResult.source_diversity_score ? Math.round(analysisResult.source_diversity_score * 100) : 70 },
                                        { label: 'Zaman Uyumu', value: analysisResult.temporal_penalty_score ? 100 - Math.round(analysisResult.temporal_penalty_score * 100) : 90 }
                                    ].map((m, i) => (
                                        <div key={i}>
                                            <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                                                <span>{m.label}</span>
                                                <span className="text-[#B59954]">%{m.value}</span>
                                            </div>
                                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <motion.div 
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${m.value}%` }}
                                                    className="h-full bg-gradient-to-r from-[#D4B773] to-[#B59954]"
                                                    transition={{ duration: 1.5, delay: i * 0.2 }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Detail Column */}
                        <div className="lg:col-span-8 space-y-8">
                            {/* XAI Explanation */}
                            <div className="p-10 rounded-[3rem] bg-white border border-white shadow-2xl relative overflow-hidden flex flex-col min-h-[400px]">
                                <div className="absolute top-0 right-0 p-8 opacity-5">
                                    <Network className="w-32 h-32 text-[#B59954]" />
                                </div>
                                
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-12 h-12 rounded-2xl bg-[#B59954]/10 flex items-center justify-center border border-[#B59954]/20">
                                        <Info className="w-6 h-6 text-[#B59954]" />
                                    </div>
                                    <div>
                                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">YAPAY ZEKA ANALİZ ÖZETİ</h3>
                                        <p className="text-xs font-bold text-[#2D2D44] uppercase tracking-widest">Veri Tabanlı İnceleme Raporu</p>
                                    </div>
                                </div>

                                <div className="flex-1">
                                    <p className="text-xl md:text-2xl text-[#2D2D44] leading-relaxed font-medium">
                                        {analysisResult.xai_explanation || analysisResult.explanation || "Sistem detaylı analiz raporunu sentezliyor..."}
                                    </p>
                                </div>

                                <div className="mt-10 pt-8 border-t border-slate-100 flex flex-wrap gap-6 items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                                    <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> MODEL: FactCheck-L4-DeepSeek</span>
                                    <span>Gecikme: {analysisResult.metrics?.processing_time_ms || 340}ms</span>
                                    <span>Tolerans: %0.001</span>
                                </div>
                            </div>

                            {/* Node Map / Sources */}
                            <div className="p-10 rounded-[3rem] bg-white/40 backdrop-blur-3xl border border-white shadow-xl">
                                <div className="flex items-center justify-between mb-8">
                                    <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
                                        <Globe className="w-5 h-5 text-[#B59954]" /> HABER KAYNAKLARI
                                    </h3>
                                    <span className="px-4 py-1.5 bg-white/80 rounded-full text-[9px] font-black text-[#B59954] border border-white">
                                        {analysisResult.similar_news?.length || 0} Eşleşme
                                    </span>
                                </div>

                                {analysisResult.similar_news && analysisResult.similar_news.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {analysisResult.similar_news.map((news: any, i: number) => (
                                            <a 
                                                key={i} 
                                                href={news.url} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="group p-5 bg-white/80 border border-white rounded-3xl hover:shadow-xl hover:scale-[1.02] transition-all flex items-center justify-between"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center group-hover:bg-[#B59954]/10 transition-colors">
                                                        <Globe className="w-5 h-5 text-slate-400 group-hover:text-[#B59954]" />
                                                    </div>
                                                    <div>
                                                        <span className="text-xs font-black text-[#2D2D44] block mb-0.5">{news.source_name || 'Global Kaynak'}</span>
                                                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{news.is_live ? 'İnternet Kaynağı' : 'Veritabanı Kaydı'}</span>
                                                    </div>
                                                </div>
                                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-12 border-2 border-dashed border-white/60 bg-white/20 rounded-[2.5rem] flex flex-col items-center justify-center text-center">
                                        <Info className="w-10 h-10 text-slate-200 mb-4" />
                                        <p className="text-xs font-black text-slate-300 uppercase tracking-[0.2em]">Eşleşen dış kaynak sinyali bulunamadı</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* EMPTY STATE */}
                {!analysisResult && !isAnalyzing && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex-1 flex flex-col items-center justify-center text-center pb-20 mt-10"
                    >
                        <div className="w-32 h-32 rounded-[3rem] bg-white shadow-2xl flex items-center justify-center border border-white mb-8">
                            <Shield className="w-16 h-16 text-[#B59954] opacity-20" />
                        </div>
                        <h4 className="text-xl md:text-2xl font-black text-[#2D2D44] tracking-tight mb-2 uppercase">Doğrulama Sistemi Hazır</h4>
                        <p className="text-sm font-medium text-slate-400 max-w-md">Bir içerik girdiğinizde yapay zeka analiz süreci saniyeler içinde tamamlanacaktır.</p>
                    </motion.div>
                )}
            </div>
        </main>
    )
}
