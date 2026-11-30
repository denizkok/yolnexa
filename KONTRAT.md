# YOLNEXA Intelligence — TEKNİK SÖZLEŞME VE MİMARİ KONTRAT (`KONTRAT.md`)

- **Ana Marka / Ürün Adı:** YOLNEXA / **YOLNEXA Intelligence** *(eski proje adı: ROTAGUARD AI)*
- **Slogan:** Predict. Prevent. Perform.
- **Alan Adı Tercihi:** `yolnexa.ai`
- **Hedef GitHub Deposu:** `denizkok/yolnexa` *(eski ad: `denizkok/rotaguard-ai`)*
- **Kontrat Sürümü:** V.1.0.3 (Marka Yenileme Senkronizasyonu: YOLNEXA Intelligence)
- **Senkronize Edilen Uygulama Kod Sürümü:** V.1.0.3 (`package.json` / `APP_VERSION`)
- **Son Güncelleme Tarihi:** 2026-11-30
- **Çalışma Dizini:** `<PROJECT_ROOT>`
- **Belge Rolü:** YOLNEXA Intelligence için sonraki tüm geliştirme, test, otomasyon ve açık kaynak yayınlama aşamalarında referans alınacak **tek kaynaklı (single source of truth) teknik sözleşme**.

> **Doğruluk İlkesi:** Bu sözleşmede yalnızca kaynak kodda, veritabanında ve çalıştırılan doğrulamalarda fiilen gözlemlenen özellikler "mevcut" olarak beyan edilir. Kodda bulunmayan veya canlı ortamda sınanmayan noktalar açıkça `UYGULANMADI`, `DOĞRULANMADI` veya `GERÇEK ENTEGRASYON GEREKLİ` olarak işaretlenmiştir. Mock birim testleri hiçbir yerde canlı Gemini doğrulaması olarak sunulmaz.

---

## 1. Projenin Amacı

YOLNEXA Intelligence (*Predict. Prevent. Perform.*), kurumsal SaaS kalitesinde tasarlanmış; karayolu sevkiyatlarında gecikme riskini önceden hesaplayan, deterministik risk analizi (`RG-RISK-1.1`) ile yapay zekâ tabanlı operasyonel karar desteğini birbirinden ayrıştıran Türkçe lojistik yönetim platformudur.

Temel hedefi, lojistik operasyon yöneticilerine, sevkiyat koordinatörlerine ve filo yöneticilerine:
1. Şeffaf, denetlenebilir, sürücü yasal sürüş/mola kuralını da içeren ve Gemini’den tamamen bağımsız sayısal gecikme/risk hesaplaması sunmak,
2. Hesaplanmış sonuçları n8n otomasyonu aracılığıyla Google Gemini’ye yorumlatarak **insan onayı gerektiren** Türkçe operasyonel aksiyon önerileri üretmek,
3. Sevkiyat, araç, sürücü, risk analizi, uyarı ve öneri verilerini SQLite üzerinde kalıcı olarak yönetmektir.

---

## 2. Ürün Kapsamı

### Mevcut Uygulanan Modüller (V.1.0.3 Kod Tabanı)
- **Operasyon Merkezi (`/operasyon`):** SQLite veritabanından canlı hesaplanan 5 KPI kartı, 3 Recharts grafiği (Sevkiyat Performansı, Risk Dağılımı, Gecikme Nedenleri), öncelikli riskli sevkiyatlar, son operasyonel uyarılar ve AI karar önerileri.
- **Sevkiyat Yönetimi (`/sevkiyatlar`):** Tam CRUD (oluşturma, güncelleme, onaylı silme), arama, durum/risk/kaynak filtreleri, modal içi hızlı araç ve sürücü ekleme, sürücü kesintisiz sürüş süresi (`dk`) girişi, detay modalında `RG-RISK-1.1` puan ve mola dökümü, deterministik ve n8n+Gemini analiz tetikleme.
- **Yapay Zekâ Risk Analizi (`/risk-analizi`):** Sürücü 4,5 saat / 45 dk zorunlu mola girdili deterministik risk simülatörü, SQLite `RiskConfig` tablosuna bağlı eşik/ağırlık kalibrasyonu (varsayılana sıfırlama dahil) ve `Zorunlu Mola` sütunlu `RiskAnalysis` geçmiş tablosu.
- **Yapay Zekâ Operasyon Önerileri (`/ai-onerileri`):** Canlı n8n+Gemini tetikleme paneli, kaynak ayrımı (`Canlı n8n + Gemini` vs `Simülasyon Örneği`), insan onayı akışı (`PENDING` / `APPROVED` / `IMPLEMENTED` / `REJECTED`) ve operatör notu.
- **Canlı Lojistik Haritası (`/harita`):** Leaflet Türkiye haritası, API anahtarsız koyu filtreli ve standart OpenStreetMap katmanı, risk renkli işaretçiler, açılır pencere, çıkış–mevcut konum–varış rota çizimi ve simülasyon konum bildirimi.
- **Analitik ve Raporlama (`/raporlar`):** Tarih, risk kategorisi ve veri kaynağı filtreleri, veritabanı tabanlı performans/neden grafikleri ve UTF-8 BOM CSV dışa aktarım.
- **Uyarı Merkezi (`/uyarilar`):** 5 uyarı tipi (`HIGH_DELAY_RISK`, `VEHICLE_BREAKDOWN`, `SEVERE_WEATHER`, `DEADLINE_APPROACHING`, `CRITICAL_SHIPMENT`) için SQLite geçmişi, filtreleme, inceleme notu ve tekil/toplu inceleme yönetimi.
- **URL Tabanlı Yönlendirme ve 404 Yönetimi:** Bağımlılıksız History API yönlendiricisi ve bilinmeyen URL yolları için kontrollü Türkçe 404 ekranı.
- **Güvenli Demo Sıfırlama:** Kullanıcı kayıtlarını varsayılan olarak koruyan, yalnızca açık onay kutusuyla kullanıcı kayıtlarını da silebilen sıfırlama akışı.

### Kapsam Dışı / Henüz Uygulanmayan Alanlar
- Gerçek zamanlı GPS / telematik cihaz entegrasyonu (harita konumları simülasyon koordinatlarıdır).
- Canlı n8n + Google Gemini uçtan uca üretim çağrısı (`GERÇEK ENTEGRASYON GEREKLİ` — `DOĞRULANMADI`).
- Kullanıcı kimlik doğrulaması (`AuthN`), rol tabanlı yetkilendirme (`RBAC`) ve çoklu kiracı (multi-tenant) izolasyonu (`UYGULANMADI`).
- API hız sınırlama (`express-rate-limit`) (`UYGULANMADI`).
- Otomatik frontend bileşen / Playwright E2E test paketi (`UYGULANMADI`).

---

## 3. Teknoloji Yığını ve Sürümleri

Aşağıdaki sürümler `node -v` ve `node_modules/*/package.json` üzerinden doğrudan okunarak doğrulanmıştır (Sürüm: V.1.0.3, Tarih: 2026-11-30):

