# YOLNEXA Intelligence — Katkı Rehberi (`CONTRIBUTING.md`)

**YOLNEXA Intelligence** (*Predict. Prevent. Perform.*) açık kaynak projesine katkı sağlamak istediğiniz için teşekkür ederiz. Bu belge, projenin tek kaynaklı teknik sözleşmesi olan [`KONTRAT.md`](./KONTRAT.md) ilkeleriyle uyumlu biçimde güvenli, tutarlı ve doğrulanabilir katkılar sunmanız için hazırlanmıştır.

---

## 1. Temel Mimari ve Kalite İlkeleri

Her katkı aşağıdaki temel kurallara uymalıdır:

1. **Deterministik Risk Motoru Sınırı (`RG-RISK-1.1`):**
   - Sayısal gecikme, tahmini varış (`estimatedArrival`), zorunlu mola (`4,5 saat / 270 dk` kesintisiz sürüş → `45 dk` mola) ve `0–100` risk puanı (`riskScore`) hesaplamaları tamamen deterministik olarak `backend/src/services/riskEngine.ts` içinde yapılır.
   - Yapay zekâ (n8n / Google Gemini) katmanı yalnızca deterministik çıktıları Türkçe yorumlar ve insan onayına sunulan aksiyon önerileri üretir; sayısal risk puanını veya varış tahminini asla değiştiremez.
2. **Dürüstlük ve Şeffaflık:**
   - n8n veya Gemini erişilemez olduğunda sahte AI yanıtı üretmeyin; açık uyarı döndürün ve deterministik kayıtları koruyun.
   - Simülasyon verileri (`isSimulated: true`, `SIMULATED_DEMO`) ile canlı üretim/AI verilerini (`N8N_GEMINI`) her zaman ayırt edilebilir tutun.
   - Mock birim testlerini hiçbir zaman canlı Gemini entegrasyon doğrulaması gibi sunmayın.
3. **Sıkı Tip ve Veri Doğrulama:**
   - Backend ve Frontend `strict: true` TypeScript kurallarıyla sıfır hata vermelidir (`npm run typecheck`).
   - Tüm yeni veya değişen HTTP istek gövdeleri, ortam değişkenleri ve harici otomasyon yanıtları `Zod` şemalarıyla doğrulanmalıdır.
4. **Veritabanı ve Test İzolasyonu:**
   - Otomatik testler yalnızca izole `backend/prisma/test.db` üzerinde çalışır (`backend/vitest.config.ts`).
   - Test kodu asla `backend/prisma/dev.db` dosyasına yazmamalıdır (`assertSafeDatabaseUrlForRuntime` koruması kaldırılmamalıdır).
   - Veritabanı şema değişiklikleri veri kayıpsız Prisma migrasyonları (`prisma migrate dev`) ile eklenmelidir; mevcut migrasyon geçmişi silinmemeli veya yeniden yazılmamalıdır.
5. **Gizli Bilgi Hijyeni:**
   - `.env`, `backend/.env`, `*.db`, `*.sqlite`, API anahtarları, webhook URL’leri veya gerçek kişisel veriler asla commit edilmemelidir.
   - Frontend kaynak koduna gizli anahtar veya `VITE_*` gizli değişkeni eklenmemelidir.

---

## 2. Geliştirme Ortamını Hazırlama

```bash
# 1. Depoyu fork edin ve yerel makinenize klonlayın
git clone https://github.com/<kullanici-adiniz>/yolnexa.git
cd yolnexa

# 2. Bağımlılıkları kurun (Windows PowerShell kısıtlıysa npm.cmd / npx.cmd kullanın)
npm install
npm install --prefix backend
npm install --prefix frontend

# 3. Yerel ortam dosyasını oluşturun
cp .env.example backend/.env

# 4. Prisma istemcisini üretin, migrasyonları uygulayın ve demo verilerini yükleyin
npm run db:setup

# 5. Geliştirme sunucularını başlatın (Backend :3001 + Frontend :5173)
npm run dev
```

---

## 3. Dal (Branch) ve Commit Standartları

- `main` dalına doğrudan geliştirme yapmayın; yeni bir özellik veya hata düzeltmesi için açıklayıcı bir dal oluşturun:
  - `feat/<kisa-aciklama>` — Yeni özellik
  - `fix/<kisa-aciklama>` — Hata düzeltmesi
  - `docs/<kisa-aciklama>` — Dokümantasyon iyileştirmesi
  - `test/<kisa-aciklama>` — Test kapsamı artırma
  - `chore/<kisa-aciklama>` — Bakım, CI, yapılandırma
- Commit mesajlarında **Conventional Commits** biçimini tercih edin:
  - Örnek: `feat(risk-engine): add tachograph break edge-case test`
  - Örnek: `fix(alerts): prevent duplicate critical alert creation`
  - Örnek: `docs(readme): clarify n8n header auth configuration`

---

## 4. Pull Request (PR) Öncesi Doğrulama Kontrol Listesi

PR açmadan önce aşağıdaki komutların tamamını yerelde çalıştırın ve sonuçların tamamının başarılı olduğunu doğrulayın:

```bash
# TypeScript tip kontrolü (Backend + Frontend)
npm run typecheck

# İzole test.db üzerinde backend birim ve API entegrasyon testleri
npm run test

# Üretim derlemeleri (Backend + Frontend)
npm run build
```

PR açıklamanızda aşağıdakileri belirtin:
- Değişikliğin amacı ve hangi sorunu çözdüğü
- Yeni/güncellenen testler ve yerel doğrulama çıktıları
- Mimari, API, veritabanı şeması veya risk motoru değişikliği varsa `KONTRAT.md` ile uyumluluk durumu
- Sürüm artışı içeren değişikliklerde `metin/SURUM_NOTLARI.txt` dosyasının geçmiş kayıtlar korunarak (yalnızca ekleme yapılarak) güncellendiği
- `git status` kontrolünde hiçbir `.env`, `*.db`, `*.sqlite` veya hassas dosyanın eklenmediği

---

## 5. Hata Bildirimi ve Özellik Önerisi

- **Hata bildirimlerinde:** İşletim sistemi, Node.js sürümü, yeniden üretme adımları, beklenen ve gözlenen davranış ile varsa ilgili ekran görüntüsü veya güvenli hata mesajlarını paylaşın (gizli anahtar ve kişisel verileri maskeleyin).
- **Güvenlik açıkları için:** Herkese açık Issue açmayın; lütfen [`SECURITY.md`](./SECURITY.md) içindeki sorumlu bildirim sürecini izleyin.
