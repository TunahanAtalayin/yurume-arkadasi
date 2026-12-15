import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Activity } from './activity.schema';
import { CreateActivityDto } from './create-activity.dto';


@Injectable()
export class ActivitiesService {
  constructor(
    @InjectModel(Activity.name) private activityModel: Model<Activity>,
  ) {}

  create(data: CreateActivityDto) {
    const MET_YURUME = 3.5;
    const KILO = 70; // geçici, users gelince gerçek kilo olacak
    const calories = Math.round(MET_YURUME * KILO * (data.durationSec / 3600));
    return this.activityModel.create({ ...data, calories });
    
    
  }

  findAll() {
    return this.activityModel.find().sort({ startedAt: -1 }).exec();
  }
}