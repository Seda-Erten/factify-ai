export type Language = 'tr' | 'en';

export const translations = {
  tr: {
    // Navbar
    nav_home: 'Ana Akış',
    nav_verify: 'Doğrulama Merkezi',
    nav_explore: 'Keşfet',
    nav_dashboard: 'Panel',
    nav_profile: 'Profil',
    nav_logout: 'Güvenli Çıkış',
    nav_login: 'Giriş Yap',
    nav_get_started: 'Başla',

    // Hero
    hero_label: 'AI · Haber Doğrulama · Gerçek Zamanlı',
    hero_title: 'Küresel Analiz ve Doğrulama Ağı',
    hero_placeholder: 'İddia, URL veya manuel hedef girin...',
    hero_exec: 'ÇALIŞTIR',

    // Dashboard
    dash_welcome: 'Hoş Geldiniz',
    dash_stats_title: 'Analitik Özet',
    dash_total_verifications: 'Toplam Doğrulama',
    dash_trust_score: 'Güven Skoru Ortalaması',
    dash_recent_activity: 'Son Hareketler',

    // Auth Modal
    auth_title: 'Akreditasyon',
    auth_subtitle: 'Bağımsız Haber Analizi Yetkilendirmesi',
    auth_login_tab: 'Giriş',
    auth_register_tab: 'Kayıt Ol',
    auth_forgot_tab: 'Şifremi Unuttum',
    auth_email: 'E-posta Adresi',
    auth_password: 'Şifre',
    auth_full_name: 'Ad Soyad',
    auth_submit_login: 'Sisteme Bağlan',
    auth_submit_register: 'Hesap Oluştur',

    // Global
    search_placeholder: 'Analiz edilecek metni girin...',
    verify_btn: 'SORGULAMAYI BAŞLAT',
    verify_loading: 'ANALİZ EDİLİYOR',
    back_to_feed: 'ANA AKIŞA DÖN',
    system_ready: 'SİSTEM ANALİZE HAZIR',
    protocol_label: 'PROTOKOL',
    accuracy_label: 'HASSASİYET',
  },
  en: {
    // Navbar
    nav_home: 'Main Feed',
    nav_verify: 'Verification Center',
    nav_explore: 'Explore',
    nav_dashboard: 'Dashboard',
    nav_profile: 'Profile',
    nav_logout: 'Logout',
    nav_login: 'Login',
    nav_get_started: 'Get Started',

    // Hero
    hero_label: 'AI · News Verification · Real-Time',
    hero_title: 'Global Analysis & Verification Network',
    hero_placeholder: 'Enter claim, URL or manual target...',
    hero_exec: 'EXECUTE',

    // Dashboard
    dash_welcome: 'Welcome',
    dash_stats_title: 'Analytics Overview',
    dash_total_verifications: 'Total Verifications',
    dash_trust_score: 'Avg. Trust Score',
    dash_recent_activity: 'Recent Activity',

    // Auth Modal
    auth_title: 'Accreditation',
    auth_subtitle: 'Independent News Analysis Authorization',
    auth_login_tab: 'Login',
    auth_register_tab: 'Register',
    auth_forgot_tab: 'Forgot Password',
    auth_email: 'Email Address',
    auth_password: 'Password',
    auth_full_name: 'Full Name',
    auth_submit_login: 'System Connect',
    auth_submit_register: 'Create Account',

    // Global
    search_placeholder: 'Enter text to analyze...',
    verify_btn: 'START ANALYZING',
    verify_loading: 'ANALYZING',
    back_to_feed: 'BACK TO FEED',
    system_ready: 'SYSTEM READY',
    protocol_label: 'PROTOCOL',
    accuracy_label: 'ACCURACY',
  }
};
