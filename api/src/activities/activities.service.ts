// Yürüyüşle ilgili asıl işler: kaydetme, listeleme, istatistik, sıralama.
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Activity } from './activity.schema';
import { CreateActivityDto } from './create-activity.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class ActivitiesService {
  constructor(
    // activities koleksiyonuna erişim.
    @InjectModel(Activity.name) private activityModel: Model<Activity>,
    private users: UsersService,
  ) {}

  // Yeni yürüyüşü kaydeder. Kaloriyi telefon değil sunucu hesaplar.
  async create(userId: string, data: CreateActivityDto) {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Kullanıcı bulunamadı');
    // Hile kontrolü: saniyede 6 metreden ya da 4 adımdan fazlası kabul edilmez.
    // Çok kısa kayıtlar yanlışlıkla takılmasın diye süre en az 10 saniye sayılır.
    const sure = Math.max(data.durationSec, 10);
    if (data.distanceM / sure > 6 || (data.steps ?? 0) / sure > 4) {
      throw new BadRequestException('Bu hız yürüyüş için fazla');
    }
    // MET: yürüyüşün enerji katsayısı. Kalori = MET x kilo x saat.
    const MET_YURUME = 3.5;
    const calories = Math.round(MET_YURUME * user.weightKg * (data.durationSec / 3600));
    return this.activityModel.create({ ...data, calories, userId: new Types.ObjectId(userId) });
  }

  // Kullanıcının kendi yürüyüşleri, en yenisi üstte.
  findMine(userId: string) {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ startedAt: -1 })
      .exec();
  }
  // İstatistik ekranının verisi: toplamlar ve kaç gündür üst üste yüründüğü.
  async ozet(userId: string) {
    // Sadece gereken alanları çeker, rota noktalarını boşuna taşımaz.
    const kayitlar = await this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .select('startedAt steps distanceM durationSec calories')
      .exec();

    const GUN = 24 * 60 * 60 * 1000;
    // Zamanı Türkiye saatine göre 2026-12-24 biçiminde güne çevirir.
    const gunAdi = (t: number) =>
      new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
    const simdi = Date.now();

    // Bugün dahil son gunSayisi günün toplamını çıkarır.
    const topla = (gunSayisi: number) => {
      const ilkGun = gunAdi(simdi - (gunSayisi - 1) * GUN);
      const t = { yuruyus: 0, adim: 0, mesafeM: 0, sureSn: 0, kalori: 0 };
      for (const k of kayitlar) {
        // Yıl-ay-gün biçimi olduğu için yazı olarak karşılaştırmak doğru sonuç verir.
        if (gunAdi(k.startedAt.getTime()) < ilkGun) continue;
        t.yuruyus += 1;
        t.adim += k.steps;
        t.mesafeM += k.distanceM;
        t.sureSn += k.durationSec;
        t.kalori += k.calories;
      }
      return t;
      };


  
    // Yürüyüş yapılan günler. Set aynı günü bir kez tutar.
    const gunler = new Set(kayitlar.map((k) => gunAdi(k.startedAt.getTime())));
    // Bugün henüz yürünmediyse seri bozulmasın, dünden saymaya başla.
    let i = gunler.has(gunAdi(simdi)) ? 0 : 1;
    let streak = 0;
    // Yürüyüş olmayan ilk güne kadar geriye doğru say.
    while (gunler.has(gunAdi(simdi - i * GUN))) {
      streak += 1;
      i += 1;
    }

    return { bugun: topla(1), hafta: topla(7), ay: topla(30), streak };
  }
    // Son 7 günde en çok adım atan ilk 50 kişi.
    async siralama(userId: string, kapsam?: string) {
    const ben = await this.users.findById(userId);
    if (!ben) throw new UnauthorizedException('Kullanıcı bulunamadı');
    const yediGunOnce = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const liste = await this.activityModel.aggregate([
      // 1) Son 7 günün yürüyüşlerini al.
      { $match: { startedAt: { $gte: yediGunOnce } } },
      {
        // 2) Aynı kişinin yürüyüşlerini topla.
        $group: {
          _id: '$userId',
          adim: { $sum: '$steps' },
          mesafeM: { $sum: '$distanceM' },
        },
      },
      // 3) Kişinin adını ve şehrini users koleksiyonundan getir.
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'kisi' } },
      { $unwind: '$kisi' },
      // 4) kapsam=sehir ise sadece aynı şehirdekileri bırak.
      ...(kapsam === 'sehir' ? [{ $match: { 'kisi.city': ben.city } }] : []),
      // 5) Çoktan aza sırala.
      { $sort: { adim: -1 } },
      { $limit: 50 },
    ]);

    // Sadece ekranda gereken bilgiler döner, e-posta ve şifre özeti dışarı çıkmaz.
    return liste.map((s, i) => ({
      sira: i + 1,
      ad: s.kisi.name,
      sehir: s.kisi.city,
      adim: s.adim,
      mesafeM: s.mesafeM,
      benMi: String(s._id) === userId,
    }));
  }
}