// OpenRouteService'e yaya rotası sorar.
import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Rota } from './rota.schema';
import { RotaKaydetDto } from './rota-kaydet.dto';
import { RotaHesaplaDto } from './rota-hesapla.dto';

// foot-walking: yaya yolları. geojson: cevap nokta listesi olarak gelsin.
const ORS_ADRESI =
  'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';

@Injectable()
export class RotaService {
    constructor(
    private config: ConfigService,
    // routes koleksiyonuna erişim.
    @InjectModel(Rota.name) private rotaModel: Model<Rota>,
  ) {}

  // Rotayı isimle kaydeder. Yolu telefondan almaz, kendisi yeniden hesaplar.
  async kaydet(userId: string, dto: RotaKaydetDto) {
    const r = await this.hesapla(dto);
    const kayit = await this.rotaModel.create({
      userId: new Types.ObjectId(userId),
      ad: dto.ad,
      baslangic: { type: 'Point', coordinates: r.noktalar[0] },
      yol: { type: 'LineString', coordinates: r.noktalar },
      mesafeM: r.mesafeM,
      sureSn: r.sureSn,
    });
    return { id: kayit.id, ad: kayit.ad };
  }

  // Kişinin kendi rotaları. Liste hafif olsun diye yolun noktaları gelmez.
  benimkiler(userId: string) {
    return this.rotaModel
      .find({ userId: new Types.ObjectId(userId) })
      .select('ad mesafeM sureSn createdAt')
      .sort({ createdAt: -1 })
      .exec();
  }

  // Tek bir rota, noktalarıyla birlikte. Haritada yeniden açmak için.
  async getir(id: string) {
    const r = isValidObjectId(id) ? await this.rotaModel.findById(id).exec() : null;
    if (!r) throw new NotFoundException('Rota bulunamadı');
    return { id: r.id, ad: r.ad, noktalar: r.yol.coordinates, mesafeM: r.mesafeM, sureSn: r.sureSn };
  }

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