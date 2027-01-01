// Görüş noktalarının asıl işleri: ekleme ve listeleme.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Rota } from '../rota/rota.schema';
import { UsersService } from '../users/users.service';
import { GorusEkleDto } from './gorus-ekle.dto';
import { Gorus } from './gorus.schema';
import { rotayaOturt } from './rotaya-oturt';

// Rotaya bundan uzak bir yere nokta eklenemez, metre.
const EN_FAZLA_UZAKLIK_M = 100;

@Injectable()
export class GorusService {
  constructor(
    @InjectModel(Gorus.name) private gorusModel: Model<Gorus>,
    @InjectModel(Rota.name) private rotaModel: Model<Rota>,
    private users: UsersService,
  ) {}

  async ekle(userId: string, dto: GorusEkleDto) {
    const rota = await this.rotaModel.findById(dto.rotaId).exec();
    if (!rota) throw new NotFoundException('Rota bulunamadı');

    // Parmak tam çizgiye denk gelmez, noktayı çizginin üstüne kaydır.
    const { konum, uzaklikM } = rotayaOturt([dto.boylam, dto.enlem], rota.yol.coordinates);
    if (uzaklikM > EN_FAZLA_UZAKLIK_M) {
      throw new BadRequestException('Rotanın üzerine dokun, burası rotaya uzak');
    }

    const g = await this.gorusModel.create({
      rotaId: rota._id,
      userId: new Types.ObjectId(userId),
      konum: { type: 'Point', coordinates: konum },
      aciklama: dto.aciklama,
    });
    const kisi = await this.users.findById(userId);
    return { id: g.id, konum, aciklama: g.aciklama, ekleyen: kisi?.name ?? '' };
  }

  // Bir rotanın görüş noktaları, ekleyenin adıyla birlikte.
  async listele(rotaId: string) {
    if (!isValidObjectId(rotaId)) throw new NotFoundException('Rota bulunamadı');
    const liste = await this.gorusModel.aggregate([
      { $match: { rotaId: new Types.ObjectId(rotaId) } },
      // Ekleyenin adını users koleksiyonundan getir.
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'kisi' } },
      { $sort: { createdAt: 1 } },
    ]);
    return liste.map((g) => ({
      id: String(g._id),
      konum: g.konum.coordinates,
      aciklama: g.aciklama,
      ekleyen: g.kisi[0]?.name ?? '',
    }));
  }
}
