<p align="left">
  <img src="./frontend/public/logo-yolnexa.svg" alt="YOLNEXA Intelligence — Predict. Prevent. Perform." height="64" />
</p>

# YOLNEXA Intelligence — V.1.0.3

**Predict. Prevent. Perform.**  
*Yapay Zekâ Destekli Lojistik Risk, Gecikme Tahmini ve Operasyon Kontrol Merkezi*

[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-V.1.0.3-2563EB.svg)](./KONTRAT.md)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF.svg)](./.github/workflows/ci.yml)

**YOLNEXA Intelligence** *(eski proje adı: ROTAGUARD AI | alan adı tercihi: `yolnexa.ai`)*; lojistik operasyon yöneticileri, sevkiyat koordinatörleri ve filo yöneticileri için geliştirilmiş, **şeffaf deterministik risk hesaplama motorunu (`RG-RISK-1.1`)** **n8n + Google Gemini** tabanlı ve **insan onayı gerektiren** operasyonel karar desteğiyle ayrıştırarak birleştiren tam yığın (full-stack) Türkçe lojistik kontrol merkezidir.

> **Tek Kaynaklı Teknik Sözleşme:** Mimari kurallar, `RG-RISK-1.1` risk formülleri, veri modeli, test sonuçları ve açık eksiklikler için [`KONTRAT.md`](./KONTRAT.md) dosyasına bakın.

---

## 1. Projenin Amacı

Karayolu taşımacılığında sevkiyat gecikmeleri çoğu zaman geç fark edilir ve operasyon ekipleri şeffaf olmayan tahminlere güvenmek zorunda kalır. YOLNEXA Intelligence, ticari SaaS kalitesinde tasarlanmış olup üç temel hedefe odaklanır:

1. **Predict — Şeffaf ve Denetlenebilir Sayısal Risk Hesabı:** Trafik, hava durumu, araç arızası, rota geçmişi ve **sürücü 4,5 saat kesintisiz sürüş / 45 dakika zorunlu mola kuralını** Gemini’den tamamen bağımsız deterministik bir motorla (`RG-RISK-1.1`) hesaplamak.
2. **Prevent — İnsan Onaylı Yapay Zekâ Karar Desteği:** Hesaplanmış deterministik çıktıları n8n Webhook üzerinden Google Gemini’ye yorumlatarak profesyonel Türkçe operasyonel aksiyon önerileri üretmek; yapay zekânın sayısal skoru veya varış tahminini değiştirmesini teknik olarak engellemek.
3. **Perform — Kalıcı Operasyon Takibi:** Sevkiyat, araç, sürücü, risk analizi geçmişi, operasyonel uyarı ve AI öneri kararlarını SQLite + Prisma ORM üzerinde kalıcı biçimde yönetmek.

---

## 2. Temel Özellikler (V.1.0.3)

- **Operasyon Merkezi (`/operasyon`):** SQLite veritabanından anlık hesaplanan 5 KPI kartı, 3 Recharts grafiği (Sevkiyat Performansı, Risk Dağılımı, Gecikme Nedenleri), öncelikli riskli sevkiyatlar, son uyarılar ve AI önerileri.
- **Sevkiyat Yönetimi (`/sevkiyatlar`):** Tam CRUD (ekleme, düzenleme, onaylı silme), arama, çoklu filtreleme, modal içi hızlı araç ve sürücü kaydı, sürücü kesintisiz sürüş süresi (`dk`) girişi, detay modalında `RG-RISK-1.1` puan ve mola dökümü, deterministik ve n8n+Gemini analiz tetikleme.
- **Deterministik Risk Motoru `RG-RISK-1.1` (`/risk-analizi`):**
  - `0–100` aralığında tamamen deterministik risk puanı ve yapılandırılabilir başlangıç eşikleri (`0–29 Düşük`, `30–59 Orta`, `60–100 Yüksek` — SQLite `RiskConfig`).
  - **Sürücü 4,5 Saat / 45 Dakika Zorunlu Mola Kuralı:** `270 dk` kesintisiz sürüş sınırında zorunlu `45 dk` mola ve uzun rotalarda tekrar eden mola blokları çift sayım olmadan ETA’ya ve risk skoruna yansıtılır; eksik sürüş süresi sessizce `0` kabul edilmez (`EXPLICIT`, `ESTIMATED_FROM_DEPARTURE`, `NOT_STARTED`, `MISSING_UNREPORTED`).
  - **Tutarlı Durum Ayrımı:** `riskScore`, `riskLevel`, `deliveryDelayStatus` (`ON_TIME | MINOR_DELAY | DELAYED`) ve operasyonel `status` ayrıştırılmıştır; `LOW` riskli bir sevkiyat asla `AT_RISK` durumuna düşmez.
  - Veritabanına yazmadan çalışan interaktif senaryo simülatörü ve `Zorunlu Mola` sütunlu analiz geçmişi.