| Katman | Teknoloji / Paket | Kurulu Sürüm | Not |
| :--- | :--- | :--- | :--- |
| Çalışma Zamanı | Node.js | `v26.13.0` | Windows üzerinde doğrulandı |
| Paket Yöneticisi | npm (`npm.cmd`) | `11.20.0` | PowerShell kısıtı nedeniyle `.cmd` |
| Versiyon Kontrol | Git | `2.56.0.windows.4` | Kurulu; `.git` henüz başlatılmadı |
| Frontend Kütüphane | React / React DOM | `18.3.1` | TypeScript `5.9.3` (strict), `React.lazy` + `Suspense` |
| Frontend Yönlendirme | Yerel History API (`src/lib/router.ts`) | Sıfır ek bağımlılık | 7 modül yolu + kontrollü 404 |
| Frontend Derleyici | Vite | `6.4.6` | `@vitejs/plugin-react ^4.3.4`, `manualChunks` |
| Stil Sistemi | Tailwind CSS (`@tailwindcss/vite`) | `4.3.5` | Koyu lacivert CSS tokenları (`@layer components`) |
| Veri Görselleştirme | Recharts | `2.15.4` | `charts-vendor` olarak ayrı yığında; npm 2.x bakım sonu uyarısı mevcut |
| Harita Motoru | Leaflet | `1.9.4` | `map-vendor` olarak yalnızca `/harita`’da yüklenir |
| İkon Seti | Lucide React | `0.487.0` | `icons-vendor` yığını |
| Popover Yedeği | `@oddbird/popover-polyfill` | `0.5.0` | Özellik algılamalı dinamik içe aktarım |
| Backend Çerçeve | Express.js | `4.22.3` | TypeScript `5.9.3` (strict) |
| Güvenlik Başlıkları | Helmet | `8.3.0` | CORS ile birlikte |
| Şema Doğrulama | Zod | `3.25.76` | Env, HTTP girdi ve n8n yanıt doğrulama |
| ORM & Veritabanı | Prisma / `@prisma/client` + SQLite | `6.19.3` | Geliştirme: `dev.db` / Test: izole `test.db` |
| TypeScript Çalıştırıcı | `tsx` | `4.23.15` | Geliştirme izleme ve seed çalıştırma |
| Test Çerçevesi | Vitest + Supertest | `3.2.7` / `^7.0.0` | 6 dosya, 38 test (`vitest.config.ts`) |
| Otomasyon | n8n Webhook + Google Gemini API | Workflow `v1.0.1` | Canlı bağlantı `GERÇEK ENTEGRASYON GEREKLİ` (`DOĞRULANMADI`) |

---

## 4. Klasör Mimarisi

```text
yolnexa/
├── KONTRAT.md                    # Tek kaynaklı teknik sözleşme (bu belge — V.1.0.3)
├── README.md                     # Kurulum ve kullanım kılavuzu
├── package.json                  # Kök monorepo betikleri (v1.0.3, concurrently)
├── .env.example                  # Ortam değişkeni şablonu
├── .gitignore                    # .env, node_modules, dist, *.db hariç
├── n8n/
│   ├── yolnexa-intelligence-workflow.json # 7 düğümlü içe aktarılabilir n8n iş akışı
│   └── WORKFLOW_SPEC.md          # Webhook ve Gemini sözleşmesi
├── metin/
│   ├── PROJE_VIZYONU.md
│   ├── SISTEM_MIMARISI.md
│   ├── VERITABANI.md
│   ├── OTOMASYON_AKISI.md
│   ├── SURUM_NOTLARI.txt         # V.1.0.1, V.1.0.2, V.1.0.3 kronolojik günlük
│   └── TEST_PLANI.md
├── backend/
│   ├── package.json              # v1.0.3
│   ├── tsconfig.json
│   ├── vitest.config.ts          # İzole test.db globalSetup + testEnv yapılandırması
│   ├── .env                      # Yerel geliştirme ortamı (gizli anahtar içermez)
│   ├── prisma/
│   │   ├── schema.prisma         # 7 normalleştirilmiş tablo (RG-RISK-1.1 alanları dahil)
│   │   ├── migrations/
│   │   │   ├── migration_lock.toml
│   │   │   ├── 20261130134721_init/migration.sql
│   │   │   └── 20261130143444_add_driver_break_tracking/migration.sql
│   │   ├── dev.db                # SQLite geliştirme veritabanı (testlerden izole)
│   │   └── seed.ts               # Demo veri yükleyici
│   └── src/
│       ├── index.ts              # HTTP sunucu başlatma ve güvenli kapatma
│       ├── app.ts                # Test edilebilir Express uygulama fabrikası
│       ├── config/env.ts         # Zod env doğrulama + test ortamı dev.db engeli (V.1.0.3)
│       ├── lib/{prisma.ts,errors.ts,validation.ts}
│       ├── services/{riskEngine.ts,n8nService.ts,alertService.ts,demoService.ts}
│       ├── routes/{health,dashboard,shipments,risk,recommendations,alerts,reports,demo}.routes.ts
│       └── __tests__/
│           ├── setup/{testDbConfig.ts,testEnv.ts,globalSetup.ts}
│           ├── riskEngine.test.ts
│           ├── testDbIsolation.test.ts
│           ├── alertService.test.ts
│           ├── n8nService.test.ts
│           ├── routes.extended.test.ts
│           └── api.integration.test.ts
└── frontend/
    ├── package.json              # v1.0.3
    ├── tsconfig.json
    ├── vite.config.ts            # /api proxy + manualChunks kod bölme
    ├── index.html                # lang="tr", V.1.0.3 başlığı, font yüklemeleri
    └── src/
        ├── main.tsx
        ├── App.tsx               # React.lazy, Suspense, History API yönlendirme ve 404
        ├── styles/index.css
        ├── types/index.ts
        ├── lib/{api.ts,formatters.ts,cities.ts,router.ts}
        ├── components/layout/{AppShell.tsx,Sidebar.tsx}
        ├── components/ui/{ModalDialog.tsx,ConfirmDialog.tsx,ToastProvider.tsx,RiskBadge.tsx,KpiCard.tsx,StateViews.tsx}
        └── features/
            ├── overview/OverviewPage.tsx
            ├── shipments/{ShipmentsPage.tsx,ShipmentFormModal.tsx,ShipmentDetailModal.tsx}
            ├── risk-analysis/RiskAnalysisPage.tsx
            ├── recommendations/RecommendationsPage.tsx
            ├── live-map/LiveMapPage.tsx
            ├── reports/ReportsPage.tsx
            └── alerts/AlertsPage.tsx
```

---

## 5. Frontend Mimarisi

