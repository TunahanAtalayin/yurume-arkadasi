// İki GPS noktası arasındaki mesafeyi hesaplar.
const R = 6371000; // Dünya yarıçapı, metre
// Dereceyi radyana çevirir, sin ve cos radyan ister.
const rad = (d: number) => (d * Math.PI) / 180;

// a ve b: [boylam, enlem]. İki nokta arası metre (Haversine)
export function haversineM(a: [number, number], b: [number, number]) {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}