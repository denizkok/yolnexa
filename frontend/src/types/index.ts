export type TrafficCondition = 'LOW' | 'MODERATE' | 'HEAVY' | 'SEVERE';
export type WeatherCondition = 'CLEAR' | 'RAIN' | 'FOG' | 'STORM' | 'SNOW';
export type VehicleCondition = 'NORMAL' | 'WARNING' | 'BREAKDOWN';
export type VehicleType = 'TIR' | 'KAMYON' | 'FRIGORIFIK' | 'PANELVAN';
export type ShipmentStatus =
  | 'PLANNED'
  | 'IN_TRANSIT'
  | 'AT_RISK'
  | 'DELAYED'
  | 'DELIVERED'
  | 'CANCELLED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type AlertType =
  | 'HIGH_DELAY_RISK'
  | 'VEHICLE_BREAKDOWN'
  | 'SEVERE_WEATHER'
  | 'DEADLINE_APPROACHING'
  | 'CRITICAL_SHIPMENT';
export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'IMPLEMENTED';
export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ActionCategory =
  | 'ALTERNATIVE_ROUTE'
  | 'CUSTOMER_NOTIFICATION'
  | 'TECHNICAL_INSPECTION'
  | 'OPERATIONS_REVIEW'
  | 'DISPATCH_SUPPORT';

export type PageKey =
  | 'overview'
  | 'shipments'
  | 'risk-analysis'
  | 'recommendations'
  | 'live-map'
  | 'reports'
  | 'alerts';

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  vehicleType: VehicleType;
  capacityTons: number;
  condition: VehicleCondition;
  hasBreakdown: boolean;
  breakdownDetails: string | null;
  isSimulated: boolean;
}

export type DeliveryDelayStatus = 'ON_TIME' | 'MINOR_DELAY' | 'DELAYED';
export type DrivingDataStatus =
  | 'EXPLICIT'
  | 'ESTIMATED_FROM_DEPARTURE'
  | 'NOT_STARTED'
  | 'MISSING_UNREPORTED';

export interface DriverBreakAssessment {
  ruleApplied: boolean;
  dataStatus: DrivingDataStatus;
  reportedContinuousDrivingMin: number | null;
  effectiveContinuousDrivingMin: number;
  thresholdMinutes: number;
  breakDurationMinutes: number;
  immediateBreakRequired: boolean;
  overtimeMinutes: number;
  requiredBreakCount: number;
  mandatoryBreakMinutes: number;
  complianceRiskPoints: number;
  summary: string;
}

export interface Driver {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  licenseClass: string;
  experienceYears: number;
  currentContinuousDrivingMin?: number | null;
  isSimulated: boolean;
}

export interface FactorBreakdown {
  engineVersion?: string;
  subScores: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  weightedPoints: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  synergyBonus: number;
  breakCompliancePoints?: number;
  speedMultipliers: {
    traffic: number;
    weather: number;
    vehicle: number;
  };
  timeComponents: {
    drivingMinutes: number;
    mandatoryBreakMinutes?: number;
    repairBufferMinutes: number;
    historicalBufferMinutes: number;
  };
  driverBreak?: DriverBreakAssessment;
  deliveryDelayStatus?: DeliveryDelayStatus;
  thresholdsUsed: {
    lowRiskMax: number;
    mediumRiskMax: number;
  };
  weightsUsed: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  notes: string[];
}

export interface RiskAnalysisRecord {
  id: string;
  shipmentId: string;
  calculatedAt: string;
  remainingDistanceKm: number;
  averageSpeedKmh: number;
  effectiveSpeedKmh: number;
  trafficCondition: TrafficCondition;
  weatherCondition: WeatherCondition;
  vehicleHasBreakdown: boolean;
  historicalRouteDelayMin: number;
  driverContinuousDrivingMin?: number | null;
  mandatoryBreakMinutes?: number;
  requiredBreakCount?: number;
  estimatedTravelMinutes: number;
  estimatedArrival: string;
  expectedDelayMinutes: number;
  riskScore: number;
  riskCategory: RiskLevel;
  primaryDelayFactor: string;
  factorBreakdownJson: string;
  calculationMethod: string;
  isSimulated: boolean;
  shipment?: {
    id: string;
    shipmentCode: string;
    originCity: string;
    destinationCity: string;
    status: ShipmentStatus;
    isSimulated: boolean;
  };
}

export interface OperationalAlert {
  id: string;
  shipmentId: string;
  alertType: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  isReviewed: boolean;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  isSimulated: boolean;
  createdAt: string;
  shipment?: {
    id: string;
    shipmentCode: string;
    originCity: string;
    destinationCity: string;
    riskScore: number;
    riskLevel: RiskLevel;
    status?: ShipmentStatus;
    isSimulated?: boolean;
  };
}

