# YOLNEXA Intelligence V.1.0.3 — n8n İş Akışı Teknik Şartnamesi

Bu belge, **YOLNEXA Intelligence** (*Predict. Prevent. Perform.*) arka uç servisinin (`POST /api/shipments/:id/ai-analyze`) n8n Webhook ve Google Gemini API ile nasıl haberleştiğini tanımlar.

> **Doğrulama Durumu (`GERÇEK ENTEGRASYON GEREKLİ`):** Bu iş akışı şablonu n8n'e doğrudan içe aktarılabilir durumdadır ve backend tarafındaki hata/şema kuralları 8 mock birim testiyle doğrulanmıştır; ancak gerçek bir n8n sunucusu ve canlı `GEMINI_API_KEY` ile uçtan uca üretim çağrısı henüz doğrulanmamıştır.

## 1. İçe Aktarma (Import)
1. n8n arayüzünde **Workflows → Import from File** seçeneğine tıklayın.
2. `n8n/yolnexa-intelligence-workflow.json` dosyasını seçin.
3. **Google Gemini API Analizi** düğümüne tıklayın ve n8n **Credentials** bölümünde tanımladığınız **Google Gemini (PaLM) API** kimlik bilgisini bağlayın (`GEMINI_API_KEY` yalnızca n8n kimlik kasasında saklanmalıdır).
4. İş akışını **Active** konumuna alın ve Webhook Production URL’sini kopyalayın (örn. `http://localhost:5678/webhook/yolnexa-analyze`).
5. `backend/.env` dosyasında `N8N_WEBHOOK_URL` değişkenine bu adresi yazıp backend sunucusunu yeniden başlatın.

## 2. Düğüm Akışı
1. **YOLNEXA Intelligence Webhook (`POST /webhook/yolnexa-analyze`)**: Backend tarafından gönderilen sevkiyat + deterministik `RG-RISK-1.1` analiz JSON gövdesini alır.
2. **Girdi Doğrulama ve Prompt Hazırlama (`Code`)**: `shipment` ve `deterministicAnalysis` alanlarının varlığını ve sayısal doğruluğunu denetler; Gemini’nin deterministik `RG-RISK-1.1` değerleriyle (risk puanı, zorunlu mola, ETA) çelişmemesini emreden Türkçe istemi üretir.
3. **Girdi Geçerli mi? (`IF`)**: Geçersiz yükleri doğrudan `400 Bad Request` ile geri çevirir.
4. **Google Gemini API Analizi (`HTTP Request`)**: n8n kimlik kasasındaki `GEMINI_API_KEY` ile `gemini-2.0-flash` modelinden `application/json` formatında yapılandırılmış Türkçe analiz alır.
5. **Gemini Yanıtını Doğrula (`Code`)**: Model çıktısındaki `riskExplanation`, `recommendedAction`, `actionCategory` ve `priority` alanlarını sözleşmeye göre doğrular.
6. **Başarılı Yanıt Döndür (`Respond to Webhook`)**: Doğrulanmış öneriyi backend’e döner; backend bunu SQLite `AIRecommendation` tablosuna `source = "N8N_GEMINI"`, `requiresHumanApproval = true`, `approvalStatus = "PENDING"` olarak kaydeder.

## 3. Beklenen Yanıt Sözleşmesi (n8n → Backend)
```json
{
  "riskExplanation": "Yoğun trafik ve fırtına koşulları etkin hızı düşürerek deterministik motorun hesapladığı 95 dakikalık gecikmeye yol açmıştır.",
  "recommendedAction": "Alıcı firmaya gecikme bilgilendirmesi yapılması ve Sakarya geçişinde alternatif güzergâh kontrolü başlatılması önerilir.",
  "actionCategory": "CUSTOMER_NOTIFICATION",
  "priority": "HIGH",
  "modelName": "gemini-2.0-flash",
  "workflowExecutionId": "1248"
}
```

## 4. Opsiyonel Header Kimlik Doğrulaması
Webhook uç noktasını yetkisiz isteklere karşı korumak için n8n Webhook düğümünde **Authentication → Header Auth** etkinleştirip başlık adını `X-Yolnexa-Api-Key` (veya eski kurulumlarla geriye dönük uyumluluk için `X-Rotaguard-Api-Key`) yapabilir, aynı değeri `backend/.env` içindeki `N8N_API_KEY` değişkenine tanımlayabilirsiniz.
