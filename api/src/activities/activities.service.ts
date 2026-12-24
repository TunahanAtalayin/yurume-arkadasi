import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Activity } from './activity.schema';
import { CreateActivityDto } from './create-activity.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectModel(Activity.name) private activityModel: Model<Activity>,
    private users: UsersService,
  ) {}

  async create(userId: string, data: CreateActivityDto) {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Kullanıcı bulunamadı');
    const MET_YURUME = 3.5;
    const calories = Math.round(MET_YURUME * user.weightKg * (data.durationSec / 3600));
    return this.activityModel.create({ ...data, calories, userId: new Types.ObjectId(userId) });
  }

  findMine(userId: string) {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ startedAt: -1 })
      .exec();
  }
  async ozet(userId: string) {
  const kayitlar = await this.activityModel
    .find({ userId: new Types.ObjectId(userId) })
    .select('startedAt steps distanceM durationSec calories')
    .exec();

  const GUN = 24 * 60 * 60 * 1000;
  const gunAdi = (t: number) =>
    new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
  const simdi = Date.now();

  const topla = (gunSayisi: number) => {
    const ilkGun = gunAdi(simdi - (gunSayisi - 1) * GUN);
    const t = { yuruyus: 0, adim: 0, mesafeM: 0, sureSn: 0, kalori: 0 };
    for (const k of kayitlar) {
      if (gunAdi(k.startedAt.getTime()) < ilkGun) continue;
      t.yuruyus += 1;
      t.adim += k.steps;
      t.mesafeM += k.distanceM;
      t.sureSn += k.durationSec;
      t.kalori += k.calories;
    }
    return t;
  };

  const gunler = new Set(kayitlar.map((k) => gunAdi(k.startedAt.getTime())));
  let i = gunler.has(gunAdi(simdi)) ? 0 : 1;
  let streak = 0;
  while (gunler.has(gunAdi(simdi - i * GUN))) {
    streak += 1;
    i += 1;
  }

  return { bugun: topla(1), hafta: topla(7), ay: topla(30), streak };
}
}