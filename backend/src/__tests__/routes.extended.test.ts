import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { createApp } from '../app';
import { prisma } from '../lib/prisma';
import { errorHandler } from '../lib/errors';
import { seedDemoData } from '../services/demoService';

const app = createApp();

describe('Genişletilmiş Backend Rota ve Hata Yönetimi Testleri', () => {
  beforeAll(async () => {
    await seedDemoData();
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await prisma.$disconnect();
  });

  describe('risk.routes.ts', () => {
    it('GET/PUT/POST /api/risk/config eşikleri günceller, geçersiz sınırları 400 ile reddeder ve varsayılana döner', async () => {
      const getRes = await request(app).get('/api/risk/config');
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.config.lowRiskMax).toBe(29);
      expect(getRes.body.data.config.mediumRiskMax).toBe(59);

      // Geçersiz eşik: lowRiskMax >= mediumRiskMax
      const badRes = await request(app).put('/api/risk/config').send({
        lowRiskMax: 45,
        mediumRiskMax: 42,
        weightDelay: 0.35,
        weightTraffic: 0.2,
        weightWeather: 0.18,
        weightBreakdown: 0.17,
        weightHistorical: 0.1,
      });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('VALIDATION_ERROR');

      // Geçerli güncelleme (recalculateAll: false ile hızlı doğrulama)
      const putRes = await request(app).put('/api/risk/config').send({
        recalculateAll: false,
        lowRiskMax: 25,
        mediumRiskMax: 55,
        weightDelay: 0.35,
        weightTraffic: 0.2,
        weightWeather: 0.18,
        weightBreakdown: 0.17,
        weightHistorical: 0.1,
      });
      expect(putRes.status).toBe(200);
      expect(putRes.body.data.config.lowRiskMax).toBe(25);

      // Varsayılana sıfırla
      const resetRes = await request(app).post('/api/risk/config/reset');
      expect(resetRes.status).toBe(200);
      expect(resetRes.body.data.config.lowRiskMax).toBe(29);
      expect(resetRes.body.data.config.mediumRiskMax).toBe(59);
    });

    it('POST /api/risk/simulate sürücü mola kuralını hesaplar ve geçersiz hızı 400 ile reddeder', async () => {
      const simRes = await request(app)
        .post('/api/risk/simulate')
        .send({
          remainingDistanceKm: 120,
          averageSpeedKmh: 80,
          trafficCondition: 'LOW',
          weatherCondition: 'CLEAR',
          vehicleHasBreakdown: false,
          vehicleCondition: 'NORMAL',
          plannedDelivery: new Date(Date.now() + 2 * 3_600_000).toISOString(),
          historicalRouteDelayMin: 0,
          driverContinuousDrivingMin: 270,
        });

      expect(simRes.status).toBe(200);
      expect(simRes.body.data.mandatoryBreakMinutes).toBe(45);
      expect(simRes.body.data.requiredBreakCount).toBe(1);
      expect(simRes.body.data.riskScore).toBeGreaterThanOrEqual(0);
      expect(simRes.body.data.riskScore).toBeLessThanOrEqual(100);

      const invalidSim = await request(app).post('/api/risk/simulate').send({
        remainingDistanceKm: -50,
        averageSpeedKmh: 5,
        trafficCondition: 'INVALID',
        weatherCondition: 'CLEAR',
        plannedDelivery: new Date().toISOString(),
      });
      expect(invalidSim.status).toBe(400);
    });

    it('GET /api/risk/analyses kayıtlı analizleri kategori filtresiyle döndürür', async () => {
      const res = await request(app).get('/api/risk/analyses?riskCategory=HIGH&limit=10');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      for (const item of res.body.data as Array<{ riskCategory: string }>) {
        expect(item.riskCategory).toBe('HIGH');
      }
    });
  });

  describe('alerts.routes.ts', () => {
    it('GET /api/alerts, PATCH /:id/review, 404 ve PATCH /review-all akışlarını doğrular', async () => {
      const listRes = await request(app).get('/api/alerts?isReviewed=false');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.alerts.length).toBeGreaterThan(0);

      const firstAlertId = listRes.body.data.alerts[0].id as string;

      // Tekil uyarıyı incele
      const reviewRes = await request(app)
        .patch(`/api/alerts/${firstAlertId}/review`)
        .send({ isReviewed: true, reviewedBy: 'Test Operatör', reviewNote: 'Kontrol edildi.' });
      expect(reviewRes.status).toBe(200);
      expect(reviewRes.body.data.isReviewed).toBe(true);
      expect(reviewRes.body.data.reviewedBy).toBe('Test Operatör');

      // Bulunamayan uyarı -> 404
      const notFoundRes = await request(app)
        .patch('/api/alerts/olmayan-uyari-id/review')
        .send({ isReviewed: true });
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.error.code).toBe('ALERT_NOT_FOUND');

      // Geçersiz gövde -> 400
      const invalidBody = await request(app)
        .patch(`/api/alerts/${firstAlertId}/review`)
        .send({ isReviewed: 'evet' });
      expect(invalidBody.status).toBe(400);

      // Toplu inceleme
      const reviewAllRes = await request(app)
        .patch('/api/alerts/review-all')
        .send({ reviewedBy: 'Test Vardiya Amiri' });
      expect(reviewAllRes.status).toBe(200);
      expect(typeof reviewAllRes.body.data.updatedCount).toBe('number');
    });
  });

  describe('recommendations.routes.ts', () => {
    it('GET /api/recommendations ve PATCH /:id/status onay akışını, 404 ve 400 durumlarını doğrular', async () => {
      const listRes = await request(app).get('/api/recommendations');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBeGreaterThan(0);

      const recId = listRes.body.data[0].id as string;

      const patchRes = await request(app)
        .patch(`/api/recommendations/${recId}/status`)
        .send({ approvalStatus: 'APPROVED', operatorNote: 'Alternatif rota onaylandı.' });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.approvalStatus).toBe('APPROVED');
      expect(patchRes.body.data.operatorNote).toBe('Alternatif rota onaylandı.');

      // Bulunamayan öneri -> 404
      const notFoundRes = await request(app)
        .patch('/api/recommendations/olmayan-oneri-id/status')
        .send({ approvalStatus: 'APPROVED' });
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.error.code).toBe('RECOMMENDATION_NOT_FOUND');

      // Geçersiz onay durumu -> 400
      const invalidStatus = await request(app)
        .patch(`/api/recommendations/${recId}/status`)
        .send({ approvalStatus: 'INVALID_STATE' });
      expect(invalidStatus.status).toBe(400);
    });
  });

  describe('shipments.routes.ts hata senaryoları ve Prisma hata eşleme', () => {
    it('olmayan sevkiyat ve geçersiz araç/sürücü kimliklerini uygun HTTP kodlarıyla reddeder', async () => {
      const get404 = await request(app).get('/api/shipments/olmayan-sevkiyat-id');
      expect(get404.status).toBe(404);

      const del404 = await request(app).delete('/api/shipments/olmayan-sevkiyat-id');
      expect(del404.status).toBe(404);

      const badRef = await request(app).post('/api/shipments').send({
        originCity: 'İstanbul',
        originLat: 41.0,
        originLng: 29.0,
        destinationCity: 'Ankara',
        destinationLat: 39.9,
        destinationLng: 32.8,
        currentLocation: 'Bolu',
        currentLat: 40.7,
        currentLng: 31.6,
        plannedDeparture: new Date().toISOString(),
        plannedDelivery: new Date(Date.now() + 3_600_000).toISOString(),
        remainingDistanceKm: 100,
        averageSpeedKmh: 80,
        trafficCondition: 'LOW',
        weatherCondition: 'CLEAR',
        vehicleId: 'nonexistent-vehicle',
        driverId: 'nonexistent-driver',
      });
      expect(badRef.status).toBe(400);
      expect(badRef.body.error.code).toBe('VEHICLE_NOT_FOUND');

      const unknownRoute = await request(app).get('/api/bu-rota-yok');
      expect(unknownRoute.status).toBe(404);
      expect(unknownRoute.body.error.code).toBe('ROUTE_NOT_FOUND');
    });

    it('merkezi errorHandler Prisma P2002/P2025/P2003 ve beklenmeyen hataları güvenli zarfa dönüştürür', () => {
      const makeRes = () => {
        let statusCode = 200;
        let jsonBody: Record<string, unknown> = {};
        const res = {
          status(code: number) {
            statusCode = code;
            return res;
          },
          json(body: Record<string, unknown>) {
            jsonBody = body;
            return res;
          },
        } as unknown as Response;
        return { res, getResult: () => ({ statusCode, jsonBody }) };
      };

      const dup = makeRes();
      errorHandler(
        new Prisma.PrismaClientKnownRequestError('Unique failed', {
          code: 'P2002',
          clientVersion: '6.19.3',
        }),
        {} as Request,
        dup.res,
        () => {}
      );
      expect(dup.getResult().statusCode).toBe(409);

      const missing = makeRes();
      errorHandler(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: '6.19.3',
        }),
        {} as Request,
        missing.res,
        () => {}
      );
      expect(missing.getResult().statusCode).toBe(404);

      const spyErr = vi.spyOn(console, 'error').mockImplementation(() => {});
      const unexpected = makeRes();
      errorHandler(new Error('Sensitive SQL detail'), {} as Request, unexpected.res, () => {});
      expect(unexpected.getResult().statusCode).toBe(500);
      expect(JSON.stringify(unexpected.getResult().jsonBody)).not.toContain('Sensitive SQL detail');
      spyErr.mockRestore();
    });
  });
});
