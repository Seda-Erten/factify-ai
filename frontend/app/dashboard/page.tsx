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
    const { user, t, language, isAdmin } = useAuth()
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
            
            <div className="max-w-[1400px] mx-auto w-full px-6 md:px-14 lg:px-20 relative z-10">
                {/* Header Section */}
                <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-white/40 pb-10">
                    <div>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-8 h-px bg-[#B59954]" />
                            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-[#B59954]">
                                {adminMode ? 'SİSTEM YÖNETİCİSİ // GLOBAL ERİŞİM' : 'KONTROL PANELİ // KİŞİSEL ANALİZ MERKEZİ'}
                            </span>
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black text-[#2D2D44] tracking-tight uppercase">
                            Hoş Geldin, <span className="font-serif italic lowercase font-normal text-[#B59954]">{user.user_metadata?.full_name?.split(' ')[0] || user.email?.split('@')[0]}</span>
                        </h1>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        {isAdmin && (
                            <button 
                                onClick={() => setAdminMode(!adminMode)}
                                className={`flex items-center gap-3 px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all shadow-lg ${adminMode ? 'bg-[#D97706] text-white' : 'bg-white text-slate-800 border border-white hover:border-[#B59954]'}`}
                            >
                                <Settings className={`w-4 h-4 ${adminMode ? 'animate-spin' : ''}`} />
                                {adminMode ? 'Kullanıcı Modu' : 'Yönetici Modu'}
                            </button>
                        )}
                        <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest bg-white/60 backdrop-blur-md px-6 py-3 rounded-full border border-white shadow-sm text-slate-400 italic">
                            <Activity className="w-4 h-4 text-emerald-500" />
                            SİSTEM AKTİF // {new Date().toLocaleDateString('tr-TR')}
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    
                    {/* Left Column */}
                    <div className="lg:col-span-8 space-y-10">
                        
                        {/* Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[
                                { label: 'Toplam Doğrulama', value: adminMode ? globalStats?.totalVerifications : (stats?.totalVerifications || 0), icon: <Layers className="w-5 h-5" />, color: 'bg-[#B59954]/10 text-[#B59954]' },
                                { label: adminMode ? 'Global Kullanıcılar' : 'Güven Skoru', value: adminMode ? globalStats?.totalUsers : `%${stats?.avgTrustScore || 0}`, icon: adminMode ? <Users className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />, color: 'bg-emerald-500/10 text-emerald-600' },
                                { label: adminMode ? 'Haber İndeksi' : 'Favori Kategori', value: adminMode ? globalStats?.totalNews : (stats?.topCategory || 'N/A'), icon: <TrendingUp className="w-5 h-5" />, color: 'bg-amber-500/10 text-amber-600' },
                            ].map((card, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                                    className="bg-white/60 backdrop-blur-3xl border border-white p-8 rounded-[2.5rem] shadow-xl group hover:shadow-2xl transition-all"
                                >
                                    <div className={`${card.color} w-10 h-10 flex items-center justify-center mb-6 rounded-2xl`}>{card.icon}</div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{card.label}</p>
                                    <p className="text-3xl font-black text-[#2D2D44]">{card.value}</p>
                                </motion.div>
                            ))}
                        </div>

                        {/* Chart Area */}
                        <div className="bg-white/60 backdrop-blur-3xl border border-white p-10 rounded-[3rem] shadow-xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-10 opacity-[0.03] pointer-events-none">
                                <BarChart3 className="w-48 h-48" />
                            </div>
                            
                            <h3 className="text-xl font-black text-[#2D2D44] mb-10 border-b border-slate-100 pb-6 uppercase tracking-widest flex items-center justify-between">
                                {adminMode ? 'SİSTEM YÜKÜ VE DAĞILIMI' : 'ANALİZ DAĞILIMI'}
                                <span className="text-[10px] text-[#B59954] font-black tracking-[0.3em]">ANALİZ_RADARI</span>
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                <div className="space-y-8">
                                    {[
                                        { category: 'POLİTİKA', count: 42, color: 'bg-[#B59954]' },
                                        { category: 'EKONOMİ', count: 28, color: 'bg-sky-500' },
                                        { category: 'BİLİM', count: 18, color: 'bg-emerald-500' },
                                        { category: 'TEKNOLOJİ', count: 12, color: 'bg-[#2D2D44]' },
                                    ].map((row, i) => (
                                        <div key={i} className="space-y-3">
                                            <div className="flex justify-between items-end">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{row.category}</span>
                                                <span className="text-xl font-black text-[#2D2D44]">%{row.count}</span>
                                            </div>
                                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                                <motion.div initial={{ width: 0 }} animate={{ width: `${row.count}%` }} transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                                                    className={`h-full ${row.color} rounded-full`}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="border-l border-slate-100 pl-12 flex flex-col justify-center gap-8">
                                     <div className="space-y-2">
                                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Doğruluk Oranı</p>
                                         <p className="text-4xl font-black text-[#2D2D44]">94.8<span className="text-xl text-[#B59954]">%</span></p>
                                     </div>
                                     <div className="space-y-2">
                                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Analiz Hızı</p>
                                         <p className="text-4xl font-black text-[#2D2D44]">0.82<span className="text-xl text-[#B59954]">ms</span></p>
                                     </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Recent Activity */}
                    <AnimatePresence mode="wait">
                        {!adminMode && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="lg:col-span-4 flex flex-col gap-10">
                                <div className="bg-white/80 backdrop-blur-3xl border border-white p-10 rounded-[3rem] shadow-xl sticky top-32">
                                     <h3 className="text-xl font-black text-[#2D2D44] mb-10 pb-6 border-b border-slate-100 flex items-center justify-between">
                                        SON AKTİVİTELER
                                        <Clock className="w-5 h-5 text-[#B59954]" />
                                     </h3>

                                     <div className="space-y-8 max-h-[600px] overflow-y-auto pr-4 no-scrollbar">
                                        {loading ? (
                                            <div className="py-10 text-center text-slate-400 animate-pulse">Yükleniyor...</div>
                                        ) : activities.length > 0 ? activities.map((item, i) => (
                                            <motion.div key={item.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex gap-4 group">
                                                <div className="flex-shrink-0 w-px bg-slate-100 relative mt-2 group-last:bg-transparent">
                                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#B59954] shadow-[0_0_8px_rgba(181,153,84,0.6)]" />
                                                </div>
                                                <div className="pb-8">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-sm
                                                            ${item.type === 'verify' ? 'bg-[#2D2D44] text-white' : 'bg-[#B59954] text-white'}`}>
                                                            {item.type === 'verify' ? 'DOĞRULAMA' : 'KEŞFET'}
                                                        </span>
                                                    </div>
                                                    <h4 className="text-sm font-black text-[#2D2D44] leading-snug group-hover:text-[#B59954] transition-colors">{item.title}</h4>
                                                    {item.result && <p className="text-[10px] text-[#B59954] font-black mt-1 tracking-[0.2em] uppercase italic">{item.result}</p>}
                                                </div>
                                            </motion.div>
                                        )) : (
                                            <div className="py-10 text-center text-slate-400">
                                                <FileText className="w-10 h-10 mx-auto mb-4 opacity-10" />
                                                <p className="text-[10px] font-black uppercase tracking-widest">Henüz aktivite yok</p>
                                            </div>
                                        )}
                                     </div>
                                     
                                     <Link href="/verify" className="mt-8 block w-full py-5 bg-[#B59954] text-white text-center text-[11px] font-black uppercase tracking-[0.3em] rounded-full hover:shadow-2xl hover:scale-[1.02] active:scale-95 transition-all">
                                        Yeni Analiz Başlat
                                     </Link>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="mt-40 pt-16 border-t border-white/40 text-[10px] font-black text-slate-300 flex justify-between uppercase tracking-[0.4em] italic">
                    <span>FACTCHECK SUITE 2026</span>
                    <span>{adminMode ? 'ROOT SECURE SHELL' : 'VERIFIED DATA HUB'}</span>
                </div>
            </div>
        </main>
    )
}
