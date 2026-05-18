'use client'

import { usePathname } from 'next/navigation'
import Footer from './Footer'

export default function ConditionalFooter() {
    const pathname = usePathname()
    
    // Keşfet sayfasında footer olmasını istemiyoruz (TikTok/Reels tarzı sonsuz akış için)
    if (pathname === '/explore') {
        return null
    }
    
    return <Footer />
}
