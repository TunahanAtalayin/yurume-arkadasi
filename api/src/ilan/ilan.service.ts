// İlanların asıl işleri: açma, listeleme, katılma, ayrılma, silme.
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Rota } from '../rota/rota.schema';
import { UsersService } from '../users/users.service';
import { IlanAcDto } from './ilan-ac.dto';
import { Ilan } from './ilan.schema';

@Injectable()
export class IlanService {
  constructor(
    @InjectModel(Ilan.name) private ilanModel: Model<Ilan>,
    @InjectModel(Rota.name) private rotaModel: Model<Rota>,
    private users: UsersService,
  ) {}

  async ac(userId: string, dto: IlanAcDto) {
    const ben = await this.users.findById(userId);
    if (!ben) throw new UnauthorizedException('Kullanıcı bulunamadı');

    const zaman = new Date(dto.zaman);
    if (zaman.getTime() <= Date.now()) {
      throw new BadRequestException('Geçmiş bir zamana ilan açılamaz');
    }
    // Rota eklendiyse gerçekten var mı?
    if (dto.rotaId && !(await this.rotaModel.exists({ _id: dto.rotaId }))) {
      throw new NotFoundException('Rota bulunamadı');
    }

    const ilan = await this.ilanModel.create({
      userId: new Types.ObjectId(userId),
      baslik: dto.baslik,
      yer: dto.yer,
      zaman,
      aciklama: dto.aciklama ?? '',
      // Şehri telefon söylemez, kullanıcının kaydından alırız.
      sehir: ben.city,
      rotaId: dto.rotaId ? new Types.ObjectId(dto.rotaId) : undefined,
    });
    return { id: ilan.id };
  }

  // Kendi şehrimdeki, zamanı geçmemiş ilanlar. En yakın tarihli üstte.
  async listele(userId: string) {
    const ben = await this.users.findById(userId);
    if (!ben) throw new UnauthorizedException('Kullanıcı bulunamadı');

    const liste = await this.ilanModel
      .aggregate([
        { $match: { sehir: ben.city, zaman: { $gte: new Date() } } },
        { $sort: { zaman: 1 } },
        { $limit: 50 },
        // Açanın adını ve eklenen rotayı diğer koleksiyonlardan getir.
        { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'acan' } },
        { $lookup: { from: 'routes', localField: 'rotaId', foreignField: '_id', as: 'rota' } },
      ])
      // "erzincan" ile "Erzincan" aynı şehir sayılsın (Türkçe, büyük-küçük harf farksız).
      .collation({ locale: 'tr', strength: 2 });

    return liste.map((i) => ({
      id: String(i._id),
      baslik: i.baslik,
      yer: i.yer,
      zaman: i.zaman,
      aciklama: i.aciklama,
      acan: i.acan[0]?.name ?? '',
      benimMi: String(i.userId) === userId,
      katilanSayisi: i.katilanlar.length,
      katildimMi: i.katilanlar.some((k: Types.ObjectId) => String(k) === userId),
      rota: i.rota[0]
        ? { id: String(i.rota[0]._id), ad: i.rota[0].ad, mesafeM: i.rota[0].mesafeM }
        : null,
    }));
  }

  // $addToSet: kişi zaten listedeyse ikinci kez eklemez.
  async katil(userId: string, id: string) {
    const ilan = await this.bul(id);
    if (String(ilan.userId) === userId) throw new BadRequestException('Bu zaten senin ilanın');
    if (ilan.zaman.getTime() <= Date.now()) throw new BadRequestException('İlanın zamanı geçmiş');
    await this.ilanModel.updateOne(
      { _id: ilan._id },
      { $addToSet: { katilanlar: new Types.ObjectId(userId) } },
    );
    return { katildimMi: true };
  }

  // $pull: kişiyi listeden çıkarır.
  async ayril(userId: string, id: string) {
    const ilan = await this.bul(id);
    await this.ilanModel.updateOne(
      { _id: ilan._id },
      { $pull: { katilanlar: new Types.ObjectId(userId) } },
    );
    return { katildimMi: false };
  }

  // Koşulda userId de var: başkasının ilanı silinemez.
  async sil(userId: string, id: string) {
    const ilan = await this.bul(id);
    const s = await this.ilanModel.deleteOne({
      _id: ilan._id,
      userId: new Types.ObjectId(userId),
    });
    if (s.deletedCount === 0) throw new BadRequestException('Sadece kendi ilanını silebilirsin');
    return { silindi: true };
  }

  // Numarasıyla ilanı bulur, yoksa 404.
  private async bul(id: string) {
    const ilan = isValidObjectId(id) ? await this.ilanModel.findById(id).exec() : null;
    if (!ilan) throw new NotFoundException('İlan bulunamadı');
    return ilan;
  }
}