import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../lib/prisma';
import { seedDemoData } from '../services/demoService';

const app = createApp();

describe('YOLNEXA Intelligence — Backend REST API ve İzole SQLite Entegrasyon Testleri', () => {
  let createdShipmentId: string | null = null;
  let vehicleId = '';
  let driverId = '';

  beforeAll(async () => {
    await seedDemoData();
    const vehicle = await prisma.vehicle.findFirst({ where: { hasBreakdown: false } });
    const driver = await prisma.driver.findFirst();
    vehicleId = vehicle?.id ?? '';
    driverId = driver?.id ?? '';
  });

  afterAll(async () => {
    if (createdShipmentId) {
      await prisma.shipment.deleteMany({ where: { id: createdShipmentId } });
    }
    await prisma.$disconnect();
  });

  it('GET /api/health sistem, SQLite ve n8n durumunu V.1.0.3 olarak döndürür', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.product).toBe('YOLNEXA Intelligence');
    expect(res.body.data.version).toBe('V.1.0.3');
    expect(res.body.data.database.connected).toBe(true);
    expect(res.body.data.counts.shipments).toBeGreaterThanOrEqual(15);
  });

  it('GET /api/dashboard/overview veritabanından gerçek KPI ve grafikleri üretir', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    expect(res.status).toBe(200);
    expect(res.body.data.kpis.totalShipments).toBeGreaterThanOrEqual(15);
    expect(res.body.data.riskDistribution).toHaveLength(3);
    expect(Array.isArray(res.body.data.delayCauses)).toBe(true);
  });

  it('hiçbir LOW riskli demo sevkiyatında tutarsız AT_RISK durumu bulunmaz', async () => {
    const res = await request(app).get('/api/shipments');
    expect(res.status).toBe(200);
    const inconsistent = (res.body.data as Array<{ riskLevel: string; status: string }>).filter(
      (s) => s.riskLevel === 'LOW' && s.status === 'AT_RISK'
    );
    expect(inconsistent).toHaveLength(0);
  });

  it('POST/GET/PUT/DELETE /api/shipments tam CRUD, RG-RISK-1.1 mola hesabı ve güvenli demo sıfırlama yapar', async () => {
    const now = Date.now();
    const createRes = await request(app)
      .post('/api/shipments')
      .send({
        originCity: 'İstanbul',
        originLat: 41.0082,
        originLng: 28.9784,
        destinationCity: 'Eskişehir',
        destinationLat: 39.7767,
        destinationLng: 30.5206,
        currentLocation: 'Bilecik Otoyol Geçişi',
        currentLat: 40.1451,
        currentLng: 29.9799,
        plannedDeparture: new Date(now - 4.5 * 3_600_000).toISOString(),
        plannedDelivery: new Date(now + 1.5 * 3_600_000).toISOString(),
        remainingDistanceKm: 135,
        averageSpeedKmh: 72,
        trafficCondition: 'HEAVY',
        weatherCondition: 'RAIN',
        historicalRouteDelayMin: 30,
        driverContinuousDrivingMin: 270, // 4,5 saat eşiği -> 45 dk zorunlu mola
        vehicleId,
        driverId,
        customerName: 'Entegrasyon Test Müşterisi',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.isSimulated).toBe(false);
    expect(createRes.body.data.driverContinuousDrivingMin).toBe(270);
    expect(createRes.body.data.riskScore).toBeGreaterThan(0);
    createdShipmentId = createRes.body.data.id;

    // Detay okuma ve zorunlu mola alanının SQLite'ta kalıcı olduğu doğrulaması
    const detailRes = await request(app).get(`/api/shipments/${createdShipmentId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.riskAnalyses.length).toBeGreaterThanOrEqual(1);
    expect(detailRes.body.data.riskAnalyses[0].mandatoryBreakMinutes).toBe(45);
    expect(detailRes.body.data.riskAnalyses[0].requiredBreakCount).toBe(1);
    expect(detailRes.body.data.riskAnalyses[0].calculationMethod).toBe('RG-RISK-1.1');

    // Güncelleme
    const updateRes = await request(app)
      .put(`/api/shipments/${createdShipmentId}`)
      .send({ driverContinuousDrivingMin: 60, trafficCondition: 'LOW', weatherCondition: 'CLEAR' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.driverContinuousDrivingMin).toBe(60);

    // Deterministik analiz tetikleme
    const analyzeRes = await request(app).post(`/api/shipments/${createdShipmentId}/analyze`);
    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.data.analysis.calculationMethod).toBe('RG-RISK-1.1');

    // n8n yapılandırılmamışsa sahte Gemini yanıtı üretmemeli, 503 + deterministik kayıt dönmeli
    const aiRes = await request(app).post(`/api/shipments/${createdShipmentId}/ai-analyze`);
    expect(aiRes.status).toBe(503);
    expect(aiRes.body.n8nConnected).toBe(false);
    expect(aiRes.body.deterministicSaved).toBe(true);

    // Demo sıfırlama izole test.db üzerinde kullanıcı kaydını korumalı!
    const resetRes = await request(app)
      .post('/api/demo/reset')
      .send({ includeUserRecords: false });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.userShipmentsPreserved).toBeGreaterThanOrEqual(1);

    const stillExists = await request(app).get(`/api/shipments/${createdShipmentId}`);
    expect(stillExists.status).toBe(200);

    // Silme
    const delRes = await request(app).delete(`/api/shipments/${createdShipmentId}`);
    expect(delRes.status).toBe(200);
    createdShipmentId = null;
  });

  it('GET /api/reports/export.csv UTF-8 BOM içeren geçerli CSV üretir', async () => {
    const res = await request(app).get('/api/reports/export.csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('Sevkiyat Kodu');
    expect(res.text).toContain('RG-2026-1001');
  });
});
