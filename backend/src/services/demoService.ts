import { prisma } from '../lib/prisma';
import {
  calculateDeterministicRisk,
  getRiskConfig,
  RISK_ENGINE_VERSION,
} from './riskEngine';
import { syncOperationalAlerts } from './alertService';
import type {
  ActionCategory,
  PriorityLevel,
  ShipmentStatus,
  TrafficCondition,
  VehicleCondition,
  WeatherCondition,
} from '../lib/validation';

interface DemoShipmentSeed {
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
  departureOffsetHours: number;
  deliveryOffsetHours: number;
  remainingDistanceKm: number;
  averageSpeedKmh: number;
  trafficCondition: TrafficCondition;
  weatherCondition: WeatherCondition;
  historicalRouteDelayMin: number;
  status: ShipmentStatus;
  cargoDescription: string;
  customerName: string;
  notes: string;
  vehicle: {
    plateNumber: string;
    model: string;
    vehicleType: 'TIR' | 'KAMYON' | 'FRIGORIFIK' | 'PANELVAN';
    capacityTons: number;
    condition: VehicleCondition;
    hasBreakdown: boolean;
    breakdownDetails?: string;
  };
  driver: {
    employeeCode: string;
    fullName: string;
    phone: string;
    licenseClass: string;
    experienceYears: number;
  };
  demoRecommendation?: {
    riskExplanation: string;
    recommendedAction: string;
    actionCategory: ActionCategory;
    priority: PriorityLevel;
    approvalStatus?: 'PENDING' | 'APPROVED';
  };
}

