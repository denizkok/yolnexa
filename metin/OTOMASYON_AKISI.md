# YOLNEXA Intelligence — n8n ve Gemini Otomasyon Akışı (V.1.0.3)

## 1. Uçtan Uca Otomasyon Adımları
1. Operatör arayüzden bir sevkiyat için **n8n + Gemini AI Analizi Başlat** düğmesine tıklar.
2. Frontend, `POST /api/shipments/:id/ai-analyze` isteğini backend’e gönderir.
3. Backend önce deterministik risk motorunu (`riskEngine.ts`) çalıştırır, güncel risk skorunu ve tahmini varışı SQLite veritabanına (`Shipment` + `RiskAnalysis`) kaydeder ve operasyonel uyarıları (`OperationalAlert`) senkronize eder.
4. Backend, sevkiyat bilgilerini ve hesaplanmış deterministik çıktıları `N8N_WEBHOOK_URL` adresine HTTP POST ile gönderir (yapılandırıldıysa `X-Yolnexa-Api-Key` ve geriye uyumlu `X-Rotaguard-Api-Key` başlıklarıyla).
5. n8n (`n8n/yolnexa-intelligence-workflow.json`) gelen JSON gövdesini doğrular ve Gemini’ye kesin kısıt içeren Türkçe bir sistem/kullanıcı istemi hazırlar.
6. Google Gemini (`gemini-2.0-flash`), deterministik sayıları değiştirmeden gecikme nedenlerini yorumlar ve yapılandırılmış Türkçe aksiyon önerisi üretir.
7. n8n dönen JSON şemasını doğrular ve backend’e HTTP 200 yanıtı verir.
8. Backend, öneriyi `AIRecommendation` tablosuna `source = "N8N_GEMINI"`, `requiresHumanApproval = true`, `approvalStatus = "PENDING"` olarak kaydeder.
9. Dashboard ve AI Öneri Merkezi yeni öneriyi operatör onayına sunar.

## 2. n8n Erişilemez Olduğunda Davranış
- Uygulama hiçbir koşulda çökmez.
- Backend HTTP `503` / `502` ile açık bir Türkçe bağlantı uyarısı döndürür.
- Deterministik risk hesaplaması ve veritabanı kaydı **tamamlanmış ve korunmuş** olur.
- Sistem asla sahte bir metin üretip bunu canlı Gemini yanıtı gibi göstermez.
- Yan menüde ve ilgili sayfalarda n8n bağlantı durumu anlık olarak (`Bağlı` / `Yapılandırılmadı`) gösterilir.

## 3. Güvenli Anahtar Yönetimi
- `N8N_WEBHOOK_URL`: `backend/.env` içinde tanımlanır.
- `N8N_API_KEY`: Yalnızca n8n Webhook Header Auth kullanılıyorsa `backend/.env` içinde tanımlanır.
- `GEMINI_API_KEY`: Doğrudan n8n arayüzündeki **Credentials → Google Gemini (PaLM) API** bölümünde şifreli olarak saklanır; frontend kodunda asla yer almaz.
