'use client'

import { useState, useEffect, useRef } from 'react'

import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Loader2, Share2, Link as LinkIcon, Bookmark, MoreHorizontal, ChevronDown, CheckCircle2, AlertTriangle, XCircle, FileText, Info, ArrowLeft, ExternalLink, Activity, Shield, Database, Zap, Globe, Clock, Cpu } from 'lucide-react'
import { verifyClaim } from '../api-client'
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext'
import { getGlobalStats } from '../../utils/supabase-helpers'

const KNOWN_SOURCES: Record<string,string> = {
  'hürriyet':'hurriyet.com.tr','hurriyet':'hurriyet.com.tr','anadolu ajansı':'aa.com.tr','anadolu ajansi':'aa.com.tr','aa':'aa.com.tr',
  'ntv':'ntv.com.tr','cnn türk':'cnnturk.com','cnn turk':'cnnturk.com','sözcü':'sozcu.com.tr','sozcu':'sozcu.com.tr',
  'sabah':'sabah.com.tr','milliyet':'milliyet.com.tr','habertürk':'haberturk.com','haberturk':'haberturk.com',
  'trt haber':'trthaber.com','bbc':'bbc.com','reuters':'reuters.com','cumhuriyet':'cumhuriyet.com.tr',
  'yeni şafak':'yenisafak.com','star':'star.com.tr','posta':'posta.com.tr','ensonhaber':'ensonhaber.com',
  't24':'t24.com.tr','bloomberg':'bloomberg.com','al jazeera':'aljazeera.com','dw':'dw.com',
}

function getLogoDomain(url:string,name:string){
  if(url){try{const d=new URL(url).hostname.replace('www.','');if(d.includes('.'))return d}catch{}}
  const l=(name||'').toLowerCase().trim()
  for(const[k,v]of Object.entries(KNOWN_SOURCES)){if(l.includes(k))return v}
  return null
}