export interface AIRecommendation {
  id: string;
  shipmentId: string;
  riskAnalysisId: string | null;
  riskExplanation: string;
  recommendedAction: string;
  actionCategory: ActionCategory;
  priority: PriorityLevel;
  requiresHumanApproval: boolean;
  approvalStatus: ApprovalStatus;
  operatorNote: string | null;
  reviewedAt: string | null;
  source: 'N8N_GEMINI' | 'SIMULATED_DEMO';
  modelName: string | null;
  workflowExecutionId: string | null;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
  shipment?: {
    id: string;
    shipmentCode: string;
    originCity: string;
    destinationCity: string;
    riskScore: number;
    riskLevel: RiskLevel;
    expectedDelayMinutes?: number;
    status?: ShipmentStatus;
    isSimulated?: boolean;
  };
}

export interface Shipment {
  id: string;
  shipmentCode: string;
  originCity: string;
  originLat: number;
  originLng: number;
  destinationCity: string;
  destinationLat: number;
  destinationLng: number;
  currentLocation: string;
  currentLat: number;
  currentLng: number;
  plannedDeparture: string;
  plannedDelivery: string;
  estimatedArrival: string;
  remainingDistanceKm: number;
  averageSpeedKmh: number;
  trafficCondition: TrafficCondition;
  weatherCondition: WeatherCondition;
  historicalRouteDelayMin: number;
  driverContinuousDrivingMin?: number | null;
  status: ShipmentStatus;
  expectedDelayMinutes: number;
  riskScore: number;
  riskLevel: RiskLevel;
  primaryDelayFactor: string;
  cargoDescription: string | null;
  customerName: string | null;
  notes: string | null;
  isSimulated: boolean;
  vehicleId: string;
  driverId: string;
  createdAt: string;
  updatedAt: string;
  vehicle: Vehicle;
  driver: Driver;
  _count?: {
    alerts: number;
    recommendations: number;
    riskAnalyses: number;
  };
  riskAnalyses?: RiskAnalysisRecord[];
  alerts?: OperationalAlert[];
  recommendations?: AIRecommendation[];
}

export interface N8nHealthStatus {
  configured: boolean;
  reachable: boolean;
  webhookUrlPreview: string | null;
  checkedAt: string;
  message: string;
  latencyMs?: number;
}

export interface SystemHealth {
  status: string;
  product: string;
  version: string;
  timestamp: string;
  database: {
    connected: boolean;
    provider: string;
    latencyMs: number;
  };
  n8n: N8nHealthStatus;
  counts: {
    shipments: number;
    simulatedShipments: number;
    userShipments: number;
    unreviewedAlerts: number;
    recommendations: number;
  };
}

export interface DashboardOverview {
  kpis: {
    totalShipments: number;
    activeShipmentsCount: number;
    onTimeDeliveryRate: number;
    highRiskShipmentsCount: number;
    delayedShipmentsCount: number;
    averageEstimatedDelayMin: number;
    unreviewedAlertsCount: number;
    simulatedShipmentsCount: number;
    userShipmentsCount: number;
  };
  riskDistribution: Array<{ level: RiskLevel; label: string; count: number }>;
  delayCauses: Array<{ code: string; label: string; count: number }>;
  performanceByStatus: Array<{
    status: ShipmentStatus;
    label: string;
    count: number;
    avgRiskScore: number;
    avgDelayMinutes: number;
  }>;
  topRiskShipments: Array<{
    id: string;
    shipmentCode: string;
    originCity: string;
    destinationCity: string;
    riskScore: number;
    riskLevel: RiskLevel;
    expectedDelayMinutes: number;
    status: ShipmentStatus;
    primaryDelayFactor: string;
    isSimulated: boolean;
  }>;
  recentAlerts: OperationalAlert[];
  recentRecommendations: AIRecommendation[];
  n8nStatus: N8nHealthStatus;
}

export interface RiskConfigParams {
  lowRiskMax: number;
  mediumRiskMax: number;
  weightDelay: number;
  weightTraffic: number;
  weightWeather: number;
  weightBreakdown: number;
  weightHistorical: number;
}

export interface RiskSimulationOutput {
  calculationMethod: string;
  effectiveSpeedKmh: number;
  estimatedTravelMinutes: number;
  estimatedArrival: string;
  expectedDelayMinutes: number;
  deliveryDelayStatus: DeliveryDelayStatus;
  mandatoryBreakMinutes: number;
  requiredBreakCount: number;
  driverBreak: DriverBreakAssessment;
  riskScore: number;
  riskCategory: RiskLevel;
  primaryDelayFactor: string;
  suggestedStatus: ShipmentStatus;
  factorBreakdown: FactorBreakdown;
}

export interface ReportSummary {
  summary: {
    totalShipments: number;
    delayedShipmentCount: number;
    onTimeShipmentCount: number;
    onTimeDeliveryRatio: number;
    averageDelayMinutes: number;
    averageRiskScore: number;
    simulatedCount: number;
    userCount: number;
  };
  riskDistribution: Array<{ level: RiskLevel; label: string; count: number }>;
  delayCauseDistribution: Array<{
    code: string;
    label: string;
    count: number;
    avgDelayMinutes: number;
  }>;
  performanceTrends: Array<{
    shipmentCode: string;
    route: string;
    plannedDelivery: string;
    riskScore: number;
    expectedDelayMinutes: number;
    status: ShipmentStatus;
    riskLevel: RiskLevel;
    isSimulated: boolean;
  }>;
  shipments: Shipment[];
}
