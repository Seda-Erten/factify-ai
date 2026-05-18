import type { Metadata } from 'next'
import { Libre_Baskerville, Inter } from 'next/font/google'
import Navbar from '../components/Navbar'
import ConditionalFooter from '../components/ConditionalFooter'
import { AuthProvider } from '../contexts/AuthContext'
import './globals.css'

const serif = Libre_Baskerville({
    weight: ['400', '700'],
    subsets: ['latin'],
    variable: '--font-serif',
    display: 'swap',
})

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-body',
    display: 'swap',
})

export const metadata: Metadata = {
    title: 'Factify AI | Bağımsız Haber Analizi ve Doğrulama Merkezi',
    description: 'Gazetecilik standartlarında, yapay zeka destekli profesyonel haber doğrulama platformu.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="tr" className={`${serif.variable} ${inter.variable}`}>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
            </head>
            <body className="antialiased">
                <AuthProvider>
                    <Navbar />
                    {children}
                    <ConditionalFooter />
                </AuthProvider>
            </body>
        </html>
    )
}
