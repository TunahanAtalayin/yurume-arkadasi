// OpenRouteService'e yaya rotası sorar.
import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RotaHesaplaDto } from './rota-hesapla.dto';

// foot-walking: yaya yolları. geojson: cevap nokta listesi olarak gelsin.
const ORS_ADRESI =
  'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';

@Injectable()
export class RotaService {
  constructor(private config: ConfigService) {}

  async hesapla(dto: RotaHesaplaDto) {
    let cevap: Response;
    try {
      cevap = await fetch(ORS_ADRESI, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Anahtar .env dosyasından gelir, telefona hiç gitmez.
          Authorization: this.config.get<string>('ORS_API_KEY') ?? '',
        },
        body: JSON.stringify({
          // Sıra hep [boylam, enlem].
          coordinates: [
            [dto.basBoylam, dto.basEnlem],
            [dto.bitBoylam, dto.bitEnlem],
          ],
          // En kısa yolu iste.
          preference: 'shortest',
        }),
      });
    } catch {
      throw new BadGatewayException('Rota servisine ulaşılamadı');
    }

    // 404: noktanın yakınında yürünebilir yol yok.
    if (cevap.status === 404) throw new NotFoundException('Bu noktalar arasında yol bulunamadı');
    if (!cevap.ok) {
      // Asıl sebep sunucu penceresinde görünsün.
      console.error('ORS hatası:', cevap.status, await cevap.text());
      throw new BadGatewayException('Rota servisi hata verdi');
    }

    const veri = (await cevap.json()) as any;
    const rota = veri.features[0];
    // Telefona sadece gereken bilgi döner.
    return {
      noktalar: rota.geometry.coordinates as [number, number][],
      mesafeM: Math.round(rota.properties.summary.distance ?? 0),
      sureSn: Math.round(rota.properties.summary.duration ?? 0),
    };
  }
}