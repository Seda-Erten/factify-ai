import type { Metadata } from 'next'
import { Space_Grotesk, Inter } from 'next/font/google'
import Navbar from '../components/Navbar'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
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
    title: 'FactCheck-AI | Haber Doğrulama Platformu',
    description: 'Yapay zeka destekli haber doğrulama ve analiz platformu.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="tr" className={`${spaceGrotesk.variable} ${inter.variable}`}>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
            </head>
            <body>
                <Navbar />
                {children}
            </body>
        </html>
    )
}
