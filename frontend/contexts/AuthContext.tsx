'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../utils/supabase'
import { translations, Language } from '../utils/translations'
import { User } from '@supabase/supabase-js'

interface AuthContextType {
    user: User | null
    profile: any | null
    loading: boolean
    language: Language
    setLanguage: (lang: Language) => void
    t: (key: string) => string
    signOut: () => Promise<void>
    isAdmin: boolean
    refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [profile, setProfile] = useState<any | null>(null)
    const [loading, setLoading] = useState(true)
    const [language, setLanguageState] = useState<Language>('tr')
    const [isAdmin, setIsAdmin] = useState(false)

    const fetchProfile = async (userId: string) => {
        try {
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single()
            if (data) setProfile(data)
        } catch (err) {
            console.error('Error fetching profile:', err)
        }
    }

    const refreshProfile = async () => {
        if (user) await fetchProfile(user.id)
    }

    useEffect(() => {
        // Load language preference
        const savedLang = localStorage.getItem('factcheck_lang') as Language
        if (savedLang && (savedLang === 'tr' || savedLang === 'en')) {
            setLanguageState(savedLang)
        }

        // Handle Auth
        supabase.auth.getSession().then(({ data: { session } }) => {
            const currentUser = session?.user || null
            setUser(currentUser)
            if (currentUser) fetchProfile(currentUser.id)
            setLoading(false)
        })

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            const currentUser = session?.user || null
            setUser(currentUser)
            if (currentUser) fetchProfile(currentUser.id)
            else setProfile(null)
            setLoading(false)
        })

        return () => subscription.unsubscribe()
    }, [])

    useEffect(() => {
        if (user) {
            // Admin Check
            const adminRole = user.app_metadata?.role === 'admin'
            const adminEmail = user.email === 'seda12345@gmail.com' // Kendi mailinle değiştir
            setIsAdmin(adminRole || adminEmail)
        } else {
            setIsAdmin(false)
        }
    }, [user])

    const setLanguage = (lang: Language) => {
        setLanguageState(lang)
        localStorage.setItem('factcheck_lang', lang)
    }

    const t = (key: string) => {
        const dictionary = translations[language] as any
        return dictionary[key] || key
    }

    const signOut = async () => {
        await supabase.auth.signOut()
    }

    return (
        <AuthContext.Provider value={{ user, profile, loading, language, setLanguage, t, signOut, isAdmin, refreshProfile }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
