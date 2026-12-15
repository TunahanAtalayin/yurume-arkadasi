import { Module } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Activity, ActivitySchema } from './activity.schema';
@Module({
  providers: [ActivitiesService],
  controllers: [ActivitiesController],
  imports: [
  MongooseModule.forFeature([{ name: Activity.name, schema: ActivitySchema }]),
  ],
})
export class ActivitiesModule {}