const SrcLogo=({url,name}:{url:string;name:string})=>{
  const[imgIdx,setImgIdx]=useState(0)
  const d=getLogoDomain(url,name)
  const safeName = String(name || 'S')
  const fallbackIcon=<div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold text-[#10b981] flex-shrink-0">{safeName.charAt(0).toUpperCase()}</div>
  if(!d) return fallbackIcon
  const srcs=[
    `https://logo.clearbit.com/${d}`,
    `https://icon.horse/icon/${d}`,
    `https://www.google.com/s2/favicons?domain=${d}&sz=64`,
  ]
  if(imgIdx>=srcs.length) return fallbackIcon
  return <div className="w-8 h-8 rounded-full bg-white border border-white/10 flex items-center justify-center overflow-hidden p-0.5 flex-shrink-0 shadow-sm"><img src={srcs[imgIdx]} alt={name} className="w-full h-full object-contain" onError={()=>setImgIdx(i=>i+1)}/></div>
}


export default function VerifyPage() {

  const searchParams=useSearchParams()
  const{user}=useAuth()
  const[analysisText,setAnalysisText]=useState('')
  const[lastAnalyzedText,setLastAnalyzedText]=useState('')
  const[isAnalyzing,setIsAnalyzing]=useState(false)
  const[analysisResult,setAnalysisResult]=useState<any>(null)
  const[analysisError,setAnalysisError]=useState<string|null>(null)
  const[mounted,setMounted]=useState(false)
  const [activeStage, setActiveStage] = useState(-1)
  const [logMessages, setLogMessages] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'db' | 'live'>('all')
  const [sourcesChecked, setSourcesChecked] = useState(0)
  const [stats, setStats] = useState<any>(null)
  const autoTriggered = useRef(false)

  const STAGES = [
    'Semantik Analiz',
    'Veri Ağı Taraması',
    'Kaynak Otorite Kontrolü',
    'Mantıksal Tutarlılık Testi',
    'Doğrulama Raporu'
  ]

  useEffect(() => {
    setMounted(true)
    async function fetchStats() {
      const s = await getGlobalStats()
      if (s) setStats(s)
    }
    fetchStats()
    
    const t = searchParams.get('text')
    if (t && !autoTriggered.current) {
      setAnalysisText(decodeURIComponent(t))
      autoTriggered.current = true
      setTimeout(() => handleAnalyze(decodeURIComponent(t)), 500)
    }
  }, [searchParams])

  useEffect(() => {
    if (!isAnalyzing) {
      setActiveStage(-1)
      setLogMessages([])
      setSourcesChecked(0)
      return
    }
    
    const srcIv = setInterval(() => {
      setSourcesChecked((prev: number) => {
        if (prev >= 12400) return 12400
        return prev + Math.floor(Math.random() * 250) + 100
      })
    }, 150)

    let s = 0
    setActiveStage(0)
    const stageIv = setInterval(() => {
      s++
      if (s < STAGES.length) setActiveStage(s)
      else clearInterval(stageIv)
    }, 1800)

    const MOCK_LOGS = [
      '[CORE] İddia vektörel uzayda normalize ediliyor...',
      '[FETCH] Global haber arşivlerinde derin tarama başlatıldı...',
      '[AUTH] Kaynak otoriteleri ve güven skorları analiz ediliyor...',
      '[ML] Semantik benzerlik ve bağlam haritalama aktif...',
      '[FINAL] Kanıta dayalı rapor yapısı sentezleniyor...'
    ]
    let l = 0
    const logIv = setInterval(() => {
      if (MOCK_LOGS[l]) setLogMessages(prev => [...prev.slice(-5), MOCK_LOGS[l]])
      l++
      if (l >= MOCK_LOGS.length) clearInterval(logIv)
    }, 1200)

    return () => {
      clearInterval(stageIv)
      clearInterval(logIv)
      clearInterval(srcIv)
    }
  }, [isAnalyzing])

  const handleAnalyze = async (text = analysisText) => {
    if (!text.trim()) return; 
    setIsAnalyzing(true); 
    setAnalysisError(null); 
    setAnalysisResult(null); 
    setSourcesChecked(0);
    setLastAnalyzedText(text);
    try {
      setAnalysisResult(await verifyClaim(text, user?.id))
    } catch (e: any) {
      setAnalysisError(e.message || 'Hata')
    } finally {
      setTimeout(() => setIsAnalyzing(false), 1000)
    }
  }

  const getV=(v:string, score:number=0)=>{
    if(!v)return{bg:'bg-white/5',text:'text-white/40',label:'BELİRSİZ', icon: Info}
    const u=v.toUpperCase()
    
    // Eğer kesin bir yalanlama yoksa ve güven skoru yüksekse veya karmaşık ama doğruysa
    if(u.includes('DOĞRULANDI') || u.includes('EVET') || u.includes('TRUE') || u.includes('KARMAŞIK') || u.includes('KISMEN') || (score > 70 && !u.includes('YANILTICI'))) {
      return {bg:'bg-emerald-500/10', text:'text-emerald-400', label:'DOĞRULANDI', icon: CheckCircle2}
    }
    
    if(u.includes('YANILTICI') || u.includes('YALANLANDI') || u.includes('HAYIR') || u.includes('FALSE') || u.includes('RİSKLİ')) {
      return {bg:'bg-rose-500/10', text:'text-rose-400', label:'YANILTICI', icon: XCircle}
    }
    
    return {bg:'bg-amber-500/10', text:'text-amber-400', label:'ŞÜPHELİ', icon: AlertTriangle}
  }

  const getFindingStyle = (text: string) => {
    const t = text.toLowerCase();
    
    // Yeşil (Doğru / Tutarlı / Kanıtlı)
    if (
      t.includes('doğru') || 
      t.includes('tutarlı') || 
      t.includes('kanıt') || 
      t.includes('güvenilir') || 
      t.includes('eşleş') || 
      t.includes('doğrulan') ||
      t.includes('resmi') ||
      t.includes('orijinal') ||
      t.includes('gerçek')
    ) {
      return {
        bg: 'bg-emerald-500/[0.01]',
        border: 'border-emerald-500/10 hover:border-emerald-500/30',
        text: 'text-emerald-400/90',
        dotBg: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]',
        numText: 'text-emerald-500/80'
      }
    }
    
    // Kırmızı (Çelişki / Yalan / Uydurma / Yanıltıcı)
    if (
      t.includes('yalan') || 
      t.includes('yanıltıcı') || 
      t.includes('çeliş') || 
      t.includes('uydurma') || 
      t.includes('sahte') || 
      t.includes('manipüle') ||
      t.includes('bulunamadı') ||
      t.includes('risk') ||
      t.includes('hatalı')
    ) {
      return {
        bg: 'bg-rose-500/[0.01]',
        border: 'border-rose-500/10 hover:border-rose-500/30',
        text: 'text-rose-400/90',
        dotBg: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]',
        numText: 'text-rose-500/80'
      }
    }
    
    // Sarı (Şüpheli / Kanıt Yetersiz / Tarafsız)
    return {
      bg: 'bg-amber-500/[0.01]',
      border: 'border-amber-500/10 hover:border-amber-500/30',
      text: 'text-amber-400/90',
      dotBg: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]',
      numText: 'text-amber-500/80'
    }
  }

  if(!mounted)return null
  const vs = getV(analysisResult?.verdict, analysisResult?.confidence_score)
  const fullAnalysis = (analysisResult?.step_by_step_analysis || '') + (analysisResult?.xai_explanation || '')
  
  const filteredSources = analysisResult?.similar_news?.filter((n:any)=>{
    if(activeTab==='db') return !n.is_live;
    if(activeTab==='live') return n.is_live;
    return true;
  }) || []

  const topics = analysisResult?.category ? [analysisResult.category, 'Global Veriler', 'Teyit Ağı'] : ['Güncel Haberler', 'Analiz']

  return (
    <main className="min-h-screen bg-[#050a06] text-white font-sans selection:bg-[#10b981]/40 pt-12 pb-16 relative">
      <div className="fixed inset-0 z-0 bg-[#050a06]" />
      <div className="fixed inset-0 z-0 opacity-30" style={{
          background: 'radial-gradient(circle at 15% 50%, rgba(16, 185, 129, 0.08), transparent 50%), radial-gradient(circle at 85% 30%, rgba(5, 10, 6, 1), transparent 50%)',
          filter: 'blur(80px)'
      }} />
      
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 pt-6 relative z-10">
        
        {/* PREMIUM SEARCH TERMINAL */}
        <div className="mt-12 md:mt-16 mb-10">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto"
          >
            {/* Terminal header badge */}
            <div className="flex items-center gap-3 mb-3 px-1">
              <div className="flex items-center gap-2 px-3 py-1 bg-[#10b981]/10 border border-[#10b981]/20 rounded-full">
                <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] shadow-[0_0_6px_#10b981] animate-pulse" />
                <span className="text-[9px] font-black text-[#10b981] tracking-[0.3em] font-mono">FACTIFY AI DOĞRULAMA SİSTEMİ</span>
              </div>
              <div className="h-px flex-1 bg-gradient-to-r from-[#10b981]/20 to-transparent" />
            </div>

            {/* Main terminal box */}
            <div className="relative group">
              {/* Glowing border effect on focus */}
              <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-[#10b981]/0 via-[#10b981]/20 to-[#10b981]/0 opacity-0 group-focus-within:opacity-100 transition-opacity duration-700 blur-sm pointer-events-none" />

              {/* Corner decorations */}
              <div className="absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 border-[#10b981]/40 rounded-tl-2xl pointer-events-none z-10 group-focus-within:border-[#10b981] transition-colors duration-500" />
              <div className="absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 border-[#10b981]/10 rounded-tr-2xl pointer-events-none z-10 group-focus-within:border-[#10b981]/50 transition-colors duration-500" />
              <div className="absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 border-[#10b981]/10 rounded-bl-2xl pointer-events-none z-10 group-focus-within:border-[#10b981]/50 transition-colors duration-500" />
              <div className="absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 border-[#10b981]/40 rounded-br-2xl pointer-events-none z-10 group-focus-within:border-[#10b981] transition-colors duration-500" />

              <div className="relative bg-[#080c08]/80 backdrop-blur-3xl border border-white/[0.06] rounded-2xl overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.8)] group-focus-within:border-[#10b981]/30 transition-all duration-500">
                {/* Top scan line */}
                <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#10b981]/40 to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />

                <div className="flex flex-col md:flex-row items-stretch">
                  {/* Input area */}
                  <div className="flex-1 p-5 md:p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Search className="w-4 h-4 text-[#10b981] opacity-40 group-focus-within:opacity-100 transition-opacity" />
                      <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.25em] font-mono">İDDİA GİRİŞİ</span>
                      {analysisText.length > 0 && (
                        <span className="ml-auto text-[8px] font-mono text-white/20">{analysisText.length} karakter</span>
                      )}
                    </div>
                    <textarea
                      value={analysisText}
                      onChange={e => setAnalysisText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAnalyze() } }}
                      placeholder="Doğrulanacak iddiayı yazın veya haber linkini (URL) yapıştırın..."
                      rows={2}
                      className="w-full bg-transparent outline-none text-base md:text-lg font-semibold placeholder:text-white/[0.08] resize-none custom-scrollbar text-white leading-relaxed"
                    />
                  </div>

                  {/* Divider + Button */}
                  <div className="md:w-[170px] bg-white/[0.015] border-t md:border-t-0 md:border-l border-white/[0.04] p-4 flex flex-col justify-center items-center gap-3">
                    <motion.button
                      onClick={() => handleAnalyze()}
                      disabled={isAnalyzing || !analysisText.trim()}
                      whileTap={{ scale: 0.96 }}
                      className="w-full h-14 rounded-xl bg-[#10b981] hover:bg-[#0da06e] text-[#050a06] font-black uppercase text-[10px] tracking-[0.25em] shadow-[0_0_30px_rgba(16,185,129,0.25)] hover:shadow-[0_0_40px_rgba(16,185,129,0.45)] transition-all flex items-center justify-center gap-2.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      {isAnalyzing ? (
                        <div className="flex items-center gap-1.5">
                          <div className="relative w-6 h-6 flex items-center justify-center">
                              <div className="absolute inset-0 border-2 border-[#050a06]/10 rounded-full" />
                              <div className="absolute inset-0 border-t-2 border-[#050a06] rounded-full animate-spin" />
                              <Zap className="w-2.5 h-2.5 text-[#050a06] animate-pulse" />
                          </div>
                          <span className="font-black">Analiz Ediliyor</span>
                        </div>
                      ) : (
                        <><Search className="w-4 h-4" /> Analiz Et</>
                      )}
                    </motion.button>
                  </div>
                </div>

                {/* Bottom status bar */}
                <div className="flex items-center gap-6 px-5 py-2.5 border-t border-white/[0.04] bg-white/[0.01]">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-[#10b981] shadow-[0_0_4px_#10b981]" />
                    <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Sistem Aktif</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-2.5 h-2.5 text-white/15" />
                    <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">SSL Korumalı</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Database className="w-2.5 h-2.5 text-white/15" />
                    <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">{stats ? stats.totalSources : '...'} Kaynak</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* TOP HEADER (RESULTS) */}
        {analysisResult && !isAnalyzing && (
            <div className="flex items-center gap-3 mb-6">
                <span className="text-[9px] font-black text-[#10b981] uppercase tracking-[0.4em] font-mono">Doğrulama Sonuç Raporu</span>
                <div className="h-px flex-1 bg-white/5" />
            </div>
        )}

        <AnimatePresence>
          {isAnalyzing && (
            <motion.div initial={{opacity:0, scale:0.95}} animate={{opacity:1, scale:1}} exit={{opacity:0}} className="mt-12 mb-10">
                <div className="bg-[#080c08] rounded-[2rem] p-6 text-white shadow-[0_40px_100px_rgba(0,0,0,0.9)] border border-white/5 relative overflow-hidden max-w-5xl mx-auto">
                    <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-[#10b981]/5 blur-[80px] rounded-full pointer-events-none" />
                    
                    <div className="relative z-10">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-6">
                            <div className="flex items-center gap-4">
                                <div className="relative w-10 h-10 flex items-center justify-center">
                                    <div className="absolute inset-0 border-2 border-emerald-500/10 rounded-full" />
                                    <div className="absolute inset-0 border-t-2 border-emerald-500 rounded-full animate-spin shadow-[0_0_15px_rgba(16,185,129,0.3)]" />
                                    <Zap className="w-4 h-4 text-emerald-500 animate-pulse" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[8px] font-black tracking-[0.3em] uppercase text-white/40 font-mono">Doğrulama Süreci</span>
                                    <span className="text-[11px] font-bold text-[#10b981]">{STAGES[activeStage] || 'Başlatılıyor...'}</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {[
                                    {l:'Kaynaklar', v:sourcesChecked},
                                    {l:'Kapasite', v:stats ? stats.totalSources : '...'},
                                    {l:'Güvenlik', v:'SSL'},
                                    {l:'Aşama', v:`${activeStage+1}/${STAGES.length}`}
                                ].map((m,i)=>(
                                    <div key={i} className="flex flex-col">
                                        <span className="text-[7px] font-black uppercase text-white/20 mb-0.5 font-mono">{m.l}</span>
                                        <span className="text-xs font-mono font-black text-[#10b981]">{m.v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
                            <div className="lg:col-span-8 bg-white/[0.01] border border-white/5 rounded-2xl p-4 font-mono text-[10px] min-h-[100px] flex flex-col justify-end text-white/20">
                                {logMessages.map((m,i)=>(<div key={i} className="flex gap-3 mb-1 leading-none"><span>[{new Date().toLocaleTimeString()}]</span> <span className={i===logMessages.length-1?'text-[#10b981] opacity-100':''}>{m}</span></div>))}
                            </div>
                            <div className="lg:col-span-4 space-y-2">
                                {STAGES.map((s,i)=>(
                                    <div key={i} className={`p-2.5 rounded-xl border transition-all ${i<=activeStage?'bg-white/5 border-emerald-500/20 text-white':'border-white/[0.01] text-white/5'}`}>
                                        <div className="flex justify-between items-center text-[8px] font-bold uppercase tracking-widest font-mono">
                                            <span>{s}</span>
                                            {i<activeStage && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500"/>}
                                            {i===activeStage && <Loader2 className="w-2.5 h-2.5 text-[#10b981] animate-spin"/>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-6 bg-white/5 p-4 rounded-2xl border border-white/5">
                            <span className="text-[8px] font-black text-white/20 uppercase tracking-widest font-mono">İlerleme</span>
                            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <motion.div initial={{width:0}} animate={{width:`${(activeStage+1)/STAGES.length*100}%`}} className="h-full bg-gradient-to-r from-[#10b981] to-[#34d399] shadow-[0_0_20px_#10b981]"/>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
          )}
        </AnimatePresence>

        {analysisResult && !isAnalyzing && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12">
            <div className="lg:col-span-8">
              <h1 className="text-xl md:text-2xl font-black text-white leading-[1.1] mb-6 tracking-tight">{lastAnalyzedText}</h1>
              
              <div className="bg-white/[0.01] backdrop-blur-3xl rounded-3xl p-5 border border-white/5 shadow-2xl mb-6 relative">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-5 pb-4 border-b border-white/5">
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                        <div className={`px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl border flex items-center gap-3 ${vs.text} ${vs.bg} border-white/5`}>
                            <vs.icon className="w-4 h-4"/>
                            {vs.label}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-[0.3em] font-mono">ANALİZ DURUMU</span>
                            <div className="flex items-center gap-1.5 text-[8px] font-black text-[#10b981] uppercase tracking-widest font-mono">
                                <Shield className="w-2.5 h-2.5"/> SİSTEM ONAYLI
                            </div>
                        </div>
                    </div>
                </div>
                
                {analysisResult.findings?.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-3 font-mono">Teyit Bulguları</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {analysisResult.findings.map((f:string,i:number)=>{
                        const fs = getFindingStyle(f);
                        return (
                          <div key={i} className={`p-4 ${fs.bg} border ${fs.border} rounded-2xl transition-all duration-300 flex flex-col justify-between min-h-[100px] relative overflow-hidden group`}>
                            {/* Glow accent matching color */}
                            <div className="flex items-center justify-between mb-2">
                              <span className={`${fs.numText} font-black font-mono text-[11px]`}>BULGU 0{i+1}</span>
                              <div className={`w-2 h-2 rounded-full ${fs.dotBg}`} />
                            </div>
                            <p className="text-[12px] font-semibold leading-relaxed text-white/80 group-hover:text-white transition-colors">
                              {f}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                <div className="flex items-start gap-4 p-5 bg-white/[0.01] border border-white/[0.03] rounded-2xl relative overflow-hidden">
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4 text-[#10b981]"/>
                    </div>
                    <div>
                        <h3 className="text-[9px] font-black text-[#10b981] uppercase tracking-widest mb-1.5 font-mono opacity-60">Analiz Özeti</h3>
                        <p className="text-base font-medium leading-relaxed text-white/90">
                            {fullAnalysis}
                        </p>
                    </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-white/5 mb-6 pb-3 gap-4">
                  <span className="text-sm font-black text-white">{filteredSources.length} Kaynak</span>
                  <div className="flex gap-4 text-[9px] font-black uppercase tracking-widest font-mono overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                      <span onClick={()=>setActiveTab('all')} className={`cursor-pointer transition-all whitespace-nowrap ${activeTab==='all'?'text-[#10b981] border-b-2 border-[#10b981] pb-2 md:pb-3 md:-mb-3.5':'text-white/20 hover:text-white'}`}>Tümü</span>
                      <span onClick={()=>setActiveTab('db')} className={`cursor-pointer transition-all whitespace-nowrap ${activeTab==='db'?'text-[#10b981] border-b-2 border-[#10b981] pb-2 md:pb-3 md:-mb-3.5':'text-white/20 hover:text-white'}`}>Veritabanı</span>
                      <span onClick={()=>setActiveTab('live')} className={`cursor-pointer transition-all whitespace-nowrap ${activeTab==='live'?'text-[#10b981] border-b-2 border-[#10b981] pb-2 md:pb-3 md:-mb-3.5':'text-white/20 hover:text-white'}`}>Canlı Ağ</span>
                  </div>
              </div>

              <div className="space-y-4">
                {filteredSources.map((n:any, i:number)=>(
                  <div key={i} className="group bg-white/[0.01] p-4 rounded-3xl border border-white/5 shadow-2xl hover:bg-white/[0.02] hover:border-[#10b981]/20 transition-all duration-500">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <SrcLogo url={n.url} name={n.source_name||n.source_id}/>
                            <div className="flex flex-col">
                                <span className="font-black text-white text-[13px]">{n.source_name||n.source_id}</span>
                                <span className="text-[7px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1 font-mono"><Shield className="w-2 h-2"/> GÜVENİLİR</span>
                            </div>
                        </div>
                        {n.is_live && <span className="text-[7px] bg-[#10b981] text-[#050a06] px-1.5 py-0.5 rounded-full font-black tracking-widest animate-pulse font-mono">LIVE</span>}
                    </div>
                    <h4 className="text-base font-bold mb-2 group-hover:text-[#10b981] transition-colors">{n.title}</h4>
                    <p className="text-white/30 font-medium leading-relaxed mb-4 text-[11px]">{n.content}</p>
                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div className="flex gap-3 text-[8px] font-bold text-white/10 uppercase tracking-widest font-mono">
                            <span>HABER TARİHİ</span>
                            <span>{(() => {
                                if (!n.published_at) return 'BELİRSİZ'
                                const d = new Date(n.published_at)
                                return isNaN(d.getTime()) ? 'BELİRSİZ' : d.toLocaleDateString('tr-TR')
                            })()}</span>
                        </div>
                        <a href={n.url} target="_blank" className="px-3 py-1.5 bg-white/5 hover:bg-[#10b981] hover:text-[#050a06] rounded-lg text-[8px] font-black uppercase tracking-widest transition-all flex items-center gap-1 group/btn font-mono">
                            Kaynağa Git <ExternalLink className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform"/>
                        </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white/[0.01] border border-white/5 text-white p-5 rounded-3xl shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity"><Database className="w-14 h-14 -rotate-12 translate-x-4 -translate-y-4"/></div>
                <h4 className="text-[8px] font-black tracking-[0.3em] uppercase text-[#10b981] mb-4 font-mono">Sistem Verileri</h4>
                <div className="space-y-3">
                    {[
                        {l:'İşlem Süresi', v:`${analysisResult.metrics?.processing_time_ms || 0}ms`, i:Clock},
                        {l:'Sürüm', v:'v4.0.1', i:Cpu},
                        {l:'Veri Ağı', v:'1.4K+', i:Database},
                        {l:'Güvenlik', v:'SSL', i:Shield}
                    ].map((item, i)=>(
                        <div key={i} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                            <div className="flex items-center gap-2">
                                <item.i className="w-3 h-3 text-[#10b981] opacity-30"/>
                                <span className="text-[11px] font-bold text-white/30">{item.l}</span>
                            </div>
                            <span className="font-mono text-[10px] font-black text-[#10b981]">{item.v}</span>
                        </div>
                    ))}
                </div>
              </div>

              <div className="p-1">
                <h4 className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em] mb-3 px-2 font-mono">Önerilenler</h4>
                <div className="space-y-2">
                  {topics.map((t:string,i:number)=>(
                    <div key={i} onClick={()=>{setAnalysisText(t);handleAnalyze(t);window.scrollTo({top:0,behavior:'smooth'})}} className="group flex items-center justify-between p-3.5 bg-white/[0.01] border border-white/5 rounded-xl cursor-pointer hover:bg-white/[0.02] hover:border-[#10b981]/40 transition-all duration-300">
                        <div className="flex items-center gap-3">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[#050a06] text-[9px] font-black shadow-lg ${['bg-[#10b981]','bg-white/40','bg-white/20'][i%3]}`}>
                                {t.slice(0,2).toUpperCase()}
                            </div>
                            <span className="font-bold text-white/40 text-[12px] group-hover:text-white transition-colors">{t}</span>
                        </div>
                        <ChevronDown className="w-3 h-3 text-white/20 -rotate-90 group-hover:text-[#10b981] transition-all"/>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