- **n8n + Google Gemini Önerileri (`/ai-onerileri`):** Deterministik çıktıları n8n Webhook’a ileten, n8n bağlı değilken sahte AI yanıtı üretmeden açık uyarı gösteren, kaynak ayrımını (`Canlı n8n + Gemini` vs `Simülasyon Örneği`) ve insan onay akışını (`PENDING / APPROVED / IMPLEMENTED / REJECTED`) yöneten ekran.
- **Canlı Lojistik Haritası (`/harita`):** Leaflet Türkiye haritası, API anahtarsız koyu filtreli ve standart OpenStreetMap katmanı, risk renkli işaretçiler, rota çizimi ve açık simülasyon konum bildirimi.
- **Analitik ve Raporlama (`/raporlar`):** Tarih, risk kategorisi ve veri kaynağı filtreleri, veritabanı agregasyon grafikleri ve Windows Excel uyumlu UTF-8 BOM CSV dışa aktarımı (`yolnexa-rapor-YYYY-MM-DD.csv`).
- **Uyarı Merkezi (`/uyarilar`):** 5 uyarı tipi (`HIGH_DELAY_RISK`, `VEHICLE_BREAKDOWN`, `SEVERE_WEATHER`, `DEADLINE_APPROACHING`, `CRITICAL_SHIPMENT`) için kalıcı geçmiş, inceleme notu ve tekil/toplu inceleme yönetimi.
- **URL Yönlendirme, 404 ve Performans:** Bağımlılıksız History API yönlendirmesi, bilinmeyen adresler için kontrollü Türkçe 404 ekranı, tüm modüllerde `React.lazy` + `Suspense` ve Vite `manualChunks` kod bölme (`0` chunk boyut uyarısı).
- **Güvenli Demo Sıfırlama:** 16 gerçekçi Türkiye lojistik demo sevkiyatı (`RG-2026-1001` – `RG-2026-1016`); varsayılan sıfırlamada kullanıcı kayıtlarını korur.

---

## 3. Teknoloji Yığını

| Katman | Teknolojiler ve Doğrulanmış Sürümler |
| :--- | :--- |
| **Frontend** | React `18.3.1`, TypeScript `5.9.3` (strict), Vite `6.4.6`, Tailwind CSS `4.3.5`, Recharts `2.15.4`, Leaflet `1.9.4`, Lucide React `0.487.0`, `@oddbird/popover-polyfill 0.5.0`, yerel History API yönlendirici |
| **Backend** | Node.js (`22 LTS` CI / `20+` uyumlu), Express.js `4.22.3`, TypeScript `5.9.3` (strict), Zod `3.25.76`, Helmet `8.3.0`, CORS `2.8.5`, `tsx 4.23.15` |
| **Veritabanı & ORM** | SQLite + Prisma ORM `6.19.3` (`dev.db` geliştirme / izole `test.db` test ayrımı) |
| **Test & CI** | Vitest `3.2.7`, Supertest `^7.0.0` (6 test dosyası, 38 test), GitHub Actions (`.github/workflows/ci.yml`) |
| **Otomasyon & AI** | n8n Webhook + Google Gemini API (`gemini-2.0-flash`, iş akışı şablonu `n8n/yolnexa-intelligence-workflow.json`) — *canlı bağlantı opsiyoneldir ve kullanıcının kendi n8n/Gemini ortamında kurulur* |

---

## 4. Mimari Yapı

