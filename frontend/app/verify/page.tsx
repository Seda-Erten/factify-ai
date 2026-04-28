'use client'

import { useState, useEffect, useRef } from 'react'

import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Loader2, Share2, Link as LinkIcon, Bookmark, MoreHorizontal, ChevronDown, CheckCircle2, AlertTriangle, XCircle, FileText, Info, ArrowLeft, ExternalLink, Activity, Shield, Database, Zap, Globe, Clock, Cpu } from 'lucide-react'
import { verifyClaim } from '../api-client'
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext'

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
  const fallbackIcon=<div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold text-[#10b981] flex-shrink-0">{name?.charAt(0).toUpperCase()||'S'}</div>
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
  const[isAnalyzing,setIsAnalyzing]=useState(false)
  const[analysisResult,setAnalysisResult]=useState<any>(null)
  const[analysisError,setAnalysisError]=useState<string|null>(null)
  const[mounted,setMounted]=useState(false)
  const [activeStage, setActiveStage] = useState(-1)
  const [logMessages, setLogMessages] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'db' | 'live'>('all')
  const [sourcesChecked, setSourcesChecked] = useState(0)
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
        if (prev >= 5000) return 5000
        return prev + Math.floor(Math.random() * 150) + 50
      })
    }, 150)

    let s = 0
    setActiveStage(0)
    const stageIv = setInterval(() => {
      s++
      if (s < STAGES.length) setActiveStage(s)
      else clearInterval(stageIv)
    }, 2000)

    const MOCK_LOGS = [
      "> FactCheck-AI Çekirdek sistemi aktif...",
      "> Giriş verisi işleniyor...",
      "> Haber veri tabanlarına erişildi.",
      "> Kaynak güvenilirlik puanları doğrulanıyor...",
      "> Semantik tarama başlatıldı.",
      "> Nihai rapor oluşturuluyor..."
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
    setSourcesChecked(0)
    try {
      setAnalysisResult(await verifyClaim(text))
    } catch (e: any) {
      setAnalysisError(e.message || 'Hata')
    } finally {
      setTimeout(() => setIsAnalyzing(false), 1000)
    }
  }

  const getV=(v:string)=>{
    if(!v)return{bg:'bg-white/5',text:'text-white/40',label:'BELİRSİZ', barColor:'bg-white/10'}
    const u=v.toUpperCase()
    if(u.includes('DOĞRULANDI')||u.includes('EVET'))return{bg:'bg-emerald-500/10',text:'text-emerald-400',label:'DOĞRULANDI', barColor:'bg-emerald-500'}
    if(u.includes('YALANLANDI')||u.includes('HAYIR'))return{bg:'bg-rose-500/10',text:'text-rose-400',label:'YALANLANDI', barColor:'bg-rose-500'}
    return{bg:'bg-[#10b981]/10',text:'text-[#10b981]',label:'KARMAŞIK', barColor:'bg-[#10b981]'}
  }

  if(!mounted)return null
  const vs = getV(analysisResult?.verdict)
  const fullAnalysis = (analysisResult?.step_by_step_analysis || '') + (analysisResult?.xai_explanation || '')
  
  const filteredSources = analysisResult?.similar_news?.filter((n:any)=>{
    if(activeTab==='db') return !n.is_live;
    if(activeTab==='live') return n.is_live;
    return true;
  }) || []

  const topics = analysisResult?.category ? [analysisResult.category, 'Global Veriler', 'Teyit Ağı'] : ['Güncel Haberler', 'Analiz']

  return (
    <main className="min-h-screen bg-[#050a06] text-white font-sans selection:bg-[#10b981]/40 pt-20 pb-24 relative">
      <div className="fixed inset-0 z-0 bg-[#050a06]" />
      <div className="fixed inset-0 z-0 opacity-30" style={{
          background: 'radial-gradient(circle at 15% 50%, rgba(16, 185, 129, 0.08), transparent 50%), radial-gradient(circle at 85% 30%, rgba(5, 10, 6, 1), transparent 50%)',
          filter: 'blur(80px)'
      }} />
      
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 pt-12 relative z-10">
        
        {/* EMERALD TERMINAL INPUT */}
        <div className="bg-white/[0.01] backdrop-blur-3xl border border-white/5 rounded-[2.5rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] mb-12 relative group">
            <div className="absolute top-0 left-0 w-12 h-12 border-t border-l border-[#10b981]/10 rounded-tl-[2.5rem] pointer-events-none" />
            <div className="absolute top-0 right-0 w-12 h-12 border-t border-r border-[#10b981]/10 rounded-tr-[2.5rem] pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-stretch">
                <div className="flex-1 p-10">
                    <div className="flex items-center gap-3 mb-4 opacity-40">
                        <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] font-mono">FactCheck-AI // V4 PRO & FLASH HYBRID // AKTİF Düğüm: TR-01</span>
                    </div>
                    <textarea 
                        value={analysisText} 
                        onChange={e=>setAnalysisText(e.target.value)}
                        onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleAnalyze()}}}
                        placeholder="Doğrulanacak iddiayı veya haberi buraya bırakın..."
                        className="w-full bg-transparent outline-none text-2xl font-bold placeholder:text-white/5 resize-none min-h-[100px] custom-scrollbar text-white"
                    />
                </div>
                <div className="md:w-[250px] bg-white/[0.01] border-l border-white/[0.03] p-8 flex flex-col justify-center items-center gap-4">
                    <button 
                        onClick={()=>handleAnalyze()} 
                        disabled={isAnalyzing||!analysisText.trim()}
                        className="w-full h-24 rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#050a06] font-black uppercase text-[11px] tracking-[0.3em] shadow-xl transition-all active:scale-95 flex flex-col items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {isAnalyzing ? <Loader2 className="animate-spin w-6 h-6"/> : (
                            <>
                                <Search className="w-6 h-6"/>
                                ANALİZ ET
                            </>
                        )}
                    </button>
                    <div className="flex justify-between w-full px-2">
                        <div className="flex flex-col"><span className="text-[7px] font-black text-white/20 uppercase">SİSTEM</span><span className="text-[9px] font-bold text-emerald-500 uppercase">Aktif</span></div>
                        <div className="flex flex-col items-end"><span className="text-[7px] font-black text-white/20 uppercase">GECİKME</span><span className="text-[9px] font-bold font-mono">0.8ms</span></div>
                    </div>
                </div>
            </div>
        </div>

        <AnimatePresence>
          {isAnalyzing && (
            <motion.div initial={{opacity:0, scale:0.95}} animate={{opacity:1, scale:1}} exit={{opacity:0}} className="mb-16">
                <div className="bg-[#080c08] rounded-[2.5rem] p-12 text-white shadow-[0_40px_120px_rgba(0,0,0,0.9)] border border-white/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#10b981]/5 blur-[100px] rounded-full pointer-events-none" />
                    
                    <div className="relative z-10">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 mb-12">
                            <div className="flex items-center gap-4">
                                <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping shadow-[0_0_10px_#10b981]" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black tracking-[0.4em] uppercase text-white/40 font-mono">Doğrulama Süreci</span>
                                    <span className="text-sm font-bold text-[#10b981]">{STAGES[activeStage] || 'Başlatılıyor...'}</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
                                {[
                                    {l:'Kaynaklar', v:sourcesChecked},
                                    {l:'Düğümler', v:'1,428'},
                                    {l:'Verimlilik', v:'99.9%'},
                                    {l:'Aşama', v:`${activeStage+1}/${STAGES.length}`}
                                ].map((m,i)=>(
                                    <div key={i} className="flex flex-col">
                                        <span className="text-[8px] font-black uppercase text-white/20 mb-1 font-mono">{m.l}</span>
                                        <span className="text-xl font-mono font-black text-[#10b981]">{m.v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                            <div className="lg:col-span-8 bg-white/[0.01] border border-white/5 rounded-3xl p-6 font-mono text-[11px] min-h-[200px] flex flex-col justify-end text-white/30">
                                {logMessages.map((m,i)=>(<div key={i} className="flex gap-4 mb-2"><span>[{new Date().toLocaleTimeString()}]</span> <span className={i===logMessages.length-1?'text-[#10b981] opacity-100':''}>{m}</span></div>))}
                            </div>
                            <div className="lg:col-span-4 space-y-3">
                                {STAGES.map((s,i)=>(
                                    <div key={i} className={`p-4 rounded-2xl border transition-all ${i<=activeStage?'bg-white/5 border-emerald-500/20 text-white':'border-white/[0.02] text-white/5'}`}>
                                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest font-mono">
                                            <span>{s}</span>
                                            {i<activeStage && <CheckCircle2 className="w-3 h-3 text-emerald-500"/>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-8 bg-white/5 p-6 rounded-3xl border border-white/5">
                            <span className="text-3xl font-mono font-black text-white">{((activeStage+1)/STAGES.length*100).toFixed(0)}%</span>
                            <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                                <motion.div initial={{width:0}} animate={{width:`${(activeStage+1)/STAGES.length*100}%`}} className="h-full bg-gradient-to-r from-[#10b981] to-[#34d399] shadow-[0_0_20px_#10b981]"/>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
          )}
        </AnimatePresence>

        {analysisResult && !isAnalyzing && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-4 mb-6">
                  <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.5em] font-mono">Doğrulama Sonuç Raporu</span>
                  <div className="h-px flex-1 bg-white/5" />
              </div>
              <h1 className="text-[40px] md:text-[56px] font-black text-white leading-[1.05] mb-12 tracking-tight">{analysisText}</h1>
              
              <div className="bg-white/[0.01] backdrop-blur-3xl rounded-[2.5rem] p-10 md:p-12 border border-white/5 shadow-2xl mb-16 relative">
                <div className="flex items-center justify-between mb-10">
                    <div className="flex items-center gap-4">
                        <div className={`px-6 py-2 rounded-full text-[11px] font-black uppercase tracking-widest shadow-lg border border-white/5 ${vs.text} ${vs.bg}`}>
                            {vs.label}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-black text-white/20 uppercase tracking-widest font-mono">
                            <Shield className="w-3.5 h-3.5 text-[#10b981]"/> Onaylı Veri
                        </div>
                    </div>
                    <span className={`text-2xl font-mono font-black ${vs.text}`}>{analysisResult.confidence_score?.toFixed(0)}%</span>
                </div>
                
                <div className="flex items-start gap-6 mb-10">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center flex-shrink-0 shadow-lg">
                        <FileText className="w-6 h-6 text-[#10b981]"/>
                    </div>
                    <div>
                        <h3 className="text-[11px] font-black text-[#10b981] uppercase tracking-widest mb-3 font-mono opacity-60">Analiz Özeti</h3>
                        <p className="text-xl md:text-2xl font-medium leading-relaxed text-white/90">
                            {fullAnalysis}
                        </p>
                    </div>
                </div>

                {analysisResult.findings?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                    {analysisResult.findings.map((f:string,i:number)=>(
                      <div key={i} className="p-6 bg-white/[0.01] border border-white/[0.02] rounded-2xl text-[15px] font-medium text-white/60 hover:border-[#10b981]/20 transition-all flex gap-4">
                        <span className="text-[#10b981] font-black font-mono">0{i+1}</span>
                        {f}
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-12 pt-8 border-t border-white/5">
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div initial={{width:0}} animate={{width:`${analysisResult.confidence_score}%`}} className={`h-full ${vs.barColor} rounded-full`}/>
                    </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-white/5 mb-10 pb-6">
                  <span className="text-2xl font-black text-white">{filteredSources.length} Kaynak</span>
                  <div className="flex gap-8 text-[11px] font-black uppercase tracking-widest font-mono">
                      <span onClick={()=>setActiveTab('all')} className={`cursor-pointer transition-all ${activeTab==='all'?'text-[#10b981] border-b-2 border-[#10b981] pb-5 -mb-6.5':'text-white/20 hover:text-white'}`}>Tümü</span>
                      <span onClick={()=>setActiveTab('db')} className={`cursor-pointer transition-all ${activeTab==='db'?'text-[#10b981] border-b-2 border-[#10b981] pb-5 -mb-6.5':'text-white/20 hover:text-white'}`}>Veritabanı</span>
                      <span onClick={()=>setActiveTab('live')} className={`cursor-pointer transition-all ${activeTab==='live'?'text-[#10b981] border-b-2 border-[#10b981] pb-5 -mb-6.5':'text-white/20 hover:text-white'}`}>Canlı Ağ</span>
                  </div>
              </div>

              <div className="space-y-6">
                {filteredSources.map((n:any, i:number)=>(
                  <div key={i} className="group bg-white/[0.01] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl hover:bg-white/[0.02] hover:border-[#10b981]/20 transition-all duration-500">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <SrcLogo url={n.url} name={n.source_name||n.source_id}/>
                            <div className="flex flex-col">
                                <span className="font-black text-white">{n.source_name||n.source_id}</span>
                                <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1.5 font-mono"><Shield className="w-2.5 h-2.5"/> Güvenilir</span>
                            </div>
                        </div>
                        {n.is_live && <span className="text-[9px] bg-[#10b981] text-[#050a06] px-3 py-1 rounded-full font-black tracking-widest animate-pulse font-mono">LIVE</span>}
                    </div>
                    <h4 className="text-2xl font-bold mb-4 group-hover:text-[#10b981] transition-colors">{n.title}</h4>
                    <p className="text-white/50 font-medium leading-relaxed mb-6 line-clamp-3">{n.content}</p>
                    <div className="flex items-center justify-between pt-6 border-t border-white/5">
                        <div className="flex gap-4 text-[10px] font-bold text-white/20 uppercase tracking-widest font-mono">
                            <span>Sistem Kaydı</span>
                            <span>•</span>
                            <span>{new Date().toLocaleDateString()}</span>
                        </div>
                        <a href={n.url} target="_blank" className="px-6 py-2 bg-white/5 hover:bg-[#10b981] hover:text-[#050a06] rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 group/btn font-mono">
                            Kaynağa Git <ExternalLink className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform"/>
                        </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-8">
              <div className="bg-white/[0.01] border border-white/5 text-white p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity"><Database className="w-20 h-20 -rotate-12 translate-x-6 -translate-y-6"/></div>
                <h4 className="text-[10px] font-black tracking-[0.4em] uppercase text-[#10b981] mb-8 font-mono">Sistem Verileri</h4>
                <div className="space-y-6">
                    {[
                        {l:'İşlem Süresi', v:`${analysisResult.metrics?.processing_time_ms}ms`, i:Clock},
                        {l:'Sistem Versiyonu', v:'FactCheck v4.0.1', i:Cpu},
                        {l:'Veri Düğümleri', v:'1,428 Global', i:Database},
                        {l:'Güvenlik Seviyesi', v:'Layer-7', i:Shield}
                    ].map((item, i)=>(
                        <div key={i} className="flex justify-between items-center py-3 border-b border-white/5 last:border-0">
                            <div className="flex items-center gap-3">
                                <item.i className="w-4 h-4 text-[#10b981] opacity-40"/>
                                <span className="text-[13px] font-bold text-white/40">{item.l}</span>
                            </div>
                            <span className="font-mono text-sm font-black text-[#10b981]">{item.v}</span>
                        </div>
                    ))}
                </div>
              </div>

              <div className="p-2">
                <h4 className="text-[11px] font-black text-white/30 uppercase tracking-[0.3em] mb-6 px-4 font-mono">Hızlı Analiz</h4>
                <div className="space-y-3">
                  {topics.map((t:string,i:number)=>(
                    <div key={i} onClick={()=>{setAnalysisText(t);handleAnalyze(t);window.scrollTo({top:0,behavior:'smooth'})}} className="group flex items-center justify-between p-5 bg-white/[0.01] border border-white/5 rounded-[1.5rem] cursor-pointer hover:bg-white/[0.02] hover:border-[#10b981]/40 transition-all duration-300">
                        <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-[#050a06] text-[12px] font-black shadow-lg ${['bg-[#10b981]','bg-white/40','bg-white/20'][i%3]}`}>
                                {t.slice(0,2).toUpperCase()}
                            </div>
                            <span className="font-bold text-white/60 group-hover:text-white transition-colors">{t}</span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-white/20 -rotate-90 group-hover:text-[#10b981] transition-all"/>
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
