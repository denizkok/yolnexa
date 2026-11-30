# YOLNEXA Intelligence — Güvenlik Politikası (`SECURITY.md`)

Bu belge, **YOLNEXA Intelligence** (`denizkok/yolnexa` — *Predict. Prevent. Perform.*) deposu için güvenlik açığı bildirim sürecini, mevcut mimari güvenlik sınırlarını ve güvenli dağıtım ilkelerini açıklar.

---

## 1. Desteklenen Sürümler

| Sürüm | Güvenlik Desteği | Durum |
| :--- | :--- | :--- |
| `V.1.0.3` (`1.0.x`) | Destekleniyor | Aktif açık kaynak sürümü |
| `< 1.0.3` | Desteklenmiyor | En güncel `1.0.x` sürümüne yükseltin |

---

## 2. Güvenlik Açığı Bildirimi

Bir güvenlik açığı, gizli bilgi sızıntısı veya yetkilendirme/doğrulama zafiyeti tespit ettiğinizde:

- **Lütfen herkese açık bir GitHub Issue veya Pull Request açmayın.**
- Depo üzerindeki **GitHub Security Advisories (Private Vulnerability Reporting)** kanalı (`Security → Advisories → Report a vulnerability`) üzerinden gizli bildirim gönderin.
- Bildiriminize mümkünse şu bilgileri ekleyin:
  - Etkilenen dosya, uç nokta veya bileşen
  - Yeniden üretme adımları (PoC)
  - Potansiyel etki ve önerilen düzeltme (varsa)
- Bildirimler en kısa sürede incelenir, doğrulanan açıklar için düzeltme hazırlanır ve yayın notlarında sorumlu bildirim ilkesine uygun biçimde paylaşılır.

---

## 3. Uygulanan Güvenlik Kontrolleri (V.1.0.3)

- **Sır İzolasyonu:**
  - Frontend kaynak kodunda ve üretim derlemesinde hiçbir API anahtarı, token veya gizli kimlik bilgisi yer almaz (`VITE_*` gizli değişkeni kullanılmaz).
  - `GEMINI_API_KEY` bu uygulama tarafından okunmaz; yalnızca n8n **Credentials (`googlePalmApi`)** kasasında şifreli olarak tanımlanmalıdır.
  - `.gitignore` kuralları `.env`, `.env.*`, `backend/.env`, `frontend/.env`, `*.db`, `*.sqlite*` ve log/geçici dosyaları sürüm kontrolü dışında tutar.
- **HTTP ve Giriş Güvenliği:**
  - Backend sunucusu `helmet` güvenlik başlıklarını, yapılandırılabilir CORS politikasını (`FRONTEND_ORIGIN`) ve `express.json({ limit: '1mb' })` gövde boyut sınırını uygular.
  - Tüm REST API girişleri, ortam değişkenleri ve n8n/Gemini JSON yanıtları `Zod` şemaları ile doğrulanır.
  - Merkezi hata işleyici (`backend/src/lib/errors.ts`), istemciye yığın izi (`stack trace`) veya ham SQL/Prisma dahili ayrıntıları döndürmez.
- **Deterministik Risk Bütünlüğü:**
  - Harici AI/n8n yanıtları sayısal `riskScore`, `expectedDelayMinutes` veya `estimatedArrival` değerlerini değiştiremez; tüm AI önerileri insan onayı (`requiresHumanApproval: true`) gerektirir.
- **Test Veritabanı Koruması:**
  - `assertSafeDatabaseUrlForRuntime()` koruması, test çalışma zamanında geliştirme veritabanının (`dev.db`) yanlışlıkla açılmasını veya değiştirilmesini engeller.

---

## 4. Bilinen Güvenlik Sınırları ve Üretim Uyarıları

YOLNEXA Intelligence V.1.0.3, açık kaynaklı lojistik risk ve operasyon kontrol merkezi prototipi olarak geliştirilmiştir. Aşağıdaki güvenlik katmanları **henüz uygulanmamıştır** (bkz. [`KONTRAT.md`](./KONTRAT.md) Bölüm 13 ve 20):

1. **Kimlik Doğrulama (`AuthN`) ve Rol Tabanlı Yetkilendirme (`RBAC`) yok:** Mevcut API uç noktaları herkese açıktır; bu sürüm kimlik doğrulaması eklenmeden doğrudan genel internete açılmamalıdır.
2. **API Hız Sınırlaması (`Rate Limiting`) yok:** Üretim veya kamuya açık ortamlarda ters vekil (Nginx/Cloudflare vb.) ve/veya `express-rate-limit` katmanı eklenmelidir.
3. **n8n Webhook Kimlik Doğrulaması:** `n8n/yolnexa-intelligence-workflow.json` şablonu içe aktarıldığında Webhook düğümünde **Header Auth** (`X-Yolnexa-Api-Key` veya geriye uyumlu `X-Rotaguard-Api-Key`) özelliğinin n8n arayüzünden etkinleştirilmesi ve aynı anahtarın yalnızca yerel `backend/.env` içindeki `N8N_API_KEY` alanına tanımlanması önerilir.
4. **SQLite ve Dağıtım Sınırı:** Yerel dosya tabanlı SQLite geliştirme ve tek düğümlü prototip kullanımı için uygundur; yüksek eşzamanlı kurumsal üretim kurulumlarında yönetilen ilişkisel veritabanı ve TLS sonlandırma önerilir.

---

## 5. Katkıda Bulunanlar İçin Güvenlik Kuralları

- Hiçbir commit, PR, ekran görüntüsü veya hata raporunda gerçek `GEMINI_API_KEY`, `N8N_API_KEY`, özel webhook URL’si veya gerçek müşteri/sürücü kişisel verisi paylaşmayın.
- Yalnızca `.env.example` içindeki boş veya sahte yer tutucuları kullanın.
