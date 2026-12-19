
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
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
  AuthModule,
  UsersModule,
  ],
  
})
export class ActivitiesModule {}
