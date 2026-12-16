<div align="center">

<img src="docs/images/hero-banner.jpg" alt="Factify AI Banner" width="100%" />

<br />
<br />

<img src="docs/images/live-ticker.svg" alt="Factify AI Canlı Sistem Akışı" width="100%" />

<br />
<br />

[![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-pgvector-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](./extension)

<p>
  <strong>Yapay Zeka Destekli Bağımsız Haber Analizi, İddia Doğrulama (Fact-Checking) ve Dezenformasyon Tespit Platformu</strong>
</p>

<p>
  <a href="#-özellikler">Özellikler</a> •
  <a href="#-doğrulama-mimarisi">Mimari</a> •
  <a href="#-proje-yapısı">Proje Yapısı</a> •
  <a href="#-kurulum-ve-çalıştırma">Kurulum</a> •
  <a href="#-veri-toplama-ve-bakım-komutları">Komutlar</a> •
  <a href="#-temel-api-endpointleri">API</a>
</p>

</div>

---

## 📌 Proje Hakkında

**Factify AI (FactCheck-AI)**, kullanıcıların girdiği metin tabanlı iddiaları veya haber bağlantılarını (URL) hem yerel vektör veritabanındaki güncel haber arşiviyle hem de canlı web/haber aramalarıyla karşılaştırarak doğrulayan uçtan uca bir yapay zeka sistemidir.

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>⚡ Backend (FastAPI)</h3>
      <p>Hibrit RAG arama, 768 boyutlu Türkçe embedding modeli (<code>factcheck-judge-model</code>), NLI çelişki analizi, kaynak güvenilirlik puanlaması ve Llama 3.3 70B muhakeme motoru.</p>
    </td>
    <td width="33%" valign="top">
      <h3>🌐 Frontend (Next.js 14)</h3>
      <p><strong>Emerald Noir</strong> tasarım diliyle geliştirilmiş; Three.js 3D interaktif haber küresi, canlı doğrulama stüdyosu, keşfet akışı, benchmark ve kullanıcı paneli.</p>
    </td>
    <td width="33%" valign="top">
      <img src="extension/icons/icon128.png" alt="Chrome Extension Icon" width="28" align="left" />
      <h3>&nbsp;Chrome Uzantısı (MV3)</h3>
      <p>X (Twitter), Reddit ve Instagram gibi platformlarda gezinirken seçili metni veya sayfayı sağ tık menüsüyle doğrudan doğrulama stüdyosuna gönderir.</p>
    </td>
  </tr>
</table>

---

## ✨ Özellikler

- **Hibrit RAG Doğrulama Pipeline'ı**:
  - **Vektör Arama (`Supabase + pgvector`)**: Türkçe haberlere uyarlanmış (`paraphrase-multilingual-mpnet-base-v2` tabanlı) 768 boyutlu embedding modeli ile semantik benzerlik araması.
  - **Canlı Haber ve Web Araması (`Serper.dev`)**: Veritabanında yer almayan son dakika gelişmeleri için gerçek zamanlı Google News ve web araması.
  - **URL İçerik Kazıma**: Doğrudan haber linki yapıştırıldığında sayfa başlığı ve paragraf içeriğini HTML'den otomatik ayrıştırma.
- **NLI + LLM Tabanlı Karar ve XAI Açıklaması**:
  - Kanıtlarla iddia arasındaki *entailment / contradiction / neutral* ilişkilerini analiz eder.
  - Kaynak otorite katmanı ve sayısal çelişki kontrollerinden geçirerek **`DOĞRULANDI`**, **`YANILTICI`** veya **`ŞÜPHELİ`** kararı ile açıklanabilir (XAI) özet ve bulgular üretir.
- **Otomatik RSS Haber Toplayıcı & Trend Ajanı**:
  - AA, TRT Haber ve Hürriyet gibi kaynakların RSS akışlarından haberleri çeker, kategorize eder, `og:image` görsellerini ve 768 boyutlu vektörlerini üretip Supabase'e kaydeder.
  - Trend analiz ajanı (`auto_verify_agent.py`) kümelenen güncel haber trendlerini otomatik doğrular.
- **Modüler Web Sayfaları**:
  - `/` (3D Küre & Canlı Veri Akışı) • `/verify` (Doğrulama Stüdyosu) • `/explore` (Kategori Bazlı Keşfet) • `/dashboard` (Analiz Geçmişi) • `/benchmark` (Model Değerlendirme) • `/profile` (Kullanıcı Profili)

---

## 🏗️ Doğrulama Mimarisi

<div align="center">
  <img src="docs/images/pipeline-diagram.svg" alt="Factify AI Hibrit Doğrulama Mimarisi" width="100%" />
</div>

<details>
<summary>📐 Metin Tabanlı Mimari Diyagramı (Mermaid)</summary>

```mermaid
flowchart LR
    Ext["Chrome Uzantısı<br/>(Manifest V3)"] -->|"/verify?text=..."| FE["Next.js 14 Frontend<br/>(localhost:3000)"]
    User["Kullanıcı"] --> FE
    FE -->|"REST API (POST /verify, GET /news...)"| BE["FastAPI Backend<br/>(localhost:8000)"]

    subgraph RAG["Kanıt Toplama & Analiz"]
        BE -->|"768-d Embedding"| DB[("Supabase PostgreSQL<br/>+ pgvector")]
        BE -->|"Canlı Arama"| Serper["Serper.dev<br/>(Google News / Web)"]
        BE -->|"NLI & Muhakeme"| LLM["LLM Servisi<br/>(Llama 3.3 70B)"]
    end

    RSS["RSS Kaynakları<br/>(AA, TRT, Hürriyet)"] -->|"news_scraper.py"| DB
```

</details>

---

## 📁 Proje Yapısı

```text
factcheck-bitirme/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI uygulaması ve tüm API endpoint'leri
│   │   ├── db.py                       # Supabase istemci bağlantısı
│   │   ├── models.py                   # Pydantic veri şemaları
│   │   ├── embedding.py                # 768 boyutlu Türkçe embedding modeli ve batch üretici
│   │   ├── news_scraper.py             # RSS haber toplayıcı, kategorizasyon ve embedding kaydı
│   │   ├── search_provider.py          # Serper.dev canlı haber/web arama sağlayıcısı
│   │   └── services/
│   │       ├── verification_service.py # Uçtan uca doğrulama ve puanlama pipeline'ı
│   │       ├── nli_service.py          # Doğal Dil Çıkarımı (NLI) analizi
│   │       └── llm_service.py          # LLM istemcisi ve yapılandırılmış muhakeme
│   ├── scripts/
│   │   ├── auto_verify_agent.py        # Trend haberleri otomatik doğrulayan ajan
│   │   ├── evaluate_system.py          # Sistem doğruluk değerlendirme script'i
│   │   └── benchmark_report.json       # Benchmark sonuç raporu
│   ├── tests/
│   │   └── test_verify.py              # Doğrulama testleri
│   └── requirements.txt
├── frontend/
│   ├── app/                            # Next.js App Router sayfaları
│   ├── components/                     # HeroScene (3D), Navbar, NewsCard, SourcesShowcase, Footer
│   ├── contexts/                       # AuthContext
│   ├── utils/                          # Supabase yardımcı fonksiyonları
│   └── package.json
├── extension/
│   ├── manifest.json                   # Chrome Extension Manifest V3 yapılandırması
│   ├── background.js                   # Sağ tık menüsü ve sekme içerik yakalama
│   ├── content.js & content.css        # Sosyal medya sayfa entegrasyonu
│   └── popup.html & popup.js           # Uzantı açılır pencere arayüzü
└── docs/
    └── images/                         # README görselleri ve animasyonlu SVG diyagramlar
```

---

## ⚙️ Kurulum ve Çalıştırma

### Ön Gereksinimler
- **Python 3.13** (önerilen)
- **Node.js 18+** ve **npm**
- **Supabase** projesi (`pgvector` aktif)
- **DeepInfra / OpenAI uyumlu LLM API anahtarı** ve **Serper.dev API anahtarı**

### 1. Backend Kurulumu

`backend/.env` dosyasını oluşturup aşağıdaki değişkenleri tanımlayın:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_key
SERPER_API_KEY=your_serper_api_key
DEEPINFRA_API_KEY=your_llm_api_key
HF_API_KEY=your_huggingface_api_key
```

> Not: `LLM_API_KEY` veya `LLM_BASE_URL` (varsayılan: `https://api.deepinfra.com/v1/openai`) ve `FRONTEND_URL` (varsayılan: `http://localhost:3000`) değişkenleri de isteğe bağlı olarak ayarlanabilir.

Sanal ortamı kurup backend sunucusunu başlatın:

```powershell
cd backend
py -3.13 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\uvicorn.exe app.main:app --reload
```

Backend varsayılan olarak **`http://127.0.0.1:8000`** adresinde çalışır. API dokümantasyonuna `http://127.0.0.1:8000/docs` üzerinden ulaşabilirsiniz.

---

### 2. Frontend Kurulumu

`frontend/.env.local` dosyasını oluşturun:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Bağımlılıkları kurup geliştirme sunucusunu başlatın:

```powershell
cd frontend
npm install
npm run dev
```

Frontend varsayılan olarak **`http://localhost:3000`** adresinde açılır.

---

### 3. Chrome Uzantısı Kurulumu

1. Chrome tarayıcısında `chrome://extensions` adresini açın.
2. Sağ üstten **Geliştirici modu (Developer mode)** seçeneğini aktif edin.
3. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıklayıp proje içindeki `extension/` klasörünü seçin.
4. Frontend (`http://localhost:3000`) ve Backend (`http://localhost:8000`) çalışırken herhangi bir sayfada metin seçip sağ tıklayarak **"FactCheck-AI ile Doğrula"** seçeneğini kullanabilirsiniz.

---

## 🛠️ Veri Toplama ve Bakım Komutları

Tüm komutlar `backend/` klasörü içerisinden çalıştırılmalıdır:

| Amaç | Komut |
| :--- | :--- |
| **Güncel RSS haberlerini çek ve kaydet** | `.\venv\Scripts\python.exe -m app.news_scraper` |
| **Embedding'i eksik haberler için vektör üret** | `.\venv\Scripts\python.exe -m app.embedding` |
| **Trend haberleri otomatik doğrula** | `.\venv\Scripts\python.exe scripts\auto_verify_agent.py` |
| **Sistem performans/doğruluk değerlendirmesi** | `.\venv\Scripts\python.exe scripts\evaluate_system.py` |

---

## 🔌 Temel API Endpoint'leri

| Yöntem | Endpoint | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/` | Servis sağlık ve durum kontrolü |
| `POST` | `/verify` | Metin veya URL tabanlı iddia doğrulama |
| `GET` | `/news` | Kategoriye ve kullanıcıya göre haber akışı |
| `GET` | `/news/hero` | 3D küre görselleştirmesi için haber seti |
| `GET` | `/sources` | Kayıtlı haber kaynakları |
| `GET` | `/stats/global` | Platform genel istatistikleri |