const DEMO_SHIPMENTS: DemoShipmentSeed[] = [
  {
    shipmentCode: 'RG-2026-1001',
    originCity: 'İstanbul',
    originLat: 41.0082,
    originLng: 28.9784,
    destinationCity: 'Ankara',
    destinationLat: 39.9334,
    destinationLng: 32.8597,
    currentLocation: 'Bolu Otoyolu — Gerede Geçişi (Simülasyon)',
    currentLat: 40.7992,
    currentLng: 32.1981,
    departureOffsetHours: -4.5,
    deliveryOffsetHours: 3.5,
    remainingDistanceKm: 155,
    averageSpeedKmh: 84,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 10,
    status: 'IN_TRANSIT',
    cargoDescription: 'Endüstriyel Otomasyon Panoları — 18 Palet',
    customerName: 'Anadolu Makina A.Ş.',
    notes: 'Standart zamanında ilerleyen koridor sevkiyatı.',
    vehicle: {
      plateNumber: '34 RGA 101',
      model: 'Mercedes-Benz Actros 1848',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-101',
      fullName: 'Ahmet Yılmaz',
      phone: '+90 532 410 1001',
      licenseClass: 'CE',
      experienceYears: 11,
    },
  },
  {
    shipmentCode: 'RG-2026-1002',
    originCity: 'İstanbul',
    originLat: 41.0082,
    originLng: 28.9784,
    destinationCity: 'Bursa',
    destinationLat: 40.1885,
    destinationLng: 29.061,
    currentLocation: 'Gebze — Osmangazi Köprüsü Kuzey Yaklaşımı (Simülasyon)',
    currentLat: 40.7689,
    currentLng: 29.4307,
    departureOffsetHours: -2,
    deliveryOffsetHours: 1.5,
    remainingDistanceKm: 122,
    averageSpeedKmh: 72,
    trafficCondition: 'HEAVY',
    weatherCondition: 'RAIN',
    historicalRouteDelayMin: 35,
    status: 'AT_RISK',
    cargoDescription: 'Otomotiv Yedek Parça — Just-In-Time Hat Besleme',
    customerName: 'Marmara Otomotiv Yan Sanayi',
    notes: 'Körfez geçişinde yoğun akşam trafiği ve sağanak yağış kaynaklı yavaşlama.',
    vehicle: {
      plateNumber: '34 RGA 102',
      model: 'Ford F-MAX 500',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-102',
      fullName: 'Mehmet Demir',
      phone: '+90 533 410 1002',
      licenseClass: 'CE',
      experienceYears: 8,
    },
  },
  {
    shipmentCode: 'RG-2026-1003',
    originCity: 'Ankara',
    originLat: 39.9334,
    originLng: 32.8597,
    destinationCity: 'İzmir',
    destinationLat: 38.4237,
    destinationLng: 27.1428,
    currentLocation: 'Afyonkarahisar — Uşak Devlet Yolu (Simülasyon)',
    currentLat: 38.7569,
    currentLng: 30.5387,
    departureOffsetHours: -3.5,
    deliveryOffsetHours: 5.5,
    remainingDistanceKm: 320,
    averageSpeedKmh: 82,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 12,
    status: 'IN_TRANSIT',
    cargoDescription: 'Medikal Sarf Malzemesi ve Laboratuvar Ekipmanı',
    customerName: 'Ege Sağlık Dağıtım Ltd.',
    notes: 'Düşük riskli normal teslimat senaryosu.',
    vehicle: {
      plateNumber: '06 RGA 103',
      model: 'Scania R450',
      vehicleType: 'FRIGORIFIK',
      capacityTons: 20,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-103',
      fullName: 'Mustafa Kaya',
      phone: '+90 535 410 1003',
      licenseClass: 'CE',
      experienceYears: 14,
    },
  },
  {
    shipmentCode: 'RG-2026-1004',
    originCity: 'Konya',
    originLat: 37.8746,
    originLng: 32.4932,
    destinationCity: 'Antalya',
    destinationLat: 36.8969,
    destinationLng: 30.7133,
    currentLocation: 'Alacabel Geçidi — Seydişehir / Akseki Hattı (Simülasyon)',
    currentLat: 37.1476,
    currentLng: 31.8384,
    departureOffsetHours: -3,
    deliveryOffsetHours: 2.2,
    remainingDistanceKm: 188,
    averageSpeedKmh: 66,
    trafficCondition: 'MODERATE',
    weatherCondition: 'SNOW',
    historicalRouteDelayMin: 45,
    status: 'DELAYED',
    cargoDescription: 'Soğuk Zincir Gıda Ürünleri — +4°C Kontrollü',
    customerName: 'Akdeniz Tedarik ve Otelcilik A.Ş.',
    notes: 'Toros geçidinde yoğun kar yağışı ve zincir kontrol noktası beklentisi.',
    vehicle: {
      plateNumber: '42 RGA 104',
      model: 'Volvo FH 460',
      vehicleType: 'FRIGORIFIK',
      capacityTons: 22,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-104',
      fullName: 'Hasan Çelik',
      phone: '+90 536 410 1004',
      licenseClass: 'CE',
      experienceYears: 12,
    },
    demoRecommendation: {
      riskExplanation:
        'Alacabel Geçidi üzerindeki yoğun kar yağışı etkin seyir hızını %35 oranında düşürmüş ve 45 dakikalık tarihsel koridor gecikmesiyle birleşerek planlanan teslimat saatini aşmıştır.',
      recommendedAction:
        'Alternatif Isparta–Burdur güzergâhının karayolları yol durumuyla teyit edilmesi, soğuk zincir yakıt rezervinin doğrulanması ve alıcı depoya tahmini yeni varış saatinin bildirilmesi önerilir.',
      actionCategory: 'ALTERNATIVE_ROUTE',
      priority: 'HIGH',
    },
  },
  {
    shipmentCode: 'RG-2026-1005',
    originCity: 'Gaziantep',
    originLat: 37.0662,
    originLng: 37.3833,
    destinationCity: 'Adana',
    destinationLat: 37.0,
    destinationLng: 35.3213,
    currentLocation: 'Nurdağı — Bahçe Otoyol Servis Alanı (Simülasyon)',
    currentLat: 37.1766,
    currentLng: 36.7376,
    departureOffsetHours: -2.5,
    deliveryOffsetHours: 2,
    remainingDistanceKm: 138,
    averageSpeedKmh: 76,
    trafficCondition: 'MODERATE',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 20,
    status: 'DELAYED',
    cargoDescription: 'Tekstil Dokuma İpliği ve İhracat Kolileri',
    customerName: 'Çukurova Liman Lojistik A.Ş.',
    notes: 'Araç hararet sensörü kritik seviyeye ulaştı; yol kenarı teknik kontrol bekleniyor.',
    vehicle: {
      plateNumber: '27 RGA 105',
      model: 'MAN TGX 18.470',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'BREAKDOWN',
      hasBreakdown: true,
      breakdownDetails: 'Radyatör soğutma suyu basınç kaybı ve motor hararet uyarısı',
    },
    driver: {
      employeeCode: 'SRC-105',
      fullName: 'İbrahim Şahin',
      phone: '+90 537 410 1005',
      licenseClass: 'CE',
      experienceYears: 9,
    },
    demoRecommendation: {
      riskExplanation:
        'Araçta bildirilen radyatör basınç kaybı nedeniyle deterministik hesaplama motoru 150 dakikalık teknik müdahale tamponu eklemiş ve sevkiyat yüksek risk kategorisine geçmiştir.',
      recommendedAction:
        'Gaziantep veya Osmaniye mobil teknik servisinin derhal yönlendirilmesi, yükün liman cut-off saati riskine karşı yedek çekici (aktarma) planının operasyon ekibince onaylanması önerilir.',
      actionCategory: 'TECHNICAL_INSPECTION',
      priority: 'CRITICAL',
    },
  },
  {
    shipmentCode: 'RG-2026-1006',
    originCity: 'Bursa',
    originLat: 40.1885,
    originLng: 29.061,
    destinationCity: 'İzmir',
    destinationLat: 38.4237,
    destinationLng: 27.1428,
    currentLocation: 'İzmir Kemalpaşa Lojistik Merkezi (Teslim Edildi — Simülasyon)',
    currentLat: 38.4265,
    currentLng: 27.4172,
    departureOffsetHours: -7,
    deliveryOffsetHours: -1.5,
    remainingDistanceKm: 0,
    averageSpeedKmh: 85,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 15,
    status: 'DELIVERED',
    cargoDescription: 'Beyaz Eşya Komponentleri — 22 Palet',
    customerName: 'Ege Endüstri Dağıtım',
    notes: 'Planlanan teslimat penceresinde sorunsuz tamamlandı.',
    vehicle: {
      plateNumber: '16 RGA 106',
      model: 'DAF XF 480',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-106',
      fullName: 'Hüseyin Yıldız',
      phone: '+90 538 410 1006',
      licenseClass: 'CE',
      experienceYears: 15,
    },
  },
  {
    shipmentCode: 'RG-2026-1007',
    originCity: 'Eskişehir',
    originLat: 39.7767,
    originLng: 30.5206,
    destinationCity: 'İstanbul',
    destinationLat: 41.0082,
    destinationLng: 28.9784,
    currentLocation: 'Sakarya — Pamukova / Mekece Hattı (Simülasyon)',
    currentLat: 40.5067,
    currentLng: 30.1656,
    departureOffsetHours: -3.5,
    deliveryOffsetHours: 1.8,
    remainingDistanceKm: 195,
    averageSpeedKmh: 70,
    trafficCondition: 'SEVERE',
    weatherCondition: 'STORM',
    historicalRouteDelayMin: 65,
    status: 'DELAYED',
    cargoDescription: 'Havacılık Kompozit Yedek Parçaları — Yüksek Öncelik',
    customerName: 'Sabiha Gökçen Kargo Terminali',
    notes: 'Çoklu risk senaryosu: şiddetli fırtına + kilitli trafik + araç teknik uyarısı + tarihsel darboğaz.',
    vehicle: {
      plateNumber: '26 RGA 107',
      model: 'Iveco S-Way 490',
      vehicleType: 'KAMYON',
      capacityTons: 15,
      condition: 'WARNING',
      hasBreakdown: false,
      breakdownDetails: 'ABS sensörü aralıklı ikaz lambası',
    },
    driver: {
      employeeCode: 'SRC-107',
      fullName: 'Ali Öztürk',
      phone: '+90 539 410 1007',
      licenseClass: 'CE',
      experienceYears: 7,
    },
    demoRecommendation: {
      riskExplanation:
        'Aynı anda etkili olan kilitli trafik, şiddetli fırtına, ABS sensör uyarısı ve 65 dakikalık tarihsel rota gecikmesi bileşik risk puanını kritik seviyeye taşımıştır.',
      recommendedAction:
        'Sevkiyatın operasyon vardiya amiri tarafından öncelikli izlemeye alınması, alıcı hava kargo terminaline gecikme bilgilendirmesi yapılması ve ilk güvenli tesiste fren/ABS kontrolü uygulanması önerilir.',
      actionCategory: 'OPERATIONS_REVIEW',
      priority: 'CRITICAL',
    },
  },
  {
    shipmentCode: 'RG-2026-1008',
    originCity: 'İzmir',
    originLat: 38.4237,
    originLng: 27.1428,
    destinationCity: 'Antalya',
    destinationLat: 36.8969,
    destinationLng: 30.7133,
    currentLocation: 'Denizli Çevre Yolu Doğu Çıkışı (Simülasyon)',
    currentLat: 37.7765,
    currentLng: 29.0864,
    departureOffsetHours: -3.2,
    deliveryOffsetHours: 3.4,
    remainingDistanceKm: 225,
    averageSpeedKmh: 78,
    trafficCondition: 'HEAVY',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 30,
    status: 'AT_RISK',
    cargoDescription: 'Perakende Zinciri Sezonluk Dağıtım Yükü',
    customerName: 'Güney Perakende Lojistik',
    notes: 'Denizli çevre yolundaki bakım çalışması sebebiyle trafik yoğunluğu yüksek.',
    vehicle: {
      plateNumber: '35 RGA 108',
      model: 'Mercedes-Benz Actros 1845',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-108',
      fullName: 'Ömer Aydın',
      phone: '+90 541 410 1008',
      licenseClass: 'CE',
      experienceYears: 10,
    },
  },
  {
    shipmentCode: 'RG-2026-1009',
    originCity: 'Ankara',
    originLat: 39.9334,
    originLng: 32.8597,
    destinationCity: 'Gaziantep',
    destinationLat: 37.0662,
    destinationLng: 37.3833,
    currentLocation: 'Pozantı — Tarsus Otoyolu Güney Yönü (Simülasyon)',
    currentLat: 37.4244,
    currentLng: 34.8726,
    departureOffsetHours: -9,
    deliveryOffsetHours: -1.5,
    remainingDistanceKm: 245,
    averageSpeedKmh: 74,
    trafficCondition: 'HEAVY',
    weatherCondition: 'FOG',
    historicalRouteDelayMin: 40,
    status: 'DELAYED',
    cargoDescription: 'Tarım Makinesi Şanzıman ve Yedek Parça Sevkiyatı',
    customerName: 'Güneydoğu Tarım A.Ş.',
    notes: 'Planlanan teslimat saati halihazırda aşılmış geciken sevkiyat senaryosu.',
    vehicle: {
      plateNumber: '06 RGA 109',
      model: 'Renault Trucks T480',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-109',
      fullName: 'Yusuf Arslan',
      phone: '+90 542 410 1009',
      licenseClass: 'CE',
      experienceYears: 13,
    },
    demoRecommendation: {
      riskExplanation:
        'Planlanan teslimat saati 90 dakika önce aşılmış olup kalan 245 km mesafe üzerindeki yoğun sis ve trafik nedeniyle toplam gecikme süresi artmaktadır.',
      recommendedAction:
        'Müşteri temsilcisi aracılığıyla revize teslimat penceresinin paylaşılması ve boşaltma randevusunun gece vardiyasına yeniden planlanması önerilir.',
      actionCategory: 'CUSTOMER_NOTIFICATION',
      priority: 'HIGH',
      approvalStatus: 'APPROVED',
    },
  },
  {
    shipmentCode: 'RG-2026-1010',
    originCity: 'Kocaeli',
    originLat: 40.7654,
    originLng: 29.9408,
    destinationCity: 'Eskişehir',
    destinationLat: 39.7767,
    destinationLng: 30.5206,
    currentLocation: 'Bilecik — Bozüyük Dağ Yolu (Simülasyon)',
    currentLat: 39.9078,
    currentLng: 30.0367,
    departureOffsetHours: -2.2,
    deliveryOffsetHours: 1.5,
    remainingDistanceKm: 74,
    averageSpeedKmh: 68,
    trafficCondition: 'MODERATE',
    weatherCondition: 'FOG',
    historicalRouteDelayMin: 25,
    status: 'IN_TRANSIT',
    cargoDescription: 'Kimyasal Hammadde — ADR Standartlı Varil',
    customerName: 'Eskişehir Seramik Sanayi',
    notes: 'Bozüyük yükseltisinde yoğun görüş kısıtlılığı (sis) nedeniyle temkinli sürüş.',
    vehicle: {
      plateNumber: '41 RGA 110',
      model: 'Volvo FH 500',
      vehicleType: 'KAMYON',
      capacityTons: 18,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-110',
      fullName: 'Emre Koç',
      phone: '+90 543 410 1010',
      licenseClass: 'CE',
      experienceYears: 6,
    },
  },
  {
    shipmentCode: 'RG-2026-1011',
    originCity: 'Antalya',
    originLat: 36.8969,
    originLng: 30.7133,
    destinationCity: 'Konya',
    destinationLat: 37.8746,
    destinationLng: 32.4932,
    currentLocation: 'Manavgat — Akseki Kavşağı Kuzey Rampa (Simülasyon)',
    currentLat: 36.9822,
    currentLng: 31.5844,
    departureOffsetHours: -1.8,
    deliveryOffsetHours: 2.8,
    remainingDistanceKm: 205,
    averageSpeedKmh: 72,
    trafficCondition: 'LOW',
    weatherCondition: 'RAIN',
    historicalRouteDelayMin: 25,
    status: 'DELAYED',
    cargoDescription: 'Taze Yaş Sebze ve Meyve — Hal Sevkiyatı',
    customerName: 'İç Anadolu Gıda Toptan',
    notes: 'Sağ arka aks hava körüğü arızası bildirildi; mobil bakım ekibi yönlendirme bekliyor.',
    vehicle: {
      plateNumber: '07 RGA 111',
      model: 'Scania S500',
      vehicleType: 'FRIGORIFIK',
      capacityTons: 22,
      condition: 'BREAKDOWN',
      hasBreakdown: true,
      breakdownDetails: 'Sağ arka aks fren hava körüğü basınç kaçağı',
    },
    driver: {
      employeeCode: 'SRC-111',
      fullName: 'Murat Kurt',
      phone: '+90 544 410 1011',
      licenseClass: 'CE',
      experienceYears: 10,
    },
  },
  {
    shipmentCode: 'RG-2026-1012',
    originCity: 'İstanbul',
    originLat: 41.0082,
    originLng: 28.9784,
    destinationCity: 'Gaziantep',
    destinationLat: 37.0662,
    destinationLng: 37.3833,
    currentLocation: 'Aksaray — Ulukışla Otoyolu (Simülasyon)',
    currentLat: 38.0372,
    currentLng: 34.1292,
    departureOffsetHours: -8,
    deliveryOffsetHours: 4.5,
    remainingDistanceKm: 390,
    averageSpeedKmh: 78,
    trafficCondition: 'HEAVY',
    weatherCondition: 'SNOW',
    historicalRouteDelayMin: 55,
    status: 'DELAYED',
    cargoDescription: 'E-Ticaret Ana Depo Konsolidasyon Yükü',
    customerName: 'Anadolu Hızlı Dağıtım A.Ş.',
    notes: 'İç Anadolu güney geçişinde kar yağışı ve ağır vasıta yoğunluğu eşzamanlı etkili.',
    vehicle: {
      plateNumber: '34 RGA 112',
      model: 'Mercedes-Benz Actros 1851',
      vehicleType: 'TIR',
      capacityTons: 26,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-112',
      fullName: 'Serkan Özkan',
      phone: '+90 545 410 1012',
      licenseClass: 'CE',
      experienceYears: 12,
    },
  },
  {
    shipmentCode: 'RG-2026-1013',
    originCity: 'İzmir',
    originLat: 38.4237,
    originLng: 27.1428,
    destinationCity: 'Bursa',
    destinationLat: 40.1885,
    destinationLng: 29.061,
    currentLocation: 'Balıkesir — Susurluk Otoyolu (Simülasyon)',
    currentLat: 39.9136,
    currentLng: 28.1578,
    departureOffsetHours: -2.4,
    deliveryOffsetHours: 2.2,
    remainingDistanceKm: 112,
    averageSpeedKmh: 86,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 8,
    status: 'IN_TRANSIT',
    cargoDescription: 'Ambalaj ve Oluklu Mukavva Sevkiyatı',
    customerName: 'Bursa Gıda Paketleme Ltd.',
    notes: 'Otoyol akışı açık; planlanan süreden önce varış öngörülüyor.',
    vehicle: {
      plateNumber: '35 RGA 113',
      model: 'Ford F-MAX 500',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-113',
      fullName: 'Kemal Şimşek',
      phone: '+90 546 410 1013',
      licenseClass: 'CE',
      experienceYears: 9,
    },
  },
  {
    shipmentCode: 'RG-2026-1014',
    originCity: 'Kayseri',
    originLat: 38.7312,
    originLng: 35.4787,
    destinationCity: 'Ankara',
    destinationLat: 39.9334,
    destinationLng: 32.8597,
    currentLocation: 'Ankara Kazan Lojistik Üssü (Teslim Edildi — Simülasyon)',
    currentLat: 40.205,
    currentLng: 32.681,
    departureOffsetHours: -6.5,
    deliveryOffsetHours: -1.2,
    remainingDistanceKm: 0,
    averageSpeedKmh: 80,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 12,
    status: 'DELIVERED',
    cargoDescription: 'Mobilya ve Ev Tekstili Koleksiyonu',
    customerName: 'Başkent Dağıtım Merkezi',
    notes: 'Zamanında ve hasarsız teslim edildi.',
    vehicle: {
      plateNumber: '38 RGA 114',
      model: 'MAN TGS 18.430',
      vehicleType: 'KAMYON',
      capacityTons: 16,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-114',
      fullName: 'Ramazan Polat',
      phone: '+90 547 410 1014',
      licenseClass: 'C',
      experienceYears: 11,
    },
  },
  {
    shipmentCode: 'RG-2026-1015',
    originCity: 'Samsun',
    originLat: 41.2867,
    originLng: 36.33,
    destinationCity: 'İstanbul',
    destinationLat: 41.0082,
    destinationLng: 28.9784,
    currentLocation: 'Bolu Dağı Tüneli Batı Çıkışı — Düzce (Simülasyon)',
    currentLat: 40.8225,
    currentLng: 31.2644,
    departureOffsetHours: -6,
    deliveryOffsetHours: 2.1,
    remainingDistanceKm: 235,
    averageSpeedKmh: 76,
    trafficCondition: 'HEAVY',
    weatherCondition: 'STORM',
    historicalRouteDelayMin: 70,
    status: 'DELAYED',
    cargoDescription: 'Karadeniz Bölgesi Gıda İhracat Yükü',
    customerName: 'Ambarlı Liman Operasyonları',
    notes: 'Bolu Dağı geçişinde kuvvetli rüzgar, yağış ve şerit daralması kaynaklı birikme.',
    vehicle: {
      plateNumber: '55 RGA 115',
      model: 'DAF XG 480',
      vehicleType: 'TIR',
      capacityTons: 24,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-115',
      fullName: 'Osman Çetin',
      phone: '+90 548 410 1015',
      licenseClass: 'CE',
      experienceYears: 16,
    },
  },
  {
    shipmentCode: 'RG-2026-1016',
    originCity: 'Mersin',
    originLat: 36.8121,
    originLng: 34.6415,
    destinationCity: 'Konya',
    destinationLat: 37.8746,
    destinationLng: 32.4932,
    currentLocation: 'Mersin Serbest Bölge Çıkış Peronu (Simülasyon)',
    currentLat: 36.8145,
    currentLng: 34.6582,
    departureOffsetHours: 0.5,
    deliveryOffsetHours: 6.5,
    remainingDistanceKm: 342,
    averageSpeedKmh: 78,
    trafficCondition: 'LOW',
    weatherCondition: 'CLEAR',
    historicalRouteDelayMin: 18,
    status: 'PLANNED',
    cargoDescription: 'İthal Endüstriyel Yedek Parça — Konteyner Yükü',
    customerName: 'Konya OSB Üretim A.Ş.',
    notes: 'Yükleme tamamlandı, planlanan saatte çıkışa hazır.',
    vehicle: {
      plateNumber: '33 RGA 116',
      model: 'Mercedes-Benz Actros 1848',
      vehicleType: 'TIR',
      capacityTons: 25,
      condition: 'NORMAL',
      hasBreakdown: false,
    },
    driver: {
      employeeCode: 'SRC-116',
      fullName: 'Burak Karahan',
      phone: '+90 549 410 1016',
      licenseClass: 'CE',
      experienceYears: 5,
    },
  },
];

