# YOLNEXA Intelligence — Veritabanı Tasarımı (V.1.0.3)

Veritabanı motoru **SQLite**, veri erişim ve migrasyon katmanı **Prisma ORM** (`backend/prisma/schema.prisma`) kullanılarak normalleştirilmiş ilişkisel şema ile tasarlanmıştır.

## 1. Varlıklar (Tablolar)

### `Vehicle` (Araçlar)
- `id` (PK, cuid), `plateNumber` (Unique), `model`, `vehicleType` (`TIR | KAMYON | FRIGORIFIK | PANELVAN`), `capacityTons`
- `condition` (`NORMAL | WARNING | BREAKDOWN`), `hasBreakdown` (Boolean), `breakdownDetails`
- `isSimulated` (Boolean) — Demo vs kullanıcı kaydı ayrımı

### `Driver` (Sürücüler)
- `id` (PK, cuid), `employeeCode` (Unique), `fullName`, `phone`, `licenseClass`, `experienceYears`, `isSimulated`

### `Shipment` (Sevkiyatlar)
- `id` (PK, cuid), `shipmentCode` (Unique, örn. `RG-2026-1001`)
- Konum ve rota: `originCity`, `originLat`, `originLng`, `destinationCity`, `destinationLat`, `destinationLng`, `currentLocation`, `currentLat`, `currentLng`
- Zamanlama ve telemetri: `plannedDeparture`, `plannedDelivery`, `estimatedArrival`, `remainingDistanceKm`, `averageSpeedKmh`, `trafficCondition`, `weatherCondition`, `historicalRouteDelayMin`
- Hesaplanan risk özeti: `status`, `expectedDelayMinutes`, `riskScore` (0–100), `riskLevel` (`LOW | MEDIUM | HIGH`), `primaryDelayFactor`
- İlişkiler: `vehicleId` → `Vehicle`, `driverId` → `Driver`
- Meta: `cargoDescription`, `customerName`, `notes`, `isSimulated`

### `RiskAnalysis` (Deterministik Risk Analizi Geçmişi)
- `id`, `shipmentId` (FK, `onDelete: Cascade`), `calculatedAt`
- Girdi anlık görüntüsü: `remainingDistanceKm`, `averageSpeedKmh`, `effectiveSpeedKmh`, `trafficCondition`, `weatherCondition`, `vehicleHasBreakdown`, `historicalRouteDelayMin`
- Çıktılar: `estimatedTravelMinutes`, `estimatedArrival`, `expectedDelayMinutes`, `riskScore`, `riskCategory`, `primaryDelayFactor`, `factorBreakdownJson`, `calculationMethod` (`DETERMINISTIC_V1`)

### `OperationalAlert` (Operasyonel Uyarı Geçmişi)
- `id`, `shipmentId` (FK, `onDelete: Cascade`)
- `alertType` (`HIGH_DELAY_RISK | VEHICLE_BREAKDOWN | SEVERE_WEATHER | DEADLINE_APPROACHING | CRITICAL_SHIPMENT`)
- `severity` (`INFO | WARNING | CRITICAL`), `title`, `message`
- İnceleme kaydı: `isReviewed`, `reviewedAt`, `reviewedBy`, `reviewNote`, `isSimulated`, `createdAt`

### `AIRecommendation` (AI Operasyonel Karar Önerileri)
- `id`, `shipmentId` (FK, `onDelete: Cascade`), `riskAnalysisId` (FK, opsiyonel)
- İçerik: `riskExplanation`, `recommendedAction`, `actionCategory`, `priority`
- İnsan onayı: `requiresHumanApproval` (varsayılan `true`), `approvalStatus` (`PENDING | APPROVED | REJECTED | IMPLEMENTED`), `operatorNote`, `reviewedAt`
- Kaynak izlenebilirliği: `source` (`N8N_GEMINI | SIMULATED_DEMO`), `modelName`, `workflowExecutionId`, `rawSummaryJson`, `isSimulated`

### `RiskConfig` (Yapılandırılabilir Risk Motoru Parametreleri)
- Tekil yapılandırma satırı (`id = "default"`): `lowRiskMax` (29), `mediumRiskMax` (59), `weightDelay` (0.35), `weightTraffic` (0.20), `weightWeather` (0.18), `weightBreakdown` (0.17), `weightHistorical` (0.10)

## 2. İndeksleme ve Veri Bütünlüğü
- Sık filtrelenen kolonlarda (`status`, `riskLevel`, `plannedDelivery`, `isSimulated`, `isReviewed`, `approvalStatus`, yabancı anahtarlar) açık Prisma indeksleri tanımlanmıştır.
- Sevkiyat silindiğinde ilişkili `RiskAnalysis`, `OperationalAlert` ve `AIRecommendation` kayıtları `Cascade` kuralı ile tutarlı biçimde temizlenir.
- Demo sıfırlama (`POST /api/demo/reset`) varsayılan olarak yalnızca `isSimulated = true` kayıtlarını yeniler; kullanıcı kayıtlarını korur.
