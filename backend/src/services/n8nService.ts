import { z } from 'zod';
import { env } from '../config/env';
import { ACTION_CATEGORIES, PRIORITY_LEVELS } from '../lib/validation';
import type { ActionCategory, PriorityLevel } from '../lib/validation';

export interface N8nHealthStatus {
  configured: boolean;
  reachable: boolean;
  webhookUrlPreview: string | null;
  checkedAt: string;
  message: string;
  latencyMs?: number;
}

export interface N8nAnalysisPayload {
  requestId: string;
  product: string;
  version: string;
  requestedAt: string;
  shipment: {
    id: string;
    shipmentCode: string;
    originCity: string;
    destinationCity: string;
    currentLocation: string;
    plannedDeparture: string;
    plannedDelivery: string;
    remainingDistanceKm: number;
    averageSpeedKmh: number;
    trafficCondition: string;
    weatherCondition: string;
    historicalRouteDelayMin: number;
    driverContinuousDrivingMin: number | null;
    status: string;
    cargoDescription: string | null;
    customerName: string | null;
    vehicle: {
      plateNumber: string;
      model: string;
      vehicleType: string;
      condition: string;
      hasBreakdown: boolean;
      breakdownDetails: string | null;
    };
    driver: {
      employeeCode: string;
      fullName: string;
      experienceYears: number;
      currentContinuousDrivingMin: number | null;
    };
  };
  deterministicAnalysis: {
    riskAnalysisId: string;
    calculationMethod: string;
    effectiveSpeedKmh: number;
    estimatedTravelMinutes: number;
    mandatoryBreakMinutes: number;
    requiredBreakCount: number;
    estimatedArrival: string;
    expectedDelayMinutes: number;
    deliveryDelayStatus: string;
    riskScore: number;
    riskCategory: string;
    primaryDelayFactor: string;
    factorBreakdown: unknown;
    rule: string;
  };
}

const n8nResponseSchema = z.object({
  riskExplanation: z.string().min(10),
  recommendedAction: z.string().min(10),
  actionCategory: z.enum(ACTION_CATEGORIES).optional().default('OPERATIONS_REVIEW'),
  priority: z.enum(PRIORITY_LEVELS).optional().default('MEDIUM'),
  modelName: z.string().optional().default('gemini-2.0-flash'),
  workflowExecutionId: z.string().optional(),
  additionalActions: z.array(z.string()).optional(),
});

export interface N8nRecommendationResult {
  riskExplanation: string;
  recommendedAction: string;
  actionCategory: ActionCategory;
  priority: PriorityLevel;
  modelName: string;
  workflowExecutionId?: string;
  additionalActions?: string[];
  rawResponse: unknown;
}

function maskUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return 'Geçersiz URL';
  }
}

export interface N8nClientOptions {
  webhookUrl?: string;
  apiKey?: string;
  healthUrl?: string;
  timeoutMs?: number;
}

