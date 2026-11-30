# ROTAGUARD AI — Proje Vizyonu (V.1.0.1)

## 1. Proje Kimliği
- **Ürün Adı:** ROTAGUARD AI
- **Sürüm:** V.1.0.1
- **Akademik Bağlam:** Operasyonel Yapay Zekâ dersi kapsamında geliştirilmiş, ticari SaaS standartlarında çalışan lojistik gecikme tahmini, risk değerlendirmesi ve operasyonel karar destek platformu.
- **Birincil Dil:** Türkçe (kurumsal lojistik ve filo yönetimi terminolojisi).

## 2. Problem Tanımı
Karayolu taşımacılığı ve dağıtım operasyonlarında trafik yoğunluğu, olumsuz hava koşulları, araç teknik arızaları ve tarihsel koridor darboğazları teslimat gecikmelerine yol açmaktadır. Geleneksel takip tabloları gecikmeyi yalnızca gerçekleştikten sonra görünür kılar; operasyon yöneticilerine gecikme gerçekleşmeden önce şeffaf risk puanlaması ve uygulanabilir müdahale önerileri sunamaz.

## 3. Çözüm Yaklaşımı
ROTAGUARD AI iki katmanlı, şeffaf ve denetlenebilir bir karar destek yaklaşımı benimser:
1. **Deterministik Risk ve Gecikme Motoru:** Kalan mesafe, ortalama hız, trafik, hava durumu, araç arıza durumu, planlanan teslimat saati ve tarihsel rota gecikmesini kullanarak tamamen açıklanabilir, Gemini’den bağımsız sayısal tahminler üretir (`0–29 Düşük`, `30–59 Orta`, `60–100 Yüksek` — yapılandırılabilir başlangıç proje parametreleri).
2. **n8n + Google Gemini Yorumlama Katmanı:** Deterministik motorun ürettiği sayısal sonuçları n8n Webhook üzerinden Gemini’ye iletir. Gemini asla yeni sayısal tahmin uydurmaz; hesaplanan verileri yorumlayarak operasyon yöneticisinin onayına sunulacak Türkçe aksiyon önerileri üretir.

## 4. Hedef Kullanıcılar
- Lojistik Operasyon Yöneticileri
- Sevkiyat Koordinatörleri
- Filo Yöneticileri
- Dağıtım ve Tedarik Zinciri Firmaları

## 5. Etik, Şeffaflık ve İnsan Denetimi İlkeleri
- Tüm başlangıç verileri **Simülasyon Verisi** etiketiyle kullanıcı kayıtlarından açıkça ayrılır.
- Haritadaki konumlar örnek Türkiye şehir koordinatlarına dayalıdır ve hiçbir yerde gerçek zamanlı GPS takibi olarak sunulmaz.
- Yapay zekâ önerileri **İnsan Onayı Gerektirir** rozeti taşır; onay/red/uygulama akışı tamamen operatör kontrolündedir.
- n8n erişilemez olduğunda sistem çökmez, sahte Gemini yanıtı üretmez, açık bağlantı uyarısı verir ve deterministik risk analizini kesintisiz sürdürür.
