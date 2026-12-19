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
}