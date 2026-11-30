# YOLNEXA Intelligence — Test Planı ve Doğrulama Matrisi (V.1.0.3)

## 1. Test Kapsamı
Bu test planı YOLNEXA Intelligence platformunun deterministik risk motorunu (`RG-RISK-1.1`), SQLite veritabanı kalıcılığını, Express REST API uç noktalarını, n8n bağlantı dayanıklılığını ve React kullanıcı arayüzünü uçtan uca doğrulamak için hazırlanmıştır.

## 2. Otomatik Birim ve Entegrasyon Testleri (`backend/src/__tests__/`)
Çalıştırma komutu (Windows PowerShell):
```powershell
cd backend
npm.cmd run test
```

| Test Kodu | Senaryo | Beklenen Sonuç |
| :--- | :--- | :--- |
| `UT-01` | Normal trafik/hava ve zamanında teslimat hesaplaması | Risk puanı `0–29`, kategori `LOW`, gecikme `0 dk`, neden `NONE` |
| `UT-02` | Araç arızalı sevkiyat hesaplaması | `150 dk` teknik tampon, kategori `HIGH`, neden `VEHICLE_BREAKDOWN` |
| `UT-03` | Çoklu risk (kilitli trafik + fırtına + araç uyarısı + tarihsel gecikme) | Bileşik risk ek puanı (`synergyBonus > 0`), neden `MULTIPLE_FACTORS` |
| `UT-04` | Yapılandırılabilir risk eşik değişikliği | Risk puanı sabit kalırken kategori yeni eşiklere göre güncellenir |
| `IT-01` | `GET /api/health` | HTTP `200`, `version: "V.1.0.1"`, SQLite `connected: true`, >= 15 demo sevkiyat |
| `IT-02` | `GET /api/dashboard/overview` | Veritabanından gerçek KPI, risk dağılımı ve gecikme nedenleri döner |
| `IT-03` | `POST/GET/PUT/DELETE /api/shipments` + `/analyze` + `/ai-analyze` + `/api/demo/reset` | Tam CRUD, SQLite kalıcılığı, n8n kapalıyken sahte Gemini üretmeden `503` + deterministik kayıt, demo sıfırlamada kullanıcı kaydının korunması |
| `IT-04` | `GET /api/reports/export.csv` | `text/csv` başlığı ve Türkçe uyumlu UTF-8 BOM CSV içeriği |

## 3. Manuel ve Arayüz Kabul Testleri
1. **Operasyon Merkezi:** 5 KPI kartının ve 3 Recharts grafiğinin veritabanındaki kayıt sayılarıyla birebir örtüştüğünü doğrulayın.
2. **Sevkiyat Yönetimi:** Yeni sevkiyat ekleyin (`Kullanıcı Kaydı` etiketi görünmeli), düzenleyin, risk analizini tetikleyin ve onay penceresiyle silin.
3. **Risk Analizi:** Simülatörde değerleri değiştirip hesaplayın; eşik değerlerini düzenleyip kaydedin ve ardından varsayılanlara döndürün.
4. **AI Önerileri:** n8n kapalıyken canlı analiz tetikleyin -> açık bağlantı uyarısı geldiğini ve sahte Gemini önerisi eklenmediğini doğrulayın; öneri kartında `Onayla / Uygulandı / Reddet` akışını test edin.
5. **Canlı Lojistik Haritası:** İşaretçilere tıklayıp açılır pencerede Sevkiyat ID, Çıkış, Varış, Konum, Risk Skoru ve Tahmini Varış alanlarını ve rota çizgisini doğrulayın.
6. **Analitik ve Raporlama:** Risk ve tarih filtresi uygulayıp **CSV Dışa Aktar** düğmesiyle dosyayı indirin.
7. **Uyarı Merkezi:** Bir uyarıyı inceleme notu ile `İncelendi` işaretleyin ve sayfa yenilendiğinde SQLite’da korunduğunu doğrulayın.
8. **Güvenli Demo Sıfırlama:** Kullanıcı sevkiyatı ekledikten sonra varsayılan seçenekle demo sıfırlama yapın; 16 simülasyon kaydının yenilenirken kullanıcı kaydının silinmediğini doğrulayın.