- **Yapı:** Özellik tabanlı (vertical-slice) `src/features/<modül>` dizin yapısı + `src/components/ui` tasarım sistemi bileşenleri + `src/components/layout` uygulama kabuğu.
- **URL Tabanlı Yönlendirme (`src/lib/router.ts` & `src/App.tsx`):**
  - Harici paket eklenmeden yerel tarayıcı History API (`window.history.pushState` + `popstate` dinleyicisi) ile uygulanmıştır.
  - Doğrudan açılabilir ve sayfa yenilendiğinde (`F5`) korunan modül yolları:
    - `/` ve `/operasyon` → `Operasyon Merkezi` (`overview`)
    - `/sevkiyatlar` → `Sevkiyat Yönetimi` (`shipments`)
    - `/risk-analizi` → `Yapay Zekâ Risk Analizi` (`risk-analysis`)
    - `/ai-onerileri` → `Yapay Zekâ Operasyon Önerileri` (`recommendations`)
    - `/harita` → `Canlı Lojistik Haritası` (`live-map`)
    - `/raporlar` → `Analitik ve Raporlama` (`reports`)
    - `/uyarilar` → `Uyarı Merkezi` (`alerts`)
  - **Sidebar Senkronizasyonu:** Yan menü bağlantıları yerel `<a href={getPagePath(key)}>` öğeleridir; aktif sayfa her zaman tarayıcı URL’siyle eşzamanlı vurgulanır.
  - **Bilinmeyen URL / 404 Davranışı:** Tanımlı modüllerle eşleşmeyen herhangi bir yol (örn. `/bilinmeyen-sayfa`) açıldığında uygulama çökmez; `AppShell` içinde kontrollü Türkçe 404 ekranı (`Sayfa Bulunamadı` — `Bilinmeyen Sayfa Adresi: <yol>`) ve `/operasyon` sayfasına döndüren `Operasyon Merkezine Dön` düğmesi gösterilir.
- **Kod Bölme ve Üretim Performansı (`React.lazy` + `vite.config.ts`):**
  - Tüm 7 modül sayfası ve `ShipmentDetailModal` bileşeni `React.lazy()` ve `<Suspense fallback={<PageSkeleton cards={4} />}>` ile tembel yüklenir.
  - `vite.config.ts` içindeki `manualChunks` yapılandırması büyük üçüncü parti bağımlılıkları modül kullanımına göre ayrıştırır: `react-vendor` (`143.03 kB`), `icons-vendor` (`19.14 kB`), `map-vendor` (`149.66 kB` — yalnızca `/harita` açıldığında yüklenir), `charts-vendor` (`423.41 kB` — yalnızca grafik içeren sayfalarda yüklenir).
  - Giriş (entry) yığını `874.68 kB`’den **`27.93 kB`**’ye (`8.94 kB` gzip) düşürülmüş ve Vite’ın varsayılan `500 kB` eşiği değiştirilmeden `>500 kB` derleme uyarısı tamamen giderilmiştir.
- **API İstemcisi (`src/lib/api.ts`):** Tüm istekler göreceli `/api/*` yoluna gider (geliştirmede Vite proxy `http://localhost:3001`’e iletir). Hatalar `ApiError` ile normalize edilir.
- **5 Durumlu UX ve Erişilebilirlik:** `PageSkeleton`, `EmptyState`, `ErrorBanner`, bekleyen durum göstergeleri, native `<dialog>`, `@container (width < 760px)` duyarlı tablolar, `:user-invalid` etkileşim sonrası doğrulama ve `popover="manual"` sağ alt bildirim yığını tüm modüllerde korunmuştur.
- **Harita (`LiveMapPage.tsx`):** `leaflet` doğrudan `useRef` + `ResizeObserver` ile yönetilir; koyu harita katmanı API anahtarsız OpenStreetMap karoları üzerinde CSS filtresi kullanır.

---

## 6. Backend Mimarisi

- **Uygulama Fabrikası (`src/app.ts`) ve Giriş Noktası (`src/index.ts`):** `createApp()` Express örneğini oluşturur. `index.ts` portu dinler ve `SIGINT`/`SIGTERM` sinyallerinde `prisma.$disconnect()` ile güvenli kapanma uygular.
- **Ortam Doğrulaması ve Test Veritabanı Koruması (`src/config/env.ts` & `src/lib/prisma.ts`):**
  - `APP_VERSION = 'V.1.0.3'`, `RISK_LOW_MAX < RISK_MEDIUM_MAX` çapraz doğrulaması açılışta yapılır.
  - `NODE_ENV === 'test'` veya `VITEST === 'true'` çalışma zamanında `backend/.env` dosyasının `DATABASE_URL` değerini ezmesi engellenir ve `assertSafeDatabaseUrlForRuntime()` fonksiyonu `dev.db` yolunu teknik olarak reddeder.
- **Girdi Doğrulama (`src/lib/validation.ts`):** Sevkiyat, araç, sürücü, risk simülasyonu (`driverContinuousDrivingMin: 0–900` nullable dahil), risk yapılandırması, uyarı incelemesi ve öneri onay gövdeleri Zod ile doğrulanır.
- **Merkezi Hata Yönetimi (`src/lib/errors.ts`):** `AppError`, `ZodError`, Prisma `P2002` (`409`), `P2025` (`404`), `P2003` (`400`) ve beklenmeyen hatalar (`500`) tek tip güvenli JSON zarfına dönüştürülür; yığın izi veya ham SQL detayı istemciye sızdırılmaz.
- **Servis Katmanı:** `riskEngine.ts` (`RG-RISK-1.1`), `alertService.ts`, `n8nService.ts`, `demoService.ts`.

---

## 7. Veritabanı Şeması

Veritabanı: **SQLite** (Geliştirme: `backend/prisma/dev.db`; Test: izole `backend/prisma/test.db`), ORM: **Prisma `6.19.3`**.  
Migrasyon Geçmişi (`prisma migrate status` → `Database schema is up to date!`):
1. `20261130134721_init` — Başlangıç 7 tabloluk normalleştirilmiş şema
2. `20261130143444_add_driver_break_tracking` — `RG-RISK-1.1` sürücü sürüş ve zorunlu mola alanları (veri kayıpsız `ALTER TABLE` ve tablo aktarımı)