```text
┌──────────────────────────────┐        REST API (/api/*)        ┌─────────────────────────────────────┐
│   YOLNEXA Intelligence UI    │ ──────────────────────────────► │      Backend API (Express + TS)     │
│  React 18 + Vite + Tailwind  │ ◄────────────────────────────── │  Zod Validation + Helmet + Errors   │
│  Recharts + Leaflet + Router │           JSON / CSV            │  Deterministik Motor (RG-RISK-1.1)  │
└──────────────────────────────┘                                 └──────────┬────────────────┬─────────┘
                                                                            │                │
                                                           Prisma ORM       │                │ Webhook (POST,
                                                       (dev.db / test.db)   ▼                │ opsiyonel Header Auth)
                                                                 ┌──────────────────┐        ▼
                                                                 │      SQLite      │  ┌──────────────────────────┐
                                                                 │  7 Tablo Şeması  │  │  n8n İş Akışı (7 Düğüm)  │
                                                                 └──────────────────┘  │  Google Gemini (PaLM)    │
                                                                                       │  Credentials Kasası      │
                                                                                       └──────────────────────────┘
```

### Proje Klasör Yapısı

```text
yolnexa/
├── .github/workflows/ci.yml             # GitHub Actions CI (typecheck, izole test.db testleri, build)
├── .env.example                         # Sahte yer tutuculu ortam değişkeni şablonu
├── .gitignore                           # .env*, *.db, *.sqlite*, node_modules, dist, log koruması
├── KONTRAT.md                           # Tek kaynaklı teknik sözleşme (V.1.0.3 — YOLNEXA Intelligence)
├── LICENSE                              # MIT Lisansı
├── CONTRIBUTING.md                      # Açık kaynak katkı rehberi
├── SECURITY.md                          # Güvenlik politikası ve bildirim süreci
├── README.md                            # Proje dokümantasyonu
├── package.json                         # Kök monorepo betikleri (v1.0.3)
├── n8n/
│   ├── yolnexa-intelligence-workflow.json # n8n'e içe aktarılabilir 7 düğümlü iş akışı
│   └── WORKFLOW_SPEC.md                 # Webhook ve Gemini JSON sözleşmesi
├── metin/                               # Proje vizyonu, mimari, veritabanı, otomasyon, test planı ve sürüm notları
├── backend/
│   ├── vitest.config.ts                 # İzole test.db globalSetup + testEnv yapılandırması
│   ├── prisma/
│   │   ├── schema.prisma                # 7 normalleştirilmiş tablo (RG-RISK-1.1 alanları dahil)
│   │   ├── migrations/                  # Prisma SQL migrasyon geçmişi
│   │   └── seed.ts                      # 16 simülasyon demo sevkiyatı yükleyicisi
│   └── src/
│       ├── config/env.ts                # Zod env doğrulama + test ortamı dev.db koruma engeli
│       ├── lib/                         # Prisma istemcisi, hata zarfı, Zod şemaları
│       ├── services/                    # riskEngine (RG-RISK-1.1), n8nService, alertService, demoService
│       ├── routes/                      # 8 REST API modülü (26 uç nokta)
│       └── __tests__/                   # 6 test dosyası (38 birim & API entegrasyon testi)
└── frontend/
    ├── public/                          # favicon.svg, logo-yolnexa.svg, logo-yolnexa-mark.svg
    ├── vite.config.ts                   # /api proxy + manualChunks kod bölme
    └── src/
        ├── App.tsx                      # React.lazy, Suspense, History API yönlendirme ve 404
        ├── lib/                         # API istemcisi, router, Türkçe formatlayıcılar, şehir koordinatları
        ├── components/                  # AppShell, Sidebar, YolnexaLogo, native <dialog>, Toast, KPI, Rozetler
        └── features/                    # 7 operasyon modülü
```

---

## 5. Kurulum Adımları

### Ön Gereksinimler
- **Node.js** `20+` (CI ve geliştirme için **Node.js `22 LTS`** önerilir)
- **npm** `10+`
- *(Opsiyonel — Canlı Gemini analizi için)* **n8n** ve **Google Gemini API Anahtarı**

> **Windows PowerShell Notu:** Sisteminizde PowerShell betik yürütme politikası (`ExecutionPolicy`) kısıtlıysa aşağıdaki komutlarda `npm` yerine `npm.cmd`, `npx` yerine `npx.cmd` kullanın.

### 1. Depoyu Klonlama ve Bağımlılıkları Kurma