export async function seedDemoData(): Promise<{
  shipmentsCreated: number;
  vehiclesCreated: number;
  driversCreated: number;
  alertsCreated: number;
  recommendationsCreated: number;
}> {
  const config = await getRiskConfig();
  const now = new Date();

  let shipmentsCreated = 0;
  let vehiclesCreated = 0;
  let driversCreated = 0;
  let alertsCreated = 0;
  let recommendationsCreated = 0;

  for (const item of DEMO_SHIPMENTS) {
    const existingShipment = await prisma.shipment.findUnique({
      where: { shipmentCode: item.shipmentCode },
    });
    if (existingShipment) {
      continue;
    }

    let vehicle = await prisma.vehicle.findUnique({
      where: { plateNumber: item.vehicle.plateNumber },
    });
    if (!vehicle) {
      vehicle = await prisma.vehicle.create({
        data: {
          ...item.vehicle,
          isSimulated: true,
        },
      });
      vehiclesCreated++;
    }

    let driver = await prisma.driver.findUnique({
      where: { employeeCode: item.driver.employeeCode },
    });
    if (!driver) {
      driver = await prisma.driver.create({
        data: {
          ...item.driver,
          isSimulated: true,
        },
      });
      driversCreated++;
    }

    const plannedDeparture = new Date(now.getTime() + item.departureOffsetHours * 3_600_000);
    const plannedDelivery = new Date(now.getTime() + item.deliveryOffsetHours * 3_600_000);

    // Simülasyon sürücü kesintisiz sürüş süresi (tamamlanmış/planlanmamış için 0, aktif için çıkış saatinden türetilmiş gerçekçi takograf değeri)
    const demoContinuousDrivingMin =
      item.status === 'DELIVERED' || item.status === 'PLANNED'
        ? 0
        : Math.min(285, Math.max(45, Math.round(Math.abs(item.departureOffsetHours) * 48)));

    await prisma.driver.update({
      where: { id: driver.id },
      data: { currentContinuousDrivingMin: demoContinuousDrivingMin },
    });

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: item.remainingDistanceKm,
        averageSpeedKmh: item.averageSpeedKmh,
        trafficCondition: item.trafficCondition,
        weatherCondition: item.weatherCondition,
        vehicleHasBreakdown: item.vehicle.hasBreakdown,
        vehicleCondition: item.vehicle.condition,
        plannedDeparture,
        plannedDelivery,
        historicalRouteDelayMin: item.historicalRouteDelayMin,
        driverContinuousDrivingMin: demoContinuousDrivingMin,
        status: item.status,
        referenceTime: now,
      },
      config
    );

    const resolvedStatus: ShipmentStatus =
      item.status === 'DELIVERED' || item.status === 'PLANNED'
        ? item.status
        : risk.suggestedStatus;

    const shipment = await prisma.shipment.create({
      data: {
        shipmentCode: item.shipmentCode,
        originCity: item.originCity,
        originLat: item.originLat,
        originLng: item.originLng,
        destinationCity: item.destinationCity,
        destinationLat: item.destinationLat,
        destinationLng: item.destinationLng,
        currentLocation: item.currentLocation,
        currentLat: item.currentLat,
        currentLng: item.currentLng,
        plannedDeparture,
        plannedDelivery,
        estimatedArrival: risk.estimatedArrival,
        remainingDistanceKm: item.remainingDistanceKm,
        averageSpeedKmh: item.averageSpeedKmh,
        trafficCondition: item.trafficCondition,
        weatherCondition: item.weatherCondition,
        historicalRouteDelayMin: item.historicalRouteDelayMin,
        driverContinuousDrivingMin: demoContinuousDrivingMin,
        status: resolvedStatus,
        expectedDelayMinutes: risk.expectedDelayMinutes,
        riskScore: risk.riskScore,
        riskLevel: risk.riskCategory,
        primaryDelayFactor: risk.primaryDelayFactor,
        cargoDescription: item.cargoDescription,
        customerName: item.customerName,
        notes: item.notes,
        isSimulated: true,
        vehicleId: vehicle.id,
        driverId: driver.id,
      },
    });
    shipmentsCreated++;

    const analysis = await prisma.riskAnalysis.create({
      data: {
        shipmentId: shipment.id,
        remainingDistanceKm: item.remainingDistanceKm,
        averageSpeedKmh: item.averageSpeedKmh,
        effectiveSpeedKmh: risk.effectiveSpeedKmh,
        trafficCondition: item.trafficCondition,
        weatherCondition: item.weatherCondition,
        vehicleHasBreakdown: item.vehicle.hasBreakdown,
        historicalRouteDelayMin: item.historicalRouteDelayMin,
        driverContinuousDrivingMin: demoContinuousDrivingMin,
        mandatoryBreakMinutes: risk.mandatoryBreakMinutes,
        requiredBreakCount: risk.requiredBreakCount,
        estimatedTravelMinutes: risk.estimatedTravelMinutes,
        estimatedArrival: risk.estimatedArrival,
        expectedDelayMinutes: risk.expectedDelayMinutes,
        riskScore: risk.riskScore,
        riskCategory: risk.riskCategory,
        primaryDelayFactor: risk.primaryDelayFactor,
        factorBreakdownJson: JSON.stringify(risk.factorBreakdown),
        calculationMethod: RISK_ENGINE_VERSION,
        isSimulated: true,
      },
    });

    const createdAlertCount = await syncOperationalAlerts({
      shipmentId: shipment.id,
      shipmentCode: shipment.shipmentCode,
      originCity: shipment.originCity,
      destinationCity: shipment.destinationCity,
      plannedDelivery,
      weatherCondition: item.weatherCondition,
      vehicleHasBreakdown: item.vehicle.hasBreakdown,
      vehicleCondition: item.vehicle.condition,
      vehicleBreakdownDetails: item.vehicle.breakdownDetails,
      status: resolvedStatus,
      isSimulated: true,
      risk,
      referenceTime: now,
    });
    alertsCreated += createdAlertCount;

    if (item.demoRecommendation) {
      await prisma.aIRecommendation.create({
        data: {
          shipmentId: shipment.id,
          riskAnalysisId: analysis.id,
          riskExplanation: item.demoRecommendation.riskExplanation,
          recommendedAction: item.demoRecommendation.recommendedAction,
          actionCategory: item.demoRecommendation.actionCategory,
          priority: item.demoRecommendation.priority,
          requiresHumanApproval: true,
          approvalStatus: item.demoRecommendation.approvalStatus ?? 'PENDING',
          reviewedAt: item.demoRecommendation.approvalStatus === 'APPROVED' ? now : null,
          operatorNote:
            item.demoRecommendation.approvalStatus === 'APPROVED'
              ? 'Demo operatörü tarafından incelendi (simülasyon kaydı).'
              : null,
          source: 'SIMULATED_DEMO',
          modelName: 'Simülasyon Örneği (Canlı Gemini Değildir)',
          isSimulated: true,
        },
      });
      recommendationsCreated++;
    }
  }

  // Uyarı geçmişini göstermek için en eski 2 simülasyon uyarısını incelendi olarak işaretle
  const sampleReviewedTargets = await prisma.operationalAlert.findMany({
    where: { isSimulated: true, isReviewed: false, severity: 'WARNING' },
    orderBy: { createdAt: 'asc' },
    take: 2,
  });

  for (const alert of sampleReviewedTargets) {
    await prisma.operationalAlert.update({
      where: { id: alert.id },
      data: {
        isReviewed: true,
        reviewedAt: new Date(now.getTime() - 25 * 60_000),
        reviewedBy: 'Operasyon Merkezi (Demo)',
        reviewNote: 'Simülasyon başlangıç incelemesi tamamlandı.',
      },
    });
  }

  return {
    shipmentsCreated,
    vehiclesCreated,
    driversCreated,
    alertsCreated,
    recommendationsCreated,
  };
}

