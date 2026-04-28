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
            if (adminMode && isAdmin) {
                const gStats = await getGlobalStats()
                setGlobalStats(gStats)
            } else {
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
        <main className="min-h-screen bg-[#FDFCFB] selection:bg-[#D4B773]/30 relative flex flex-col pt-32 pb-20">
            {/* BRAND BACKGROUND */}
            <div className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFDF0]/80 via-[#FDF0CA]/80 to-[#E8CE90]/80 opacity-60 pointer-events-none" />
            <div className="fixed inset-0 z-0" style={{
                background: 'radial-gradient(circle at 10% 20%, rgba(212, 183, 115, 0.15), transparent 40%), radial-gradient(circle at 90% 80%, rgba(45, 45, 68, 0.05), transparent 40%)',
                filter: 'blur(80px)'
            }} />
            
            <div className="max-w-[1440px] mx-auto w-full px-6 md:px-14 lg:px-24 relative z-10">
                {/* Header Section */}
                <header className="mb-16 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-10 border-b border-black/5 pb-12">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <span className="px-3 py-1 bg-[#2D2D44] text-white text-[9px] font-black uppercase tracking-[0.3em] rounded-sm font-mono">NODE_AUTHORIZED</span>
                            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-[#B59954] font-mono">
                                {adminMode ? 'GLOBAL_CONTROL_PANEL' : 'PERSONAL_COMMAND_CENTER'}
                            </span>
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black text-[#2D2D44] tracking-tight uppercase leading-[0.95]">
                            Analist <span className="font-serif italic lowercase font-normal text-[#B59954] pr-2">{profile?.full_name?.split(' ')[0] || user.email?.split('@')[0]}</span>
                        </h1>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4">
                        {isAdmin && (
                            <button 
                                onClick={() => setAdminMode(!adminMode)}
                                className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest transition-all shadow-xl hover:scale-105 active:scale-95 ${adminMode ? 'bg-[#D97706] text-white' : 'bg-white text-slate-800 border border-slate-100 hover:border-[#B59954]'}`}
                            >
                                <Settings className={`w-4 h-4 ${adminMode ? 'animate-spin' : ''}`} />
                                {adminMode ? 'Kullanıcı Modu' : 'Yönetici Erişimi'}
                            </button>
                        )}
                        <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest bg-white/80 backdrop-blur-md px-8 py-4 rounded-full border border-slate-100 shadow-sm text-slate-400 italic">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            SİSTEM_AKTİF // {new Date().toLocaleDateString('tr-TR')}
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    
                    {/* Left Column: Metrics & Visualization */}
                    <div className="lg:col-span-8 space-y-12">
                        
                        {/* High-Impact Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {[
                                { label: 'Toplam Doğrulama', value: adminMode ? globalStats?.totalVerifications : (stats?.totalVerifications || 0), sub: 'Son 30 gün: +12%', icon: <Layers className="w-5 h-5" />, color: 'from-[#B59954] to-[#D4B773]' },
                                { label: adminMode ? 'Global Kullanıcılar' : 'Güven Skoru', value: adminMode ? globalStats?.totalUsers : `%${stats?.avgTrustScore || 0}`, sub: 'Ağ Otoritesi: Yüksek', icon: adminMode ? <Users className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />, color: 'from-emerald-500 to-teal-600' },
                                { label: adminMode ? 'Haber İndeksi' : 'Favori Kategori', value: adminMode ? globalStats?.totalNews : (stats?.topCategory || 'N/A'), sub: 'Veri Yoğunluğu: %92', icon: <TrendingUp className="w-5 h-5" />, color: 'from-[#2D2D44] to-[#4A4A6A]' },
                            ].map((card, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                                    className="bg-white border border-slate-100 p-10 rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] group hover:shadow-[0_30px_80px_rgba(181,153,84,0.15)] transition-all duration-500 relative overflow-hidden"
                                >
                                    <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${card.color} opacity-[0.03] rounded-bl-[5rem]`} />
                                    <div className={`w-12 h-12 flex items-center justify-center mb-8 rounded-2xl bg-gradient-to-br ${card.color} text-white shadow-lg`}>{card.icon}</div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">{card.label}</p>
                                    <p className="text-4xl font-black text-[#2D2D44] mb-4 tracking-tighter">{card.value}</p>
                                    <p className="text-[9px] font-bold text-[#B59954] uppercase tracking-widest italic">{card.sub}</p>
                                </motion.div>
                            ))}
                        </div>

                        {/* Interactive Analysis Radar */}
                        <div className="bg-[#2D2D44] rounded-[3.5rem] p-12 shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-16 opacity-5 pointer-events-none">
                                <Database className="w-64 h-64 text-white" />
                            </div>
                            
                            <div className="relative z-10">
                                <div className="flex justify-between items-center mb-16 border-b border-white/5 pb-8">
                                    <div>
                                        <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Analiz Radarı</h3>
                                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.3em]">Sector Distribution // Global Node Sync</p>
                                    </div>
                                    <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-full text-[10px] font-black text-[#B59954] uppercase tracking-widest">
                                        Canlı Veri Akışı
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-20">
                                    <div className="space-y-10">
                                        {[
                                            { category: 'POLİTİKA & GÜVENLİK', count: 42, color: 'bg-[#D4B773]' },
                                            { category: 'EKONOMİ & FİNANS', count: 28, color: 'bg-sky-400' },
                                            { category: 'BİLİM & TEKNOLOJİ', count: 18, color: 'bg-emerald-400' },
                                            { category: 'DİJİTAL KÜLTÜR', count: 12, color: 'bg-indigo-400' },
                                        ].map((row, i) => (
                                            <div key={i} className="space-y-4">
                                                <div className="flex justify-between items-end">
                                                    <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{row.category}</span>
                                                    <span className="text-2xl font-black text-white font-mono">%{row.count}</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                    <motion.div initial={{ width: 0 }} animate={{ width: `${row.count}%` }} transition={{ duration: 1.5, delay: 0.5 + i * 0.1 }}
                                                        className={`h-full ${row.color} rounded-full shadow-[0_0_15px_rgba(0,0,0,0.5)]`}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    
                                    <div className="bg-white/5 border border-white/10 rounded-[3rem] p-10 flex flex-col justify-around items-center text-center">
                                         <div className="space-y-2">
                                             <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">DOĞRULUK ORANI</p>
                                             <p className="text-6xl font-black text-white tracking-tighter">94.8<span className="text-2xl text-[#B59954]">%</span></p>
                                         </div>
                                         <div className="w-full h-px bg-white/10" />
                                         <div className="space-y-2">
                                             <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">ORTALAMA TEYİT HIZI</p>
                                             <p className="text-6xl font-black text-white tracking-tighter">0.82<span className="text-2xl text-[#B59954]">ms</span></p>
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
                                <div className="bg-white border border-slate-100 p-10 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.04)] sticky top-32 overflow-hidden">
                                     <div className="absolute top-0 right-0 w-32 h-32 bg-[#B59954]/5 rounded-bl-[5rem] -mr-10 -mt-10" />
                                     
                                     <h3 className="text-2xl font-black text-[#2D2D44] mb-12 flex items-center justify-between relative z-10">
                                        İSTİHBARAT AKIŞI
                                        <div className="p-3 bg-slate-50 rounded-2xl"><Clock className="w-5 h-5 text-[#B59954]" /></div>
                                     </h3>

                                     <div className="space-y-10 max-h-[600px] overflow-y-auto pr-2 no-scrollbar relative z-10">
                                        {loading ? (
                                            <div className="py-20 text-center space-y-4">
                                                <div className="w-12 h-12 border-4 border-[#B59954]/20 border-t-[#B59954] rounded-full animate-spin mx-auto" />
                                                <p className="text-[10px] font-black text-[#B59954] uppercase tracking-widest">Veriler Çekiliyor...</p>
                                            </div>
                                        ) : activities.length > 0 ? activities.map((item, i) => (
                                            <motion.div key={item.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex gap-6 group cursor-pointer">
                                                <div className="flex-shrink-0 w-px bg-slate-100 relative mt-2 group-last:bg-transparent">
                                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#B59954] group-hover:bg-[#B59954] transition-colors" />
                                                </div>
                                                <div className="pb-10">
                                                    <div className="flex items-center gap-3 mb-3">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest font-mono">
                                                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        <span className={`text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-full 
                                                            ${item.type === 'verify' ? 'bg-[#2D2D44] text-white' : 'bg-[#B59954]/10 text-[#B59954]'}`}>
                                                            {item.type === 'verify' ? 'ANALİZ' : 'KEŞFET'}
                                                        </span>
                                                    </div>
                                                    <h4 className="text-[14px] font-bold text-[#2D2D44] leading-snug group-hover:text-[#B59954] transition-colors">{item.title}</h4>
                                                    {item.result && (
                                                        <div className="mt-3 flex items-center gap-2">
                                                            <div className="w-1 h-1 rounded-full bg-[#B59954]" />
                                                            <p className="text-[9px] text-[#B59954] font-black uppercase tracking-widest italic">{item.result}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        )) : (
                                            <div className="py-20 text-center opacity-30">
                                                <FileText className="w-16 h-16 mx-auto mb-6 text-slate-200" />
                                                <p className="text-[10px] font-black uppercase tracking-[0.3em]">Aktivite Kaydı Bulunamadı</p>
                                            </div>
                                        )}
                                     </div>
                                     
                                     <Link href="/verify" className="mt-12 block w-full py-6 bg-gradient-to-r from-[#B59954] to-[#D4B773] text-white text-center text-[11px] font-black uppercase tracking-[0.4em] rounded-[2rem] shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-95 transition-all">
                                        YENİ ANALİZ BAŞLAT
                                    </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Meta */}
                <footer className="mt-40 pt-16 border-t border-black/5 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex items-center gap-6">
                        <div className="text-[10px] font-black text-[#2D2D44] uppercase tracking-[0.5em] italic">FACTCHECK // CORE_v6.02</div>
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <div className="text-[9px] font-black text-slate-300 uppercase tracking-[0.3em]">
                        SECURE_ACCESS_GRANTED // NODE_ID: {user.id.substring(0, 8).toUpperCase()}
                    </div>
                </footer>
            </div>
        </main>
    )
}