| Model | Anahtar ve Önemli Alanlar | İlişkiler ve Silme Politikası | İndeksler |
| :--- | :--- | :--- | :--- |
| `Vehicle` | `id` (cuid), `plateNumber` (unique), `model`, `vehicleType`, `capacityTons`, `condition`, `hasBreakdown`, `breakdownDetails`, `isSimulated` | `1:N` → `Shipment` | `hasBreakdown`, `isSimulated` |
| `Driver` | `id` (cuid), `employeeCode` (unique), `fullName`, `phone`, `licenseClass`, `experienceYears`, `currentContinuousDrivingMin` (`Int?`), `isSimulated` | `1:N` → `Shipment` | `isSimulated` |
| `Shipment` | `id` (cuid), `shipmentCode` (unique), `origin*`, `destination*`, `current*`, `plannedDeparture`, `plannedDelivery`, `estimatedArrival`, `remainingDistanceKm`, `averageSpeedKmh`, `trafficCondition`, `weatherCondition`, `historicalRouteDelayMin`, `driverContinuousDrivingMin` (`Int?`), `status`, `expectedDelayMinutes`, `riskScore`, `riskLevel`, `primaryDelayFactor`, `cargoDescription`, `customerName`, `notes`, `isSimulated`, `vehicleId`, `driverId` | `N:1` → `Vehicle`, `Driver`; `1:N` → `RiskAnalysis`, `OperationalAlert`, `AIRecommendation` | `status`, `riskLevel`, `plannedDelivery`, `isSimulated`, `vehicleId`, `driverId` |
| `RiskAnalysis` | `id`, `shipmentId`, `calculatedAt`, `remainingDistanceKm`, `averageSpeedKmh`, `effectiveSpeedKmh`, `trafficCondition`, `weatherCondition`, `vehicleHasBreakdown`, `historicalRouteDelayMin`, `driverContinuousDrivingMin` (`Int?`), `mandatoryBreakMinutes` (`Int`), `requiredBreakCount` (`Int`), `estimatedTravelMinutes`, `estimatedArrival`, `expectedDelayMinutes`, `riskScore`, `riskCategory`, `primaryDelayFactor`, `factorBreakdownJson`, `calculationMethod` (`"RG-RISK-1.1"`), `isSimulated` | `N:1` → `Shipment` (`Cascade`); `1:N` → `AIRecommendation` | `(shipmentId, calculatedAt)`, `riskCategory` |
| `OperationalAlert` | `id`, `shipmentId`, `alertType`, `severity`, `title`, `message`, `isReviewed`, `reviewedAt`, `reviewedBy`, `reviewNote`, `isSimulated`, `createdAt` | `N:1` → `Shipment` (`Cascade`) | `(shipmentId, alertType, isReviewed)`, `(isReviewed, createdAt)`, `severity` |
| `AIRecommendation` | `id`, `shipmentId`, `riskAnalysisId?`, `riskExplanation`, `recommendedAction`, `actionCategory`, `priority`, `requiresHumanApproval`, `approvalStatus`, `operatorNote`, `reviewedAt`, `source`, `modelName`, `workflowExecutionId`, `rawSummaryJson`, `isSimulated` | `N:1` → `Shipment` (`Cascade`), `RiskAnalysis` (`SetNull`) | `(shipmentId, createdAt)`, `approvalStatus`, `source` |
| `RiskConfig` | `id` (`"default"`), `lowRiskMax`, `mediumRiskMax`, `weightDelay`, `weightTraffic`, `weightWeather`, `weightBreakdown`, `weightHistorical`, `updatedAt` | Tekil yapılandırma tablosu | PK (`id`) |

---

## 8. API Endpointleri

Tüm uç noktalar JSON döndürür (CSV dışa aktarımı hariç) ve `/api` öneki altındadır:

| Metot | Yol | İşlev | Doğrulama / Not |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Sunucu kimlik ve sürüm özeti | `V.1.0.3` |
| `GET` | `/api/health` | SQLite (`SELECT 1`), n8n erişilebilirliği ve özet sayılar | Canlı & entegrasyon testi geçti |
| `GET` | `/api/dashboard/overview` | 5 KPI, grafik serileri, son uyarılar, AI önerileri, n8n durumu | Entegrasyon testi geçti |
| `GET` | `/api/shipments` | Sevkiyat listesi (`search`, `status`, `riskLevel`, `source`, `traffic`, `weather`) | Sayfalama henüz yok |
| `GET` | `/api/shipments/resources` | Tüm araç ve sürücü listesi | Form seçimleri için |
| `POST` | `/api/shipments/vehicles` | Yeni araç kaydı (`isSimulated: false`) | `createVehicleSchema` |
| `POST` | `/api/shipments/drivers` | Yeni sürücü kaydı (`isSimulated: false`, opsiyonel `currentContinuousDrivingMin`) | `createDriverSchema` |
| `GET` | `/api/shipments/:id` | Sevkiyat detayı + son analizler (`RG-RISK-1.1` mola dökümü dahil), uyarılar, öneriler | `404` test edildi |
| `POST` | `/api/shipments` | Yeni sevkiyat + otomatik `RG-RISK-1.1` analiz, mola kaydı ve uyarı senkronizasyonu | `createShipmentSchema` |
| `PUT` | `/api/shipments/:id` | Sevkiyat güncelleme + sürücü sürüş süresi eşitleme + yeniden risk analizi | `updateShipmentSchema` |
| `DELETE` | `/api/shipments/:id` | Sevkiyat ve ilişkili alt kayıtların silinmesi | Cascade silme, `404` test edildi |
| `POST` | `/api/shipments/:id/analyze` | Bağımsız deterministik `RG-RISK-1.1` risk analizi çalıştırma ve kaydetme | Gemini’den bağımsız |
| `POST` | `/api/shipments/:id/ai-analyze` | Deterministik analiz + canlı n8n/Gemini isteği | n8n yoksa `503` + `deterministicSaved: true` |
| `GET` | `/api/risk/config` | Aktif risk eşik ve ağırlıkları + feragat metni | `RiskConfig` test edildi |
| `PUT` | `/api/risk/config` | Parametre güncelleme + opsiyonel aktif sevkiyatları yeniden hesaplama | `400` sınır doğrulaması test edildi |
| `POST` | `/api/risk/config/reset` | Parametreleri varsayılanlara döndürme ve yeniden hesaplama | `0–29 / 30–59 / 60–100` |
| `POST` | `/api/risk/simulate` | Veritabanına yazmadan anlık `RG-RISK-1.1` simülasyonu (`driverContinuousDrivingMin` dahil) | `200` ve `400` test edildi |
| `GET` | `/api/risk/analyses` | Kayıtlı `RiskAnalysis` geçmişi (`riskCategory`, `limit <= 100`) | Kategori filtresi test edildi |
| `GET` | `/api/recommendations` | AI öneri listesi (`approvalStatus`, `priority`, `source`, `search`) | En fazla 100 kayıt |
| `PATCH` | `/api/recommendations/:id/status` | İnsan operatör onay/red/uygulama durumu ve not güncellemesi | `200`, `400`, `404` test edildi |
| `GET` | `/api/alerts` | Uyarı geçmişi ve özet sayaçları (`isReviewed`, `severity`, `alertType`, `search`) | En fazla 150 kayıt |
| `PATCH` | `/api/alerts/:id/review` | Tekil uyarıyı incelendi işaretleme veya tekrar açma | `200`, `400`, `404` test edildi |
| `PATCH` | `/api/alerts/review-all` | Tüm açık uyarıları toplu incelendi işaretleme | `updateMany` test edildi |
| `GET` | `/api/reports/summary` | Tarih, risk ve kaynak filtreli analitik özet ve trendler | Gerçek DB agregasyonu |
| `GET` | `/api/reports/export.csv` | Filtrelenmiş sevkiyatların UTF-8 BOM CSV çıktısı | RFC 4180 kaçışlı |
| `POST` | `/api/demo/reset` | Demo verilerini sıfırlar (`includeUserRecords` varsayılan `false`) | Kullanıcı kayıtlarını korur |