```bash
git clone https://github.com/denizkok/yolnexa.git
cd yolnexa

npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2. Ortam Değişkenlerini Hazırlama

`.env.example` şablonunu `backend/.env` olarak kopyalayın:

```bash
# macOS / Linux
cp .env.example backend/.env
```

```powershell
# Windows (PowerShell)
Copy-Item .env.example backend\.env
```

### 3. SQLite Veritabanını Kurma ve Demo Verilerini Yükleme

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

*(Veya tek komutla: `npm run db:setup`)*  
Bu adım `backend/prisma/dev.db` SQLite veritabanını oluşturur, tüm migrasyonları uygular ve **16 simülasyon demo sevkiyatını** (araç, sürücü, risk analizi, uyarı ve 4 simülasyon önerisiyle birlikte) yükler.

---

## 6. Geliştirme Ortamının Çalıştırılması

Backend (`http://localhost:3001`) ve Frontend (`http://localhost:5173`) sunucularını tek komutla başlatmak için:

```bash
npm run dev
```

Ayrı terminallerde çalıştırmak isterseniz:

```bash
# Terminal 1 — Backend API (http://localhost:3001, sağlık kontrolü: /api/health)
npm run dev:backend

# Terminal 2 — Frontend Vite (http://localhost:5173)
npm run dev:frontend
```

### Opsiyonel: Canlı n8n + Google Gemini Kurulumu

1. n8n’i başlatın (ör. `npx n8n` veya Docker üzerinden `http://localhost:5678`).
2. n8n arayüzünde **Credentials → Add Credential → Google Gemini (PaLM) API** bölümüne kendi `GEMINI_API_KEY` anahtarınızı kaydedin.
3. **Workflows → Import from File** ile [`n8n/yolnexa-intelligence-workflow.json`](./n8n/yolnexa-intelligence-workflow.json) dosyasını içe aktarın.
4. `Google Gemini API Analizi` düğümünde oluşturduğunuz kimlik bilgisini seçin; üretim kullanımı için Webhook düğümünde **Header Auth** (`X-Yolnexa-Api-Key`) tanımlayın ve iş akışını **Active** yapın.
5. Webhook URL’sini `backend/.env` dosyasındaki `N8N_WEBHOOK_URL` (ve varsa `N8N_API_KEY`) alanına girip backend’i yeniden başlatın.

> **Önemli:** n8n bağlı değilken uygulama tüm deterministik modülleriyle sorunsuz çalışır. Canlı AI analizi istendiğinde sistem sahte çıktı üretmez; deterministik analizi kaydeder ve açık bağlantı uyarısı döndürür.

---

## 7. Test ve Build Komutları

```bash
# 1. TypeScript tip kontrolü (Backend + Frontend — 0 hata beklenir)
npm run typecheck

# 2. Backend birim & REST API entegrasyon testleri (6 dosya, 38 test — izole test.db üzerinde)
npm run test

# 3. Üretim derlemesi (Backend tsc + Frontend tsc & Vite build)
npm run build
```

- **Test Veritabanı İzolasyonu:** `npm run test` her koşuda `backend/prisma/test.db` oluşturur, migrasyonları uygular, 38 testi yürütür ve bitişte `test.db`’yi temizler. `backend/prisma/dev.db` testler tarafından asla açılmaz veya değiştirilmez (`assertSafeDatabaseUrlForRuntime` koruması).
- **Sürekli Entegrasyon (CI):** [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) her `push` ve `pull_request` olayında sabitlenen Node.js `22.14.0` sürümü üzerinde kurulum, `prisma generate`, backend/frontend `typecheck`, izole `test.db` testleri ve production `build` adımlarını doğrular.

---

## 8. Çevresel Değişkenler

Referans şablon: [`.env.example`](./.env.example) | Yerel çalışma dosyası: `backend/.env` *(Git tarafından yoksayılır)*.

