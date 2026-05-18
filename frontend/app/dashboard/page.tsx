'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
    LayoutDashboard, 
    ShieldCheck, 
    Clock, 
    BarChart3, 
    Activity, 
    Zap, 
    ShieldAlert, 
    ArrowUpRight,
    Search,
    FileText,
    Globe,
    Settings,
    Users,
    Layers,
    TrendingUp,
    Database,
    Compass
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { getActivities, getUserStats, getGlobalStats, UserActivity } from '../../utils/supabase-helpers'
import Link from 'next/link'

export default function DashboardPage() {
    const { user, profile, t, language, isAdmin } = useAuth()
    const [stats, setStats] = useState<any>(null)
    const [globalStats, setGlobalStats] = useState<any>(null)
    const [activities, setActivities] = useState<UserActivity[]>([])
    const [mounted, setMounted] = useState(false)
    const [adminMode, setAdminMode] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        setMounted(true)
        if (user) {
            refreshData()
        }
    }, [user, adminMode])

    const refreshData = async () => {
        if (!user) return
        setLoading(true)
        try {
            // Global istatistikleri her zaman çek (kaynak sayısı vb. için)
            const gStats = await getGlobalStats()
            setGlobalStats(gStats)

            if (!(adminMode && isAdmin)) {
                const [s, a] = await Promise.all([
                    getUserStats(user.id),
                    getActivities(user.id)
                ])
                setStats(s)
                setActivities(a)
            }
        } catch (err) {
            console.error('refreshData error:', err)
        }
        setLoading(false)
    }

    if (!mounted || !user) return null

    return (
        <main className="min-h-screen bg-[#050a06] selection:bg-[#10b981]/30 relative flex flex-col pt-32 pb-20">
            {/* EMERALD NOIR BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-[#050a06]" />
            <div className="fixed inset-0 z-0 opacity-20" style={{
                background: 'radial-gradient(circle at 10% 20%, rgba(16, 185, 129, 0.1), transparent 40%), radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.05), transparent 40%)',
                filter: 'blur(100px)'
            }} />
            
            {/* Tactical Grid Overlay */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none" 
              style={{ 
                backgroundImage: 'linear-gradient(rgba(16,185,129,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.2) 1px, transparent 1px)', 
                backgroundSize: '40px 40px' 
              }} 
            />

            <div className="max-w-[1440px] mx-auto w-full px-6 md:px-14 lg:px-24 relative z-10">
                {/* Header Section */}
                <header className="mb-16 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-10 border-b border-white/5 pb-12">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <span className="px-3 py-1 bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 text-[9px] font-black uppercase tracking-[0.3em] rounded-sm font-mono">ANALİST ONAYLI</span>
                            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 font-mono">
                                {adminMode ? 'KÜRESEL YÖNETİM PANELİ' : 'KULLANICI KONTROL PANELİ'}
                            </span>
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight uppercase leading-[0.95]">
                            Hoş Geldin, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-[#34d399] italic lowercase font-normal pr-2">{profile?.full_name?.split(' ')[0] || user.email?.split('@')[0]}</span>
                        </h1>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4">
                        {isAdmin && (
                            <button 
                                onClick={() => setAdminMode(!adminMode)}
                                className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest transition-all shadow-xl hover:scale-105 active:scale-95 ${adminMode ? 'bg-emerald-600 text-[#050a06]' : 'bg-white/5 text-white/60 border border-white/10 hover:border-[#10b981]/40'}`}
                            >
                                <Settings className={`w-4 h-4 ${adminMode ? 'animate-spin' : ''}`} />
                                {adminMode ? 'Kullanıcı Modu' : 'Yönetici Erişimi'}
                            </button>
                        )}
                        <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest bg-white/5 backdrop-blur-3xl px-8 py-4 rounded-full border border-white/5 shadow-2xl text-white/40 italic font-mono">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                            SİSTEM AKTİF
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    
                    {/* Left Column: Metrics & Visualization */}
                    <div className="lg:col-span-8 space-y-12">
                        
                        {/* High-Impact Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {[
                                { label: 'Toplam Doğrulama', value: adminMode ? globalStats?.totalVerifications : (stats?.totalVerifications || 0), sub: 'Sistem Analiz Verisi', icon: <Layers className="w-5 h-5" />, color: 'from-[#10b981]/20 to-transparent' },
                                { label: adminMode ? 'Global Kullanıcılar' : 'Güven Skoru', value: adminMode ? globalStats?.totalUsers : `%${stats?.avgTrustScore || 0}`, sub: 'Ağ Otoritesi: Doğrulandı', icon: adminMode ? <Users className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />, color: 'from-emerald-500/20 to-transparent' },
                                { label: adminMode ? 'Haber İndeksi' : 'Favori Kategori', value: adminMode ? globalStats?.totalNews : (stats?.topCategory || 'N/A'), sub: `Aktif Kaynak: ${globalStats?.totalSources || 0}`, icon: <TrendingUp className="w-5 h-5" />, color: 'from-[#10b981]/10 to-transparent' },
                            ].map((card, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                                    className="bg-white/[0.01] border border-white/5 p-10 rounded-[3rem] shadow-2xl group hover:border-[#10b981]/30 transition-all duration-500 relative overflow-hidden"
                                >
                                    <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${card.color} opacity-20 rounded-bl-[5rem]`} />
                                    <div className="w-12 h-12 flex items-center justify-center mb-8 rounded-2xl bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 shadow-lg">{card.icon}</div>
                                    <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-2 font-mono">{card.label}</p>
                                    <p className="text-4xl font-black text-white mb-4 tracking-tighter">{card.value}</p>
                                    <p className="text-[9px] font-bold text-[#10b981] uppercase tracking-widest italic font-mono">{card.sub}</p>
                                </motion.div>
                            ))}
                        </div>

                        {/* Interactive Analysis Radar */}
                        <div className="bg-white/[0.01] border border-white/5 rounded-[3.5rem] p-12 shadow-2xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-16 opacity-5 pointer-events-none">
                                <Database className="w-64 h-64 text-[#10b981]" />
                            </div>
                            
                            <div className="relative z-10">
                                <div className="flex justify-between items-center mb-16 border-b border-white/5 pb-8">
                                    <div>
                                        <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Analiz Radarı</h3>
                                        <p className="text-[10px] text-white/20 font-bold uppercase tracking-[0.3em] font-mono">Sector Distribution</p>
                                    </div>
                                    <div className="px-6 py-3 bg-[#10b981]/10 border border-[#10b981]/20 rounded-full text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono">
                                        CANLI VERİ AKIŞI
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-20">
                                    <div className="space-y-10">
                                        {(globalStats?.categoryStats || [
                                            { category: 'POLİTİKA & GÜVENLİK', count: 42 },
                                            { category: 'EKONOMİ & FİNANS', count: 28 },
                                            { category: 'BİLİM & TEKNOLOJİ', count: 18 },
                                            { category: 'DİJİTAL KÜLTÜR', count: 12 },
                                        ]).map((row: any, i: number) => {
                                            const total = globalStats?.categoryStats?.reduce((acc: number, curr: any) => acc + (curr.count || 0), 0) || 100;
                                            const percentage = Math.round((row.count / total) * 100) || 0;
                                            const colors = ['bg-emerald-500', 'bg-emerald-600', 'bg-emerald-700', 'bg-emerald-800'];
                                            
                                            return (
                                                <div key={i} className="space-y-4">
                                                    <div className="flex justify-between items-end">
                                                        <span className="text-[10px] font-black text-white/30 uppercase tracking-widest font-mono">{row.category}</span>
                                                        <span className="text-2xl font-black text-[#10b981] font-mono">%{percentage}</span>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                        <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 1.5, delay: 0.5 + i * 0.1 }}
                                                            className={`h-full ${colors[i % 4]} rounded-full shadow-[0_0_15px_#10b981]/40`}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    
                                    <div className="bg-white/5 border border-white/10 rounded-[3rem] p-10 flex flex-col justify-around items-center text-center backdrop-blur-3xl">
                                         <div className="space-y-2">
                                             <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] font-mono">SİSTEM DOĞRULUK ORANI</p>
                                             <p className="text-6xl font-black text-white tracking-tighter">{globalStats?.accuracyRate || 98.4}<span className="text-2xl text-[#10b981]">%</span></p>
                                         </div>
                                         <div className="w-full h-px bg-white/10" />
                                         <div className="space-y-2">
                                             <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] font-mono">ORTALAMA TEYİT HIZI</p>
                                             <p className="text-6xl font-black text-white tracking-tighter">{globalStats?.avgSpeed || 0.84}<span className="text-2xl text-[#10b981]">sn</span></p>
                                         </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Intelligence Stream */}
                    <AnimatePresence mode="wait">
                        {!adminMode && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="lg:col-span-4">
                                <div className="bg-white/[0.01] border border-white/5 p-10 rounded-[3.5rem] shadow-2xl sticky top-32 overflow-hidden backdrop-blur-3xl">
                                     <div className="absolute top-0 right-0 w-32 h-32 bg-[#10b981]/5 rounded-bl-[5rem] -mr-10 -mt-10" />
                                     
                                     <h3 className="text-2xl font-black text-white mb-12 flex items-center justify-between relative z-10 font-mono">
                                        DOĞRULAMA AKIŞI
                                        <div className="p-3 bg-white/5 rounded-2xl border border-white/5"><Clock className="w-5 h-5 text-[#10b981]" /></div>
                                     </h3>

                                     <div className="space-y-10 max-h-[600px] overflow-y-auto pr-2 no-scrollbar relative z-10">
                                        {loading ? (
                                            <div className="py-20 text-center space-y-4">
                                                <div className="w-12 h-12 border-4 border-[#10b981]/10 border-t-[#10b981] rounded-full animate-spin mx-auto" />
                                                <p className="text-[10px] font-black text-[#10b981] uppercase tracking-widest font-mono">Yükleniyor...</p>
                                            </div>
                                        ) : activities.length > 0 ? activities.map((item, i) => (
                                            <motion.div key={item.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex gap-6 group cursor-pointer">
                                                <div className="flex-shrink-0 w-px bg-white/5 relative mt-2 group-last:bg-transparent">
                                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#050a06] border-2 border-[#10b981]/40 group-hover:border-[#10b981] transition-colors shadow-[0_0_8px_#10b981]" />
                                                </div>
                                                <div className="pb-10">
                                                    <div className="flex items-center gap-3 mb-3">
                                                        <span className="text-[9px] font-black text-white/20 uppercase tracking-widest font-mono">
                                                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        <span className={`text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-full border font-mono
                                                            ${item.type === 'verify' ? 'bg-[#10b981]/10 text-emerald-400 border-emerald-500/20' : 'bg-white/5 text-white/40 border-white/10'}`}>
                                                            {item.type === 'verify' ? 'ANALİZ' : 'KEŞFET'}
                                                        </span>
                                                    </div>
                                                    <h4 className="text-[14px] font-bold text-white/80 leading-snug group-hover:text-[#10b981] transition-colors">{item.title}</h4>
                                                    {item.result && (
                                                        <div className="mt-3 flex items-center gap-2">
                                                            <div className="w-1 h-1 rounded-full bg-[#10b981] shadow-[0_0_5px_#10b981]" />
                                                            <p className="text-[9px] text-[#10b981] font-black uppercase tracking-widest italic font-mono">{item.result}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        )) : (
                                            <div className="py-20 text-center opacity-10">
                                                <FileText className="w-16 h-16 mx-auto mb-6 text-white" />
                                                <p className="text-[10px] font-black uppercase tracking-[0.3em] font-mono">VERİ BULUNAMADI</p>
                                            </div>
                                        )}
                                     </div>
                                     
                                     <Link href="/verify" className="mt-12 block w-full py-6 bg-[#10b981] text-[#050a06] text-center text-[11px] font-black uppercase tracking-[0.4em] rounded-[2rem] shadow-2xl hover:bg-[#059669] hover:scale-[1.02] active:scale-95 transition-all font-mono">
                                        YENİ ANALİZ BAŞLAT
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </main>
    )
}