---

## 9. Risk Motoru `RG-RISK-1.1` (Önceki: `RG-RISK-1.0`)

V.1.0.3 itibarıyla `backend/src/services/riskEngine.ts` içinde çalışan deterministik motor **`RG-RISK-1.1`** sürümüne yükseltilmiştir.

### Hesaplama Adımları
1. **Etkin Hız Hesabı:**
   - Trafik çarpanları: `LOW=1.00`, `MODERATE=0.88`, `HEAVY=0.72`, `SEVERE=0.55`
   - Hava çarpanları: `CLEAR=1.00`, `RAIN=0.90`, `FOG=0.82`, `STORM=0.74`, `SNOW=0.65`
   - Araç çarpanları ve teknik tampon: `NORMAL` (`1.00`, `+0 dk`), `WARNING` (`0.90`, `+25 dk`), `BREAKDOWN` (`0.60`, `+150 dk`)
   - `effectiveSpeedKmh = max(12, round1(averageSpeedKmh * trafficFactor * weatherFactor * vehicleFactor))`
2. **Sürücü 4,5 Saat Kesintisiz Sürüş ve 45 Dakika Zorunlu Mola Hesabı (`calculateDriverBreakSchedule`):**
   - Sabitler: `DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN = 270` (4,5 saat), `DRIVER_MANDATORY_BREAK_MIN = 45` (45 dakika).
   - **Eksik Veri Davranışı:** Eksik/belirsiz sürüş süresi sessizce `0` kabul edilmez; veri kaynağı açıkça `EXPLICIT`, `ESTIMATED_FROM_DEPARTURE` (aktif sevkiyatın `plannedDeparture` zamanından `315 dk` döngü modülüyle tahmin), `NOT_STARTED` (`PLANNED`/`DELIVERED`/`CANCELLED`) veya `MISSING_UNREPORTED` olarak raporlanır.
   - **Anlık Eşik Kontrolü:** Mevcut kesintisiz sürüş `>= 270 dk` ise derhal `1` zorunlu mola (`45 dk`) eklenir, eşik aşımı `overtimeMinutes = current - 270` hesaplanır ve mola sonrası sürüş sayacı `0`’a sıfırlanır (çift sayım engellenir).
   - **Tekrar Eden Mola Blokları:** Kalan sürüş süresinde `activeCycleDriving + remainingDrivingMinutes >= 270` ise `Math.floor((activeCycleDriving + remainingDrivingMinutes) / 270)` adet ek `45 dk` mola eklenir.
   - **Uyum Risk Puanı:** `overtimeMinutes > 0` için `min(12, 6 + ceil(overtimeMinutes / 15) * 2)`, tam `270 dk` sınırında acil mola gereksinimi için `+4` puan eklenir; skor her zaman `0–100` aralığında sınırlanır.
3. **Seyahat Süresi, ETA ve Beklenen Gecikme:**
   - `drivingMinutes = round((remainingDistanceKm / effectiveSpeedKmh) * 60)`
   - `historicalBufferMinutes = round(historicalRouteDelayMin * 0.65)`
   - `estimatedTravelMinutes = drivingMinutes + mandatoryBreakMinutes + repairBufferMinutes + historicalBufferMinutes` (mola süresi tam olarak 1 kez eklenir)
   - `estimatedArrival = referenceTime + estimatedTravelMinutes`
   - `expectedDelayMinutes = max(0, round((estimatedArrival - plannedDelivery) / 60000))`
4. **Dört Kavramın Net Ayrımı (V.1.0.3 — `LOW`/`AT_RISK` Tutarlılığı):**
   - **Risk Puanı (`riskScore`):** `0–100` aralığında tek deterministik sayısal skor.
   - **Risk Seviyesi (`riskCategory` / `riskLevel`):** Yalnızca `riskScore` ve `RiskConfig` eşiklerinden türetilir (`LOW` / `MEDIUM` / `HIGH`).
   - **Teslimat Gecikme Durumu (`deliveryDelayStatus`):**
     - `ON_TIME`: `expectedDelayMinutes === 0` ve planlanan teslimat saati geçilmemiş.
     - `MINOR_DELAY`: `1–44 dk` arası beklenen sapma ve teslimat saati henüz geçilmemiş.
     - `DELAYED`: Planlanan teslimat saati aşılmış veya `expectedDelayMinutes >= 45 dk`.
   - **Sevkiyat Operasyonel Durumu (`status` / `suggestedStatus`):**
     - `DELIVERED` / `CANCELLED`: Terminal durumlar korunur.
     - `DELAYED`: `deliveryDelayStatus === 'DELAYED'` ise.
     - `AT_RISK`: **Yalnızca** `DELAYED` değilken `riskCategory === 'HIGH'` veya `(riskCategory === 'MEDIUM' && (expectedDelayMinutes >= 15 || immediateBreakRequired))` koşulu sağlandığında atanır. **`LOW` riskli bir sevkiyat asla `AT_RISK` olmaz** (`IN_TRANSIT` / `PLANNED` kalır; küçük sapma `deliveryDelayStatus: 'MINOR_DELAY'` ile görünür).

### Kural Bazlı Doğrulama Matrisi (10/10 Uygulandı)

| Denetim Kuralı | Kodda Durum | Kanıt / Doğrulama |
| :--- | :--- | :--- |
| Risk puanı 0–100 arasında | **UYGULANDI** | `riskEngine.ts` `Math.max(0, Math.min(100, Math.round(rawScore)))` |
| Hesaplama deterministik | **UYGULANDI** | Saf fonksiyon; determinizm birim testi geçti |
| Trafik etkisi mevcut | **UYGULANDI** | Hız çarpanı + ağırlıklı alt puan |
| Hava durumu etkisi mevcut | **UYGULANDI** | 5 hava durumu için hız çarpanı + alt puan |
| Araç arızası dikkate alınır | **UYGULANDI** | `BREAKDOWN`: `%40` hız düşüşü, `150 dk` tampon, `100` alt puan |
| Rota geçmişi gecikmesi dikkate alınır | **UYGULANDI** | `%65` ETA tamponu + `0–100` normalize alt puan |
| **Sürücü 4,5 saat sürüş / 45 dk mola kuralı** | **UYGULANDI** | `calculateDriverBreakSchedule` + 6 senaryo ve 269/270 sınır testi geçti |
| Risk eşikleri yapılandırılabilir | **UYGULANDI** | SQLite `RiskConfig` + `PUT /api/risk/config` + arayüz formu |
| Eşikler `0–29`, `30–59`, `60–100` | **UYGULANDI** | `DEFAULT_RISK_CONFIG`: `lowRiskMax=29`, `mediumRiskMax=59` |
| Gemini sayısal skoru değiştiremez | **UYGULANDI** | Skor önce kaydedilir; `n8nService` Zod şeması sayısal skor alanı kabul etmez |

---

## 10. Risk Parametreleri ve Eşikleri

> **Metodoloji Şeffaflık Beyanı:** Varsayılan eşikler ve faktör ağırlıkları bilimsel olarak doğrulanmış sabitler değildir; operasyonel prototip ve kurumsal kalibrasyon için yapılandırılabilir başlangıç proje parametreleridir.

| Parametre | Varsayılan Değer | Açıklama |
| :--- | :--- | :--- |
| `lowRiskMax` | `29` | `0–29`: Düşük Risk (`LOW`) |
| `mediumRiskMax` | `59` | `30–59`: Orta Risk (`MEDIUM`); `60–100`: Yüksek Risk (`HIGH`) |
| `weightDelay` | `0.35` | Beklenen gecikme ağırlığı |
| `weightTraffic` | `0.20` | Trafik koşulu ağırlığı |
| `weightWeather` | `0.18` | Hava koşulu ağırlığı |
| `weightBreakdown` | `0.17` | Araç arızası ağırlığı |
| `weightHistorical` | `0.10` | Tarihsel rota gecikmesi ağırlığı |
| `DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN` | `270` | 4,5 saat kesintisiz sürüş eşiği (kod sabiti) |
| `DRIVER_MANDATORY_BREAK_MIN` | `45` | Zorunlu mola süresi (kod sabiti) |

Ağırlıkların toplamı `1.00`’den farklı girilirse motor çalışma anında otomatik normalizasyon uygular.

---

## 11. n8n Mimarisi

- **İş Akışı Dosyası:** `n8n/yolnexa-intelligence-workflow.json` (`active: false`, 7 düğüm, 5 bağlantı).
- **Düğüm Akışı:** `YOLNEXA Intelligence Webhook (POST /webhook/yolnexa-analyze)` → `Girdi Doğrulama ve Prompt Hazırlama (Code)` → `Girdi Geçerli mi? (IF)` → [Geçerliyse] `Google Gemini API Analizi (HTTP Request)` → `Gemini Yanıtını Doğrula (Code)` → `Başarılı Yanıt Döndür (200)` / [Geçersizse] `Hatalı Girdi Yanıtı (400)`.
- **Backend İstemcisi (`backend/src/services/n8nService.ts`):**
  - `checkN8nHealth()` ve `requestGeminiAnalysisViaN8n()` V.1.0.3’te `driverContinuousDrivingMin`, `mandatoryBreakMinutes`, `requiredBreakCount`, `deliveryDelayStatus` ve `calculationMethod: 'RG-RISK-1.1'` alanlarını payload’a dahil eder.
  - Bağlantı hatası, zaman aşımı, HTTP 5xx, geçersiz JSON ve şema uyuşmazlığı durumları `n8nService.test.ts` içindeki **8 mock birim testi** ile doğrulanmıştır.
- **Canlı Entegrasyon Durumu:** **`GERÇEK ENTEGRASYON GEREKLİ` / `DOĞRULANMADI`** — `backend/.env` içinde `N8N_WEBHOOK_URL` boştur; gerçek bir n8n sunucusu üzerinde iş akışı henüz çalıştırılmamıştır.

---

## 12. Gemini Entegrasyonu

- **Model (Workflow JSON):** `gemini-2.0-flash` (`temperature: 0.2`, `responseMimeType: "application/json"`).
- **Rol Sınırı:** Prompt, deterministik `RG-RISK-1.1` çıktılarının (`riskScore`, `expectedDelayMinutes`, `mandatoryBreakMinutes`, `estimatedArrival`, `riskCategory`) değiştirilmemesini şart koşar. Backend `n8nResponseSchema` (Zod) sayısal tahmin alanlarını dışlar ve Gemini yanıtından `Shipment`/`RiskAnalysis` güncellemesi yapmaz.
- **Kimlik Bilgisi:** `GEMINI_API_KEY` yalnızca n8n **Credentials (`googlePalmApi`)** kasasında tutulur.
- **İnsan Denetimi:** Üretilen her öneri `requiresHumanApproval: true`, `approvalStatus: "PENDING"` olarak kaydedilir.
- **Doğrulama Durumu:** **`GERÇEK ENTEGRASYON GEREKLİ` (`DOĞRULANMADI`)** — Mock birim testleri gerçek Gemini yanıtı yerine geçmez; canlı API anahtarıyla uçtan uca test henüz yapılmamıştır.

---

## 13. Güvenlik Kuralları

### Mevcut Uygulanan Kontroller
- Frontend kaynak kodunda ve derlemesinde API anahtarı veya gizli bilgi yoktur (`VITE_*` gizli değişkeni kullanılmaz).
- `.gitignore` dosyası `.env`, `backend/.env`, `frontend/.env` ve `*.db` (`dev.db` ve `test.db` dahil) dosyalarını dışlar.
- `helmet` güvenlik başlıkları ve `express.json({ limit: '1mb' })` etkindir.
- Tüm HTTP girişleri ve n8n çıkışları Zod ile doğrulanır; `env.ts` açılışta `RISK_LOW_MAX < RISK_MEDIUM_MAX` doğrulaması ve test ortamında `dev.db` koruma engeli uygular.
- Merkezi `errorHandler`, Prisma ve çalışma zamanı hatalarında yığın izini veya ham SQL ayrıntılarını istemciye sızdırmaz (birim testiyle doğrulandı).

### Mevcut Güvenlik Eksiklikleri (Henüz Uygulanmadı)
- Kullanıcı kimlik doğrulaması (`AuthN`) ve rol tabanlı yetkilendirme (`RBAC`) henüz yoktur (`UYGULANMADI`).
- API hız sınırlama (`express-rate-limit`) henüz uygulanmamıştır (`UYGULANMADI`).
- `n8n/yolnexa-intelligence-workflow.json` içindeki Webhook düğümünde `X-Yolnexa-Api-Key` (veya geriye uyumlu `X-Rotaguard-Api-Key`) başlık doğrulaması canlı kurulumda n8n arayüzünden Header Auth olarak etkinleştirilmelidir.

---

## 14. Test Kapsamı ve Test Veritabanı İzolasyonu

### Test Veritabanı İzolasyonu (V.1.0.3)
- **Geliştirme Veritabanı:** `backend/prisma/dev.db` (testler tarafından asla açılmaz veya değiştirilmez).
- **Test Veritabanı:** `backend/prisma/test.db` (`backend/vitest.config.ts` → `globalSetup.ts` + `testEnv.ts`).
- **Yaşam Döngüsü:** Test başlangıcında varsa eski `test.db` temizlenir → `prisma migrate deploy` ile tüm migrasyonlar `test.db`’ye uygulanır → testler tek yazarlı (`fileParallelism: false`) izole ortamda çalışır → bitişte `prisma.$disconnect()` sonrası `test.db` temizlenir.
- **Teknik Engel:** `assertSafeDatabaseUrlForRuntime()` test sürecinde `dev.db` yolunu kesin hata ile reddeder; `testDbIsolation.test.ts` SQLite `PRAGMA database_list` üzerinden aktif bağlantının gerçekten `test.db` olduğunu doğrular.

