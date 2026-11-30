# YOLNEXA Intelligence — Sistem Mimarisi (V.1.0.3)

## 1. Katmanlı Mimari Özeti

```text
+-------------------------------------------------------------------+
| FRONTEND (React + TypeScript + Vite + Tailwind CSS + Leaflet)     |
| - Operasyon Merkezi, Sevkiyat Yönetimi, Risk Analizi,             |
|   AI Önerileri, Canlı Harita, Analitik/Raporlar, Uyarı Merkezi    |
+---------------------------------+---------------------------------+
                                  | REST API (JSON / CSV, Vite Proxy /api)
                                  v
+-------------------------------------------------------------------+
| BACKEND (Node.js + Express.js + TypeScript + Zod)                 |
| - REST Rotaları (/api/health, /dashboard, /shipments, /risk,      |
|   /recommendations, /alerts, /reports, /demo)                     |
| - Deterministik Risk Hesaplama Motoru (riskEngine.ts)             |
| - Operasyonel Uyarı Üreticisi (alertService.ts)                   |
| - n8n Webhook İstemcisi ve Sağlık Kontrolü (n8nService.ts)        |
+------------------+-----------------------------------+------------+
                   | Prisma ORM                        | HTTPS/HTTP Webhook POST
                   v                                   v
+----------------------------------+  +-----------------------------+
| SQLite Veritabanı (dev.db)       |  | n8n Otomasyon Sunucusu      |
| - Shipment, Vehicle, Driver      |  | - Girdi Doğrulama           |
| - RiskAnalysis, RiskConfig       |  | - Google Gemini API         |
| - OperationalAlert               |  | - Yapılandırılmış JSON      |
| - AIRecommendation               |  |   Yanıt Doğrulama           |
+----------------------------------+  +-----------------------------+
```

## 2. Temel Mimari Kurallar
1. **İstemci–Sunucu Ayrımı:** Frontend yalnızca Backend REST API uç noktalarıyla haberleşir; doğrudan veritabanına, n8n’e veya Gemini’ye bağlanmaz.
2. **Kimlik Güvenliği:** Hiçbir API anahtarı veya gizli bilgi frontend koduna gömülmez. `N8N_WEBHOOK_URL` ve opsiyonel `N8N_API_KEY` yalnızca backend `.env` dosyasında; `GEMINI_API_KEY` yalnızca n8n Credentials kasasında saklanır.
3. **Bağımsız Deterministik Motor:** `backend/src/services/riskEngine.ts`, harici herhangi bir servise bağımlı olmadan etkin hız, tahmini seyahat süresi, tahmini varış zamanı (ETA), beklenen gecikme, 0–100 risk skoru ve birincil gecikme faktörünü hesaplar.
4. **Hata Dayanıklılığı:** n8n erişilemezse veya yapılandırılmamışsa backend HTTP `503` (veya `502`) ile birlikte `{ n8nConnected: false, deterministicSaved: true }` zarfı döndürür; uygulama çökmez ve sahte AI verisi üretmez.

## 3. REST API Uç Noktaları
- `GET /api/health` — SQLite bağlantısı, n8n erişilebilirliği ve özet kayıt sayıları
- `GET /api/dashboard/overview` — KPI’lar, performans/risk/gecikme nedeni grafikleri, son uyarılar ve öneriler
- `GET/POST /api/shipments`, `GET/PUT/DELETE /api/shipments/:id` — Sevkiyat CRUD + otomatik risk hesaplama ve uyarı senkronizasyonu
- `GET /api/shipments/resources`, `POST /api/shipments/vehicles`, `POST /api/shipments/drivers` — Filo kaynak yönetimi
- `POST /api/shipments/:id/analyze` — Deterministik risk analizini yeniden çalıştır ve kaydet
- `POST /api/shipments/:id/ai-analyze` — Deterministik analiz + canlı n8n Webhook / Gemini yorumu
- `GET/PUT /api/risk/config`, `POST /api/risk/config/reset`, `POST /api/risk/simulate`, `GET /api/risk/analyses` — Eşik/ağırlık kalibrasyonu, simülatör ve analiz geçmişi
- `GET /api/recommendations`, `PATCH /api/recommendations/:id/status` — AI öneri listesi ve insan onay akışı
- `GET /api/alerts`, `PATCH /api/alerts/:id/review`, `PATCH /api/alerts/review-all` — Uyarı geçmişi ve inceleme kaydı
- `GET /api/reports/summary`, `GET /api/reports/export.csv` — Filtreli analitik rapor ve UTF-8 BOM CSV dışa aktarım
- `POST /api/demo/reset` — Kullanıcı kayıtlarını koruyan güvenli demo sıfırlama
