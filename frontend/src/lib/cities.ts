export interface TurkishCityCoord {
  name: string;
  lat: number;
  lng: number;
  region: string;
}

/**
 * Simülasyon ve demo sevkiyatları için örnek Türkiye lojistik merkezi koordinatları.
 * Gerçek GPS telemetrisi değildir.
 */
export const TURKISH_CITIES: TurkishCityCoord[] = [
  { name: 'İstanbul', lat: 41.0082, lng: 28.9784, region: 'Marmara' },
  { name: 'Ankara', lat: 39.9334, lng: 32.8597, region: 'İç Anadolu' },
  { name: 'İzmir', lat: 38.4237, lng: 27.1428, region: 'Ege' },
  { name: 'Bursa', lat: 40.1885, lng: 29.061, region: 'Marmara' },
  { name: 'Antalya', lat: 36.8969, lng: 30.7133, region: 'Akdeniz' },
  { name: 'Konya', lat: 37.8746, lng: 32.4932, region: 'İç Anadolu' },
  { name: 'Eskişehir', lat: 39.7767, lng: 30.5206, region: 'İç Anadolu' },
  { name: 'Gaziantep', lat: 37.0662, lng: 37.3833, region: 'Güneydoğu Anadolu' },
  { name: 'Adana', lat: 37.0, lng: 35.3213, region: 'Akdeniz' },
  { name: 'Kocaeli', lat: 40.7654, lng: 29.9408, region: 'Marmara' },
  { name: 'Kayseri', lat: 38.7312, lng: 35.4787, region: 'İç Anadolu' },
  { name: 'Samsun', lat: 41.2867, lng: 36.33, region: 'Karadeniz' },
  { name: 'Mersin', lat: 36.8121, lng: 34.6415, region: 'Akdeniz' },
  { name: 'Denizli', lat: 37.7765, lng: 29.0864, region: 'Ege' },
  { name: 'Sakarya', lat: 40.7569, lng: 30.3781, region: 'Marmara' },
  { name: 'Trabzon', lat: 41.0027, lng: 39.7168, region: 'Karadeniz' },
];

export function findCityCoordinates(cityName: string): TurkishCityCoord {
  const found = TURKISH_CITIES.find(
    (c) => c.name.toLocaleLowerCase('tr-TR') === cityName.toLocaleLowerCase('tr-TR')
  );
  return found ?? { name: cityName, lat: 39.9334, lng: 32.8597, region: 'Türkiye' };
}

export function interpolateMidpoint(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  ratio = 0.5
): { lat: number; lng: number } {
  return {
    lat: Math.round((origin.lat + (destination.lat - origin.lat) * ratio) * 10000) / 10000,
    lng: Math.round((origin.lng + (destination.lng - origin.lng) * ratio) * 10000) / 10000,
  };
}
