// OpenRouteService'e yaya rotası sorar.
import {
  BadGatewayException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Oy } from './oy.schema';

// routeVotes koleksiyonuna erişim.
import { Rota } from './rota.schema';
import { RotaKaydetDto } from './rota-kaydet.dto';
import { RotaYakinDto } from './rota-yakin.dto';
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
    @InjectModel(Oy.name) private oyModel: Model<Oy>,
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
    // Bir rotaya 1-5 arası yıldız verir. Daha önce oy verdiyse yenisi eskisinin yerine geçer.
  async oyVer(userId: string, id: string, deger: number) {
    const r = isValidObjectId(id) ? await this.rotaModel.findById(id).exec() : null;
    if (!r) throw new NotFoundException('Rota bulunamadı');
    if (String(r.userId) === userId) throw new ForbiddenException('Kendi rotana oy veremezsin');

    // upsert: oy varsa güncelle, yoksa yeni kayıt aç.
    await this.oyModel.updateOne(
      { rotaId: r._id, userId: new Types.ObjectId(userId) },
      { $set: { deger } },
      { upsert: true },
    );

    // Ortalamayı oyların kendisinden yeniden hesapla, sayı hiç kaymasın.
    const [t] = await this.oyModel.aggregate([
      { $match: { rotaId: r._id } },
      { $group: { _id: null, puan: { $avg: '$deger' }, oySayisi: { $sum: 1 } } },
    ]);
    // Virgülden sonra tek basamak: 4.3 gibi.
    const puan: number = Math.round((t?.puan ?? 0) * 10) / 10;
    const oySayisi: number = t?.oySayisi ?? 0;
    await this.rotaModel.updateOne({ _id: r._id }, { $set: { puan, oySayisi } });
    return { puan, oySayisi };
  }

  // Herkesin rotaları, en yüksek puanlı üstte. Puan eşitse çok oy alan önce. İlk 50.
  // filtre: hangi rotalar? Boşsa hepsi.
  async populer(userId: string, filtre: Record<string, unknown> = {}) {
    const rotalar = await this.rotaModel
      .find(filtre)
      .select('ad mesafeM puan oySayisi userId')
      .sort({ puan: -1, oySayisi: -1, createdAt: -1 })
      .limit(50)
      .exec();
    // Bu rotalara benim verdiğim oylar.
    const oylar = await this.oyModel
      .find({ userId: new Types.ObjectId(userId), rotaId: { $in: rotalar.map((r) => r._id) } })
      .exec();
    const benimOylarim = new Map(oylar.map((o) => [String(o.rotaId), o.deger]));
    return rotalar.map((r) => ({
      id: r.id,
      ad: r.ad,
      mesafeM: r.mesafeM,
      puan: r.puan,
      oySayisi: r.oySayisi,
      benimMi: String(r.userId) === userId,
      oyum: benimOylarim.get(r.id) ?? 0,
    }));
  }
    // Başlangıcı verilen noktanın çevresinde olan rotalar, yine en yüksek puanlı üstte.
  yakin(userId: string, dto: RotaYakinDto) {
    // MongoDB yarıçapı metre değil açı ister: metre / dünyanın yarıçapı.
    const DUNYA_YARICAPI_M = 6378100;
    return this.populer(userId, {
      baslangic: {
        $geoWithin: {
          $centerSphere: [
            [Number(dto.boylam), Number(dto.enlem)],
            Number(dto.yaricapM) / DUNYA_YARICAPI_M,
          ],
        },
      },
    });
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