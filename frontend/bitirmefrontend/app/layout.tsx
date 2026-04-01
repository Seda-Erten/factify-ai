import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Inter } from 'next/font/google'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    variable: '--font-display',
    display: 'swap',
})

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-body',
    display: 'swap',
})

export const metadata: Metadata = {
    title: 'FactCheck-AI | Yapay Zeka Destekli Haber Doğrulama',
    description: '6 katmanlı yapay zeka analizi ile haberleri ve iddiaları doğrulayın.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="tr" className={`${jakarta.variable} ${inter.variable}`}>
            <body>{children}</body>
        </html>
    )
}