export async function checkN8nHealth(options?: N8nClientOptions): Promise<N8nHealthStatus> {
  const checkedAt = new Date().toISOString();
  const webhookUrl = options?.webhookUrl ?? env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      configured: false,
      reachable: false,
      webhookUrlPreview: null,
      checkedAt,
      message:
        'N8N_WEBHOOK_URL yapılandırılmamış. Deterministik risk motoru aktif; canlı Gemini analizi için n8n bağlantısı gereklidir.',
    };
  }

  let probeUrl = options?.healthUrl ?? env.N8N_HEALTH_URL;
  if (!probeUrl) {
    try {
      const parsed = new URL(webhookUrl);
      probeUrl = `${parsed.protocol}//${parsed.host}/healthz`;
    } catch {
      return {
        configured: true,
        reachable: false,
        webhookUrlPreview: 'Geçersiz URL formatı',
        checkedAt,
        message: 'N8N_WEBHOOK_URL geçerli bir HTTP/HTTPS adresi değil.',
      };
    }
  }

  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 4000);

  try {
    const response = await fetch(probeUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    // n8n sunucusu erişilebilir yanıt döndürdüyse (2xx veya 404/401 gibi aktif HTTP yanıtı)
    if (response.ok || response.status === 401 || response.status === 404) {
      return {
        configured: true,
        reachable: true,
        webhookUrlPreview: maskUrl(webhookUrl),
        checkedAt,
        latencyMs,
        message: 'n8n otomasyon sunucusu erişilebilir ve canlı Gemini analizi için hazır.',
      };
    }

    return {
      configured: true,
      reachable: false,
      webhookUrlPreview: maskUrl(webhookUrl),
      checkedAt,
      latencyMs,
      message: `n8n sunucusu HTTP ${response.status} yanıtı döndürdü.`,
    };
  } catch {
    return {
      configured: true,
      reachable: false,
      webhookUrlPreview: maskUrl(webhookUrl),
      checkedAt,
      message:
        'n8n sunucusuna ulaşılamıyor. Yerel veya uzak n8n servisinin çalıştığından emin olun. Deterministik risk hesaplamaları kesintisiz çalışmaya devam eder.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestGeminiAnalysisViaN8n(
  payload: N8nAnalysisPayload,
  options?: N8nClientOptions
): Promise<
  | { ok: true; data: N8nRecommendationResult }
  | { ok: false; code: string; message: string; statusCode: number }
> {
  const webhookUrl = options?.webhookUrl ?? env.N8N_WEBHOOK_URL;
  const apiKey = options?.apiKey ?? env.N8N_API_KEY;
  const timeoutMs = options?.timeoutMs ?? env.N8N_TIMEOUT_MS;

  if (!webhookUrl) {
    return {
      ok: false,
      code: 'N8N_NOT_CONFIGURED',
      statusCode: 503,
      message:
        'n8n webhook adresi (N8N_WEBHOOK_URL) yapılandırılmadığı için canlı Gemini analizi çalıştırılamadı. Deterministik risk analizi başarıyla hesaplandı ve kaydedildi.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Yolnexa-Version': payload.version,
      'X-Yolnexa-Request-Id': payload.requestId,
      'X-Rotaguard-Version': payload.version,
      'X-Rotaguard-Request-Id': payload.requestId,
    };

    if (apiKey) {
      headers['X-Yolnexa-Api-Key'] = apiKey;
      headers['X-Rotaguard-Api-Key'] = apiKey;
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        ok: false,
        code: 'N8N_HTTP_ERROR',
        statusCode: 502,
        message: `n8n webhook servisi HTTP ${response.status} hatası döndürdü. Canlı Gemini önerisi üretilemedi.${errorText ? ` Detay: ${errorText.slice(0, 180)}` : ''}`,
      };
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      return {
        ok: false,
        code: 'N8N_INVALID_JSON',
        statusCode: 502,
        message: 'n8n webhook servisi geçerli bir JSON yanıtı döndürmedi.',
      };
    }

    // n8n bazen tek öğeli dizi veya { data: {...} } zarfı döndürebilir
    const unwrapped = Array.isArray(rawJson)
      ? rawJson[0]
      : rawJson && typeof rawJson === 'object' && 'data' in rawJson
        ? (rawJson as Record<string, unknown>).data
        : rawJson;

    const validated = n8nResponseSchema.safeParse(unwrapped);
    if (!validated.success) {
      return {
        ok: false,
        code: 'N8N_SCHEMA_MISMATCH',
        statusCode: 502,
        message:
          'n8n/Gemini yanıtı beklenen yapılandırılmış şemaya uymuyor (riskExplanation ve recommendedAction alanları zorunludur).',
      };
    }

    return {
      ok: true,
      data: {
        ...validated.data,
        rawResponse: rawJson,
      },
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      code: isAbort ? 'N8N_TIMEOUT' : 'N8N_UNREACHABLE',
      statusCode: 503,
      message: isAbort
        ? `n8n webhook isteği zaman aşımına uğradı (${timeoutMs} ms). Canlı Gemini yanıtı alınamadı.`
        : 'n8n otomasyon sunucusuna bağlanılamadı. Canlı Gemini analizi gerçekleştirilemedi; deterministik risk motoru sonuçları korunmaktadır.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
