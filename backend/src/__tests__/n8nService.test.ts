import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  checkN8nHealth,
  requestGeminiAnalysisViaN8n,
  type N8nAnalysisPayload,
} from '../services/n8nService';

/**
 * NOT: Bu dosya yalnızca birim testi amacıyla sahte (mock) HTTP yanıtları kullanır.
 * Gerçek Google Gemini API veya canlı n8n entegrasyonu yerine geçmez.
 */
const samplePayload: N8nAnalysisPayload = {
  requestId: 'test-req-001',
  product: 'YOLNEXA Intelligence',
  version: 'V.1.0.3',
  requestedAt: '2026-11-30T14:00:00.000Z',
  shipment: {
    id: 'ship-1',
    shipmentCode: 'RG-TEST-1',
    originCity: 'İstanbul',
    destinationCity: 'Ankara',
    currentLocation: 'Bolu',
    plannedDeparture: '2026-11-30T10:00:00.000Z',
    plannedDelivery: '2026-11-30T15:00:00.000Z',
    remainingDistanceKm: 180,
    averageSpeedKmh: 75,
    trafficCondition: 'HEAVY',
    weatherCondition: 'STORM',
    historicalRouteDelayMin: 40,
    driverContinuousDrivingMin: 270,
    status: 'DELAYED',
    cargoDescription: 'Test Yükü',
    customerName: 'Test Müşteri',
    vehicle: {
      plateNumber: '34 TST 100',
      model: 'Actros',
      vehicleType: 'TIR',
      condition: 'NORMAL',
      hasBreakdown: false,
      breakdownDetails: null,
    },
    driver: {
      employeeCode: 'SRC-T1',
      fullName: 'Test Sürücü',
      experienceYears: 8,
      currentContinuousDrivingMin: 270,
    },
  },
  deterministicAnalysis: {
    riskAnalysisId: 'ra-1',
    calculationMethod: 'RG-RISK-1.1',
    effectiveSpeedKmh: 40,
    estimatedTravelMinutes: 341,
    mandatoryBreakMinutes: 45,
    requiredBreakCount: 1,
    estimatedArrival: '2026-11-30T19:41:00.000Z',
    expectedDelayMinutes: 281,
    deliveryDelayStatus: 'DELAYED',
    riskScore: 84,
    riskCategory: 'HIGH',
    primaryDelayFactor: 'MULTIPLE_FACTORS',
    factorBreakdown: {},
    rule: 'Sayısal değerleri değiştirme.',
  },
};

describe('n8nService.ts — Mock Birim Testleri (Canlı Gemini Değildir)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('N8N_WEBHOOK_URL boş olduğunda yapılandırılmadı (503) döndürür', async () => {
    const health = await checkN8nHealth({ webhookUrl: '' });
    expect(health.configured).toBe(false);
    expect(health.reachable).toBe(false);

    const res = await requestGeminiAnalysisViaN8n(samplePayload, { webhookUrl: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('N8N_NOT_CONFIGURED');
      expect(res.statusCode).toBe(503);
    }
  });

  it('geçersiz N8N_WEBHOOK_URL formatında sağlık kontrolünü güvenli biçimde reddeder', async () => {
    const health = await checkN8nHealth({ webhookUrl: 'not-a-valid-url' });
    expect(health.configured).toBe(true);
    expect(health.reachable).toBe(false);
    expect(health.webhookUrlPreview).toBe('Geçersiz URL formatı');
  });

  it('mock 200 sağlık kontrolünde erişilebilir (reachable: true) döner', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('ok', { status: 200 }))
    );
    const health = await checkN8nHealth({
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
    });
    expect(health.configured).toBe(true);
    expect(health.reachable).toBe(true);
  });

  it('geçerli mock n8n JSON yanıtını doğrular ve X-Yolnexa-Api-Key ile geriye uyumlu başlıkları iletir', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            riskExplanation: 'Yoğun trafik, fırtına ve 45 dk zorunlu mola gecikmeyi artırmıştır.',
            recommendedAction: 'Müşteriye revize varış saati bildirilmeli ve alternatif güzergâh kontrol edilmelidir.',
            actionCategory: 'CUSTOMER_NOTIFICATION',
            priority: 'HIGH',
            modelName: 'mock-unit-test-response',
            workflowExecutionId: 'exec-mock-1',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', mockFetch);

    const res = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
      apiKey: 'mock-header-token',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.actionCategory).toBe('CUSTOMER_NOTIFICATION');
      expect(res.data.priority).toBe('HIGH');
      expect(res.data.workflowExecutionId).toBe('exec-mock-1');
      // Gemini yanıtında beklenmeyen sayısal riskScore alanı gelse dahi doğrulama şeması bunu kabul etmez/iletmez
      expect('riskScore' in res.data).toBe(false);
    }

    const [, fetchInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    const headers = fetchInit.headers as Record<string, string>;
    expect(headers['X-Yolnexa-Api-Key']).toBe('mock-header-token');
    expect(headers['X-Rotaguard-Api-Key']).toBe('mock-header-token');
  });

  it('n8n HTTP 500 döndürdüğünde N8N_HTTP_ERROR (502) üretir', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Internal Workflow Error', { status: 500 }))
    );

    const res = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('N8N_HTTP_ERROR');
      expect(res.statusCode).toBe(502);
    }
  });

  it('n8n geçersiz JSON döndürdüğünde N8N_INVALID_JSON (502) üretir', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>bad gateway</html>', { status: 200 }))
    );

    const res = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('N8N_INVALID_JSON');
      expect(res.statusCode).toBe(502);
    }
  });

  it('n8n eksik veya şemaya uymayan yanıt döndürdüğünde N8N_SCHEMA_MISMATCH (502) üretir', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ riskExplanation: 'Kısa' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    const res = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('N8N_SCHEMA_MISMATCH');
      expect(res.statusCode).toBe(502);
    }
  });

  it('n8n sunucusu erişilemezse N8N_UNREACHABLE (503) ve zaman aşımında N8N_TIMEOUT (503) üretir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    const unreachable = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
    });
    expect(unreachable.ok).toBe(false);
    if (!unreachable.ok) {
      expect(unreachable.code).toBe('N8N_UNREACHABLE');
      expect(unreachable.statusCode).toBe(503);
    }

    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortErr));
    const timeoutRes = await requestGeminiAnalysisViaN8n(samplePayload, {
      webhookUrl: 'http://localhost:5678/webhook/yolnexa-analyze',
      timeoutMs: 2500,
    });
    expect(timeoutRes.ok).toBe(false);
    if (!timeoutRes.ok) {
      expect(timeoutRes.code).toBe('N8N_TIMEOUT');
      expect(timeoutRes.statusCode).toBe(503);
    }
  });
});
