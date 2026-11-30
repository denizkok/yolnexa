import { z } from 'zod';

export const TRAFFIC_CONDITIONS = ['LOW', 'MODERATE', 'HEAVY', 'SEVERE'] as const;
export const WEATHER_CONDITIONS = ['CLEAR', 'RAIN', 'FOG', 'STORM', 'SNOW'] as const;
export const VEHICLE_CONDITIONS = ['NORMAL', 'WARNING', 'BREAKDOWN'] as const;
export const VEHICLE_TYPES = ['TIR', 'KAMYON', 'FRIGORIFIK', 'PANELVAN'] as const;
export const SHIPMENT_STATUSES = [
  'PLANNED',
  'IN_TRANSIT',
  'AT_RISK',
  'DELAYED',
  'DELIVERED',
  'CANCELLED',
] as const;
export const RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const APPROVAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'IMPLEMENTED'] as const;
export const ACTION_CATEGORIES = [
  'ALTERNATIVE_ROUTE',
  'CUSTOMER_NOTIFICATION',
  'TECHNICAL_INSPECTION',
  'OPERATIONS_REVIEW',
  'DISPATCH_SUPPORT',
] as const;
export const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export type TrafficCondition = (typeof TRAFFIC_CONDITIONS)[number];
export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];
export type VehicleCondition = (typeof VEHICLE_CONDITIONS)[number];
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
export type RiskLevel = (typeof RISK_LEVELS)[number];
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
export type ActionCategory = (typeof ACTION_CATEGORIES)[number];
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

const nullableDrivingMinutesSchema = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : val === null ? null : val),
  z.coerce
    .number()
    .int('Kesintisiz sürüş süresi tam sayı (dakika) olmalıdır.')
    .min(0, 'Kesintisiz sürüş süresi negatif olamaz.')
    .max(900, 'Kesintisiz sürüş süresi 900 dakikayı aşamaz.')
    .nullable()
    .optional()
);

export const createShipmentSchema = z.object({
  shipmentCode: z
    .string()
    .trim()
    .min(3, 'Sevkiyat kodu en az 3 karakter olmalıdır.')
    .max(32)
    .optional(),
  originCity: z.string().trim().min(2, 'Çıkış şehri zorunludur.').max(64),
  originLat: z.coerce.number().min(35).max(43),
  originLng: z.coerce.number().min(25).max(46),
  destinationCity: z.string().trim().min(2, 'Varış şehri zorunludur.').max(64),
  destinationLat: z.coerce.number().min(35).max(43),
  destinationLng: z.coerce.number().min(25).max(46),
  currentLocation: z.string().trim().min(2, 'Güncel konum bilgisi zorunludur.').max(120),
  currentLat: z.coerce.number().min(35).max(43),
  currentLng: z.coerce.number().min(25).max(46),
  plannedDeparture: z.coerce.date(),
  plannedDelivery: z.coerce.date(),
  remainingDistanceKm: z.coerce.number().min(0).max(5000),
  averageSpeedKmh: z.coerce.number().min(10, 'Ortalama hız en az 10 km/s olmalıdır.').max(140),
  trafficCondition: z.enum(TRAFFIC_CONDITIONS),
  weatherCondition: z.enum(WEATHER_CONDITIONS),
  historicalRouteDelayMin: z.coerce.number().int().min(0).max(600).default(0),
  driverContinuousDrivingMin: nullableDrivingMinutesSchema,
  status: z.enum(SHIPMENT_STATUSES).optional(),
  vehicleId: z.string().min(1, 'Araç seçimi zorunludur.'),
  driverId: z.string().min(1, 'Sürücü seçimi zorunludur.'),
  vehicleHasBreakdown: z.boolean().optional(),
  vehicleCondition: z.enum(VEHICLE_CONDITIONS).optional(),
  vehicleBreakdownDetails: z.string().trim().max(240).optional().nullable(),
  cargoDescription: z.string().trim().max(200).optional().nullable(),
  customerName: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const updateShipmentSchema = createShipmentSchema.partial();

export const createVehicleSchema = z.object({
  plateNumber: z.string().trim().min(5).max(20),
  model: z.string().trim().min(2).max(80),
  vehicleType: z.enum(VEHICLE_TYPES).default('TIR'),
  capacityTons: z.coerce.number().min(1).max(60).default(24),
  condition: z.enum(VEHICLE_CONDITIONS).default('NORMAL'),
  hasBreakdown: z.boolean().default(false),
  breakdownDetails: z.string().trim().max(240).optional().nullable(),
});

export const createDriverSchema = z.object({
  employeeCode: z.string().trim().min(3).max(24),
  fullName: z.string().trim().min(3).max(80),
  phone: z.string().trim().min(7).max(24),
  licenseClass: z.string().trim().min(1).max(10).default('CE'),
  experienceYears: z.coerce.number().int().min(0).max(50).default(5),
  currentContinuousDrivingMin: nullableDrivingMinutesSchema,
});

export const riskSimulationSchema = z.object({
  remainingDistanceKm: z.coerce.number().min(0).max(5000),
  averageSpeedKmh: z.coerce.number().min(10).max(140),
  trafficCondition: z.enum(TRAFFIC_CONDITIONS),
  weatherCondition: z.enum(WEATHER_CONDITIONS),
  vehicleHasBreakdown: z.boolean().default(false),
  vehicleCondition: z.enum(VEHICLE_CONDITIONS).default('NORMAL'),
  plannedDeparture: z.coerce.date().optional(),
  plannedDelivery: z.coerce.date(),
  historicalRouteDelayMin: z.coerce.number().int().min(0).max(600).default(0),
  driverContinuousDrivingMin: nullableDrivingMinutesSchema,
});

export const updateRiskConfigSchema = z
  .object({
    lowRiskMax: z.coerce.number().int().min(10).max(49),
    mediumRiskMax: z.coerce.number().int().min(40).max(89),
    weightDelay: z.coerce.number().min(0.05).max(0.7),
    weightTraffic: z.coerce.number().min(0.05).max(0.5),
    weightWeather: z.coerce.number().min(0.05).max(0.5),
    weightBreakdown: z.coerce.number().min(0.05).max(0.5),
    weightHistorical: z.coerce.number().min(0.02).max(0.4),
  })
  .refine((data) => data.lowRiskMax < data.mediumRiskMax, {
    message: 'Düşük risk üst sınırı, orta risk üst sınırından küçük olmalıdır.',
    path: ['lowRiskMax'],
  });

export const reviewAlertSchema = z.object({
  isReviewed: z.boolean().default(true),
  reviewedBy: z.string().trim().max(80).optional(),
  reviewNote: z.string().trim().max(300).optional(),
});

export const updateRecommendationSchema = z.object({
  approvalStatus: z.enum(APPROVAL_STATUSES),
  operatorNote: z.string().trim().max(400).optional(),
});