| Değişken | Konum | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `backend/.env` | `development` | Çalışma ortamı (`development \| test \| production`) |
| `PORT` | `backend/.env` | `3001` | Express API dinleme portu |
| `FRONTEND_ORIGIN` | `backend/.env` | `http://localhost:5173` | Üretim ortamı CORS izni |
| `DATABASE_URL` | `backend/.env` | `file:./dev.db` | Geliştirme SQLite yolu *(test ortamında yoksayılır, izole `test.db` zorunludur)* |
| `N8N_WEBHOOK_URL` | `backend/.env` | `""` (boş) | Opsiyonel canlı n8n Webhook URL’si |
| `N8N_API_KEY` | `backend/.env` | `""` (boş) | Opsiyonel `X-Yolnexa-Api-Key` (ve geriye uyumlu `X-Rotaguard-Api-Key`) başlık anahtarı |
| `N8N_HEALTH_URL` | `backend/.env` | `""` (boş) | Opsiyonel özel n8n sağlık kontrolü adresi |
| `N8N_TIMEOUT_MS` | `backend/.env` | `25000` | n8n HTTP istek zaman aşımı (`2000–120000 ms`) |
| `RISK_LOW_MAX` | `backend/.env` | `29` | Düşük risk üst sınırı (`RISK_MEDIUM_MAX`’tan küçük olmalı) |
| `RISK_MEDIUM_MAX` | `backend/.env` | `59` | Orta risk üst sınırı (`60–100` yüksek risk) |
| `GEMINI_API_KEY` | **Yalnızca n8n Credentials** | Uygulamada yok | Asla frontend’e, `backend/.env` zorunlu alanına veya kaynak koda yazılmaz |

---

## 9. Mevcut Eksiklikler ve Sınırlar

Şeffaflık gereği V.1.0.3 itibarıyla henüz uygulanmamış veya doğrulanmamış alanlar aşağıda açıkça belirtilmiştir:

1. **Canlı n8n + Google Gemini Uçtan Uca Doğrulaması (`GERÇEK ENTEGRASYON GEREKLİ`):** `n8nService.test.ts` içindeki 8 test mock birim testleridir; gerçek bir n8n sunucusu ve canlı `GEMINI_API_KEY` ile uçtan uca üretim çağrısı kullanıcının kendi ortamında doğrulanmalıdır.
2. **Kimlik Doğrulama (`AuthN`), Yetkilendirme (`RBAC`) ve Hız Sınırlama (`Rate Limiting`):** Henüz uygulanmamıştır; doğrudan kamuya açık internete yayınlanmadan önce eklenmelidir.
3. **Otomatik Frontend ve E2E Testleri:** Vitest + Testing Library bileşen testleri ve Playwright E2E test paketi henüz eklenmemiştir.
4. **Harita Konumları:** Canlı haritadaki araç konumları gerçek GPS/telematik cihaz verisi değil, simülasyon koordinatlarıdır.
5. **Ölçek ve Filo Yönetimi:** `GET /api/shipments` için sunucu taraflı sayfalama (`limit`/`cursor`), bağımsız araç/sürücü düzenleme-silme ekranı ve aynı aracın eşzamanlı iki aktif sevkiyata atanmasını engelleyen kural henüz bulunmamaktadır.
6. **Bağımlılık Bakımı:** Geçişli npm denetim uyarılarının incelenmesi ve `recharts@2.x` → `v3` yükseltme değerlendirmesi sonraki bakım adımlarına bırakılmıştır.

---

## 10. Gelecek Geliştirme Hedefleri (Yol Haritası)

- **V.1.1.0 — Canlı AI & Güvenlik Sertleştirme:** Canlı n8n + Google Gemini uçtan uca doğrulama, Webhook Header Auth varsayılan şablon güncellemesi, kullanıcı kimlik doğrulaması (`AuthN` / `RBAC`) ve `express-rate-limit`.
- **V.1.2.0 — Test ve Ölçeklenebilirlik:** Otomatik frontend bileşen testleri, Playwright E2E test paketi, sunucu taraflı sayfalama ve bağımsız filo (araç/sürücü) yönetimi.
- **V.2.0.0 — Gerçek Telematik & Kurumsal Veritabanı:** Gerçek zamanlı GPS/telematik entegrasyonu, PostgreSQL desteği ve çoklu kiracı (multi-tenant) mimari.

---

## Belgeler ve Lisans

- Teknik Sözleşme: [`KONTRAT.md`](./KONTRAT.md)
- Sürüm Geçmişi: [`metin/SURUM_NOTLARI.txt`](./metin/SURUM_NOTLARI.txt)
- n8n İş Akışı Şartnamesi: [`n8n/WORKFLOW_SPEC.md`](./n8n/WORKFLOW_SPEC.md)
- Katkı Rehberi: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Güvenlik Politikası: [`SECURITY.md`](./SECURITY.md)
- Lisans: [MIT License](./LICENSE)