export async function resetDemoData(options: { includeUserRecords: boolean }) {
  if (options.includeUserRecords) {
    await prisma.$transaction([
      prisma.aIRecommendation.deleteMany({}),
      prisma.operationalAlert.deleteMany({}),
      prisma.riskAnalysis.deleteMany({}),
      prisma.shipment.deleteMany({}),
      prisma.vehicle.deleteMany({}),
      prisma.driver.deleteMany({}),
    ]);
  } else {
    // Yalnızca simülasyon kayıtlarını sıfırla; kullanıcı tarafından oluşturulan kayıtları KORU
    await prisma.$transaction([
      prisma.aIRecommendation.deleteMany({ where: { isSimulated: true } }),
      prisma.operationalAlert.deleteMany({ where: { isSimulated: true } }),
      prisma.riskAnalysis.deleteMany({ where: { isSimulated: true } }),
      prisma.shipment.deleteMany({ where: { isSimulated: true } }),
    ]);

    // Kullanıcı sevkiyatları tarafından kullanılmayan simülasyon araç ve sürücülerini temizle
    const usedByUserShipments = await prisma.shipment.findMany({
      where: { isSimulated: false },
      select: { vehicleId: true, driverId: true },
    });
    const protectedVehicleIds = usedByUserShipments.map((s) => s.vehicleId);
    const protectedDriverIds = usedByUserShipments.map((s) => s.driverId);

    await prisma.vehicle.deleteMany({
      where: {
        isSimulated: true,
        ...(protectedVehicleIds.length > 0 ? { id: { notIn: protectedVehicleIds } } : {}),
      },
    });

    await prisma.driver.deleteMany({
      where: {
        isSimulated: true,
        ...(protectedDriverIds.length > 0 ? { id: { notIn: protectedDriverIds } } : {}),
      },
    });
  }

  const seeded = await seedDemoData();
  const userShipmentsPreserved = await prisma.shipment.count({
    where: { isSimulated: false },
  });

  return {
    ...seeded,
    userShipmentsPreserved,
    deletedUserRecords: options.includeUserRecords,
  };
}