### Otomatik Test Dosyaları (`backend/src/__tests__/`, Toplam 6 Dosya — 38 Test)
1. `riskEngine.test.ts` (**13 test**): Normal/arıza/çoklu risk, yapılandırılabilir eşikler, determinizm, `LOW`/`AT_RISK` tutarlılığı (`RG-2026-1010`), 6 zorunlu sürücü mola senaryosu, `269/270 dk` sınır değerleri, eksik sürüş süresi davranışı.
2. `n8nService.test.ts` (**8 mock birim testi**): Yapılandırılmamış (`503`), geçersiz URL, `200` sağlık, geçerli JSON + `X-Yolnexa-Api-Key` / `X-Rotaguard-Api-Key` + `riskScore` sızmama, HTTP `500` (`502`), geçersiz JSON (`502`), şema hatası (`502`), erişilememe/zaman aşımı (`503`). *(Mock testlerdir; canlı Gemini yerine geçmez.)*
3. `routes.extended.test.ts` (**7 test**): `risk.routes.ts`, `alerts.routes.ts`, `recommendations.routes.ts`, `shipments.routes.ts` 400/404 hata senaryoları ve `errorHandler` Prisma hata eşleme.
4. `api.integration.test.ts` (**5 test**): `V.1.0.3` `/api/health`, `/api/dashboard/overview`, `LOW`/`AT_RISK` çakışma sıfır kontrolü, tam CRUD + `RG-RISK-1.1` mola kalıcılığı + n8n `503` dayanıklılığı + izole `test.db` üzerinde `/api/demo/reset` kullanıcı kaydı koruması, UTF-8 BOM CSV dışa aktarım.
5. `testDbIsolation.test.ts` (**3 test**): `PRAGMA database_list` doğrulaması, `dev.db` güvenlik engeli, `dev.db` dosya zaman damgası değişmezliği.
6. `alertService.test.ts` (**2 test**): 4 alarm tipi üretimi + tekrar engelleme, `DELIVERED`/`CANCELLED` atlama.

### Test Kapsamı Eksiklikleri
- Otomatik frontend bileşen testleri (Vitest + Testing Library) ve Playwright E2E test paketi henüz kurulmamıştır (`UYGULANMADI`).

---

## 15. Doğrulanmış Test Sonuçları (V.1.0.3 Koşusu — 2026-11-30)

| Kontrol Alanı | Yöntem / Komut | Sınıflandırma | Doğrulanan Sonuç |
| :--- | :--- | :--- | :--- |
| Backend TypeScript kontrolü | `npm.cmd run typecheck --prefix backend` (`tsc --noEmit`) | **BAŞARILI** | 0 hata |
| Frontend TypeScript kontrolü | `npm.cmd run typecheck --prefix frontend` (`tsc --noEmit`) | **BAŞARILI** | 0 hata |
| Backend üretim derlemesi | `npm.cmd run build --prefix backend` (`tsc`) | **BAŞARILI** | 0 hata (`backend/dist`) |
| Frontend production build | `npm.cmd run build --prefix frontend` (`tsc && vite build`) | **BAŞARILI** | `4.83 sn`, **0 chunk uyarısı**; `index.js`: `27.93 kB` (gzip `8.94 kB`), `react-vendor`: `143.03 kB`, `map-vendor`: `149.66 kB`, `charts-vendor`: `423.41 kB`, 7 tembel sayfa: `7.50–28.65 kB` |
| Backend birim & entegrasyon testleri | `npm.cmd run test --prefix backend` (`vitest run`, izole `test.db`) | **BAŞARILI** | **6/6 dosya, 38/38 test geçti** (`4.17 sn`, sıfır uyarı) |
| Risk motoru & sürücü mola testleri | `riskEngine.test.ts` | **BAŞARILI** | **13/13 test geçti** (6 mola senaryosu + 269/270 sınır + `LOW`/`AT_RISK`) |
| Test veritabanı izolasyonu testi | `testDbIsolation.test.ts` (`PRAGMA database_list`) | **BAŞARILI** | **3/3 test geçti**; `dev.db` dokunulmadı, `test.db` temizlendi |
| Prisma migration kontrolü | `npx.cmd prisma migrate status` | **BAŞARILI** | 2 migrasyon (`init` + `add_driver_break_tracking`), şema güncel |
| SQLite veri kalıcılığı ve tutarlılık | Canlı `/api/shipments` ve `dev.db` kontrolü | **BAŞARILI** | 16 sevkiyat korundu, `LOW_AT_RISK_CONFLICTS=0` |
| Canlı tarayıcı doğrulaması (Windows) | `http://localhost:5173` (`/risk-analizi`, `/sevkiyatlar`, `/bilinmeyen-sayfa`, `/operasyon`) | **BAŞARILI** | URL yenileme, 260→270 dk mola simülatörü, detay dökümü, 404 ekranı, 0 konsol/5xx hatası |
| Otomatik frontend bileşen / E2E test paketi | Paket/betik kontrolü | **TEST EDİLEMEDİ** | Otomatik frontend/Playwright test paketi henüz kurulmadı |
| Gerçek n8n Webhook + Google Gemini analizi | `N8N_WEBHOOK_URL` ve canlı n8n kontrolü | **GERÇEK ENTEGRASYON GEREKLİ** | `N8N_WEBHOOK_URL=""`, canlı n8n ve `GEMINI_API_KEY` bağlı değil (`DOĞRULANMADI`) |

---

## 16. Demo Veri Yapısı

`backend/prisma/dev.db` içinde **16 adet simülasyon sevkiyatı** (`isSimulated = true`, `RG-2026-1001` – `RG-2026-1016`), 16 araç, 16 sürücü, operasyonel uyarılar ve 4 simülasyon AI önerisi (`source = "SIMULATED_DEMO"`) korunmaktadır.

- **6 Zorunlu Senaryo:** Normal teslimat (`6`), trafik kaynaklı gecikme (`2`), hava durumu kaynaklı gecikme (`2`), araç arızası (`2`), birden fazla risk faktörü (`3`), zaten gecikmiş teslimat (`1` — `RG-2026-1009`).
- **V.1.0.3 Tutarlılık Doğrulaması:** `RG-2026-1010` dahil tüm kayıtlar `RG-RISK-1.1` kurallarıyla uyumludur; `dev.db` içinde `LOW` + `AT_RISK` çakışması sayısı **`0`**’dır. Yeni oluşturulan veya sıfırlanan demo verilerinde `demoService.ts` gerçekçi `driverContinuousDrivingMin` değerleri atar.
- **Zaman Kayması Notu:** Demo tarihleri yüklenme anına göre göreli olduğundan uzun süre sonra aktif demo sevkiyatlar teslimat saatini geçebilir; arayüzdeki *Demo Verilerini Sıfırla* (varsayılan olarak kullanıcı kayıtlarını korur) ile güncel zaman damgalarıyla yenilenebilir.

