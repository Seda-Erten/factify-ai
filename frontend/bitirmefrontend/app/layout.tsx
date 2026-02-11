import type { Metadata } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import './globals.css'

const playfair = Playfair_Display({
    subsets: ['latin'],
    variable: '--font-serif',
    display: 'swap',
})

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap',
})

export const metadata: Metadata = {
    title: 'FactCheck-AI | Yapay Zeka Destekli Haber Doğrulama',
    description: '6 katmanlı yapay zeka analizi ile haberleri ve iddiaları doğrulayın. Semantik analiz, çapraz kaynak doğrulama ve şeffaf XAI açıklamaları.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="tr" className={`${playfair.variable} ${inter.variable}`}>
            <body>{children}</body>
        </html>
    )
}
