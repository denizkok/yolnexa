import type {
  AIRecommendation,
  ApprovalStatus,
  DashboardOverview,
  Driver,
  FactorBreakdown,
  OperationalAlert,
  ReportSummary,
  RiskAnalysisRecord,
  RiskConfigParams,
  RiskSimulationOutput,
  Shipment,
  SystemHealth,
  Vehicle,
} from '../types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly payload?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', payload?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      'Backend API sunucusuna ulaşılamıyor. Sunucunun 3001 portunda çalıştığından emin olun.',
      0,
      'NETWORK_ERROR'
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new ApiError(`Sunucu geçersiz yanıt döndürdü (HTTP ${response.status}).`, response.status);
  }

  if (!response.ok || body.success === false) {
    const errObj = body.error as { code?: string; message?: string } | undefined;
    throw new ApiError(
      errObj?.message || `İstek başarısız oldu (HTTP ${response.status}).`,
      response.status,
      errObj?.code || 'REQUEST_FAILED',
      body
    );
  }

  return body.data as T;
}

export const api = {
  getHealth: () => requestJson<SystemHealth>('/api/health'),

  getDashboardOverview: () => requestJson<DashboardOverview>('/api/dashboard/overview'),

  getShipments: (params?: Record<string, string>) => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<Shipment[]>(`/api/shipments${suffix}`);
  },

  getShipmentDetail: (id: string) => requestJson<Shipment>(`/api/shipments/${id}`),

  getResources: () => requestJson<{ vehicles: Vehicle[]; drivers: Driver[] }>('/api/shipments/resources'),

  createVehicle: (payload: Record<string, unknown>) =>
    requestJson<Vehicle>('/api/shipments/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createDriver: (payload: Record<string, unknown>) =>
    requestJson<Driver>('/api/shipments/drivers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createShipment: (payload: Record<string, unknown>) =>
    requestJson<Shipment>('/api/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateShipment: (id: string, payload: Record<string, unknown>) =>
    requestJson<Shipment>(`/api/shipments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteShipment: (id: string) =>
    requestJson<{ deletedId: string; shipmentCode: string }>(`/api/shipments/${id}`, {
      method: 'DELETE',
    }),

  analyzeShipment: (id: string) =>
    requestJson<{
      shipment: Shipment;
      analysis: RiskAnalysisRecord;
      factorBreakdown: FactorBreakdown;
      alertsCreated: number;
    }>(`/api/shipments/${id}/analyze`, { method: 'POST' }),

  aiAnalyzeShipment: (id: string) =>
    requestJson<{
      shipment: Shipment;
      analysis: RiskAnalysisRecord;
      factorBreakdown: FactorBreakdown;
      recommendation: AIRecommendation;
    }>(`/api/shipments/${id}/ai-analyze`, { method: 'POST' }),

  getRiskConfig: () =>
    requestJson<{
      config: RiskConfigParams;
      defaults: RiskConfigParams;
      parameterDisclaimer: string;
    }>('/api/risk/config'),

  updateRiskConfig: (payload: RiskConfigParams & { recalculateAll?: boolean }) =>
    requestJson<{ config: RiskConfigParams; recalculatedCount: number }>('/api/risk/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  resetRiskConfig: () =>
    requestJson<{ config: RiskConfigParams; recalculatedCount: number }>('/api/risk/config/reset', {
      method: 'POST',
    }),

  simulateRisk: (payload: Record<string, unknown>) =>
    requestJson<RiskSimulationOutput>('/api/risk/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRiskAnalyses: (riskCategory = 'ALL') => {
    const qs = riskCategory !== 'ALL' ? `?riskCategory=${encodeURIComponent(riskCategory)}` : '';
    return requestJson<RiskAnalysisRecord[]>(`/api/risk/analyses${qs}`);
  },

  getRecommendations: (params?: Record<string, string>) => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<AIRecommendation[]>(`/api/recommendations${suffix}`);
  },

  updateRecommendationStatus: (id: string, approvalStatus: ApprovalStatus, operatorNote?: string) =>
    requestJson<AIRecommendation>(`/api/recommendations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus, operatorNote }),
    }),

  getAlerts: (params?: Record<string, string>) => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{
      alerts: OperationalAlert[];
      summary: {
        totalCount: number;
        unreviewedCount: number;
        reviewedCount: number;
        criticalUnreviewedCount: number;
      };
    }>(`/api/alerts${suffix}`);
  },

  reviewAlert: (id: string, payload: { isReviewed: boolean; reviewedBy?: string; reviewNote?: string }) =>
    requestJson<OperationalAlert>(`/api/alerts/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reviewAllAlerts: (reviewedBy?: string) =>
    requestJson<{ updatedCount: number }>('/api/alerts/review-all', {
      method: 'PATCH',
      body: JSON.stringify({ reviewedBy }),
    }),

  getReportSummary: (params?: Record<string, string>) => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<ReportSummary>(`/api/reports/summary${suffix}`);
  },

  getCsvExportUrl: (params?: Record<string, string>) => {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return `/api/reports/export.csv${suffix}`;
  },

  resetDemoData: (includeUserRecords: boolean) =>
    requestJson<{
      shipmentsCreated: number;
      userShipmentsPreserved: number;
      deletedUserRecords: boolean;
    }>('/api/demo/reset', {
      method: 'POST',
      body: JSON.stringify({ includeUserRecords }),
    }),
};
