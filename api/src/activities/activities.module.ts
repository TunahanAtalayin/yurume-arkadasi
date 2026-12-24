// Yürüyüş modülü: bu klasördeki parçaları birbirine bağlar.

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
  // activities koleksiyonunu bu modülde kullanılabilir yapar.
  MongooseModule.forFeature([{ name: Activity.name, schema: ActivitySchema }]),
  // Jeton kontrolü (JwtAuthGuard) için gerekli.
  AuthModule,
  // Kullanıcının kilosunu ve şehrini okumak için gerekli.
  UsersModule,
  ],
  
})
export class ActivitiesModule {}