---

## 17. Kurulum ve Çalıştırma

Windows PowerShell üzerinde doğrulanmış kurulum ve test sırası:

```powershell
cd <PROJECT_ROOT>

# Bağımlılık kurulumu
npm.cmd install
npm.cmd install --prefix backend
npm.cmd install --prefix frontend

# Ortam dosyası (ilk kurulumda)
Copy-Item .env.example backend\.env

# Veritabanı migrasyonları ve başlangıç demo verileri
cd backend
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run db:seed
cd ..

# Geliştirme sunucularını başlat (Backend 3001 + Frontend 5173)
npm.cmd run dev

# Tip kontrolü, izole test.db testleri ve üretim derlemesi
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
```

---

## 18. Ortam Değişkenleri

Referans şablon: `.env.example` | Aktif yerel dosya: `backend/.env` (V.1.0.3 fazında değiştirilmeden korundu; hiçbir gerçek gizli anahtar içermez).

| Değişken | Konum | Varsayılan / Durum | Açıklama |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `backend/.env` | `development` | `development \| test \| production` |
| `PORT` | `backend/.env` | `3001` | Express dinleme portu |
| `FRONTEND_ORIGIN` | `backend/.env` | `http://localhost:5173` | Üretim ortamı CORS izni |
| `DATABASE_URL` | `backend/.env` | `file:./dev.db` | Geliştirme SQLite yolu (testlerde `test.db` zorunludur) |
| `N8N_WEBHOOK_URL` | `backend/.env` | Boş (`""`) | Canlı n8n Webhook URL’si |
| `N8N_API_KEY` | `backend/.env` | Boş (`""`) | Opsiyonel `X-Yolnexa-Api-Key` (geriye uyumlu `X-Rotaguard-Api-Key`) başlığı |
| `N8N_HEALTH_URL` | `backend/.env` | Boş (`""`) | Opsiyonel özel n8n sağlık uç noktası |
| `N8N_TIMEOUT_MS` | `backend/.env` | `25000` | n8n HTTP zaman aşımı (ms) |
| `RISK_LOW_MAX` | `backend/.env` | `29` | Başlangıç düşük risk üst sınırı |
| `RISK_MEDIUM_MAX` | `backend/.env` | `59` | Başlangıç orta risk üst sınırı |
| `GEMINI_API_KEY` | **Yalnızca n8n Credentials** | Uygulamada yok | Asla frontend veya kaynak koda yazılmaz |

---

## 19. Geliştirme Standartları

1. **Tek Kaynak Sözleşmesi:** Mimari, şema, API veya risk formülü değişiklikleri kullanıcı onayıyla `KONTRAT.md` ve `metin/SURUM_NOTLARI.txt` ile senkronize edilir.
2. **Sürümleme Politikası:** Her yeni fazda semantik sürüm artırılır; `metin/SURUM_NOTLARI.txt` içindeki geçmiş kayıtlar asla silinmez veya değiştirilmez.
3. **Sıkı Tip ve Sınır Güvenliği:** Backend ve Frontend `strict: true` TypeScript ile `tsc --noEmit` 0 hata şartıyla teslim edilir; dış girdiler Zod ile doğrulanır.
4. **Dürüstlük ve Şeffaflık:** Simülasyon verisi, simüle harita konumu, mock birim testi ve canlı AI çıktısı her zaman ayırt edilebilir etiketlenir; n8n/Gemini erişilemezse sahte AI yanıtı üretilmez.
5. **Veri ve Test İzolasyonu:** Tüm otomatik testler izole `test.db` üzerinde çalışır; `dev.db` ve kullanıcı kayıtları açık onay olmadan değiştirilmez/silinmez.

---

## 20. Bilinen Eksiklikler (V.1.0.3 Sonrası Açık Maddeler)

1. **[Yüksek Öncelik — Gerçek Otomasyon Entegrasyonu]:** Canlı n8n Webhook ve Google Gemini API entegrasyonu gerçek kimlik bilgileriyle henüz çalıştırılıp doğrulanmamıştır (`GERÇEK ENTEGRASYON GEREKLİ` — `DOĞRULANMADI`). `n8nService.test.ts` yalnızca mock birim testleridir.
2. **[Orta Öncelik — Güvenlik]:** Kullanıcı kimlik doğrulaması (`AuthN`), rol tabanlı yetkilendirme (`RBAC`) ve API hız sınırlaması (`express-rate-limit`) henüz uygulanmamıştır (`UYGULANMADI`).
3. **[Orta Öncelik — Frontend Otomatik Testleri]:** Otomatik frontend bileşen testleri (Vitest + Testing Library) ve Playwright E2E test paketi henüz kurulmamıştır (`UYGULANMADI`).
4. **[Orta Öncelik — Ölçek ve Filo Yönetimi]:** `GET /api/shipments` için sunucu taraflı sayfalama (`limit`/`cursor`), bağımsız Araç/Sürücü düzenleme/silme ekranı ve aynı aktif aracın eşzamanlı iki aktif sevkiyata atanmasını engelleyen kural henüz eklenmemiştir.
5. **[Düşük Öncelik — Bağımlılık Bakımı]:** Backend `npm audit` geçişli bağımlılık uyarılarının gözden geçirilmesi ve `recharts@2.15.4` → Recharts v3 yükseltme değerlendirmesi henüz yapılmamıştır.

---

## 21. Gelecek Geliştirme Aşamaları

### Faz V.1.0.4 — GitHub Open Source Integration & YOLNEXA Intelligence Marka Yenilemesi
- **Repository Adı:** `denizkok/yolnexa` *(eski ad: `denizkok/rotaguard-ai`)*
- **Görünürlük:** `Public`
- **Lisans:** `MIT` ([`LICENSE`](./LICENSE))
- **Kapsam:** `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, `.github/workflows/ci.yml` (`typecheck` + izole `test.db` 38 test + `build`), `.gitignore` ve gizli veri taraması, **YOLNEXA Intelligence** (*Predict. Prevent. Perform.*) marka/logo/favicon yenilemesi ve mevcut Git geçmişi korunarak GitHub (`denizkok/yolnexa`) üzerinde yayımlama.

### Sonraki İsteğe Bağlı Sürümler (V.1.1.0+)
- Gerçek n8n + Google Gemini canlı uçtan uca doğrulaması (kullanıcının kendi `GEMINI_API_KEY` ve n8n kurulumuyla).
- Kullanıcı kimlik doğrulaması (`AuthN`/`RBAC`), API rate-limiting ve sunucu taraflı sayfalama.
- Otomatik frontend bileşen ve Playwright E2E test paketi.
