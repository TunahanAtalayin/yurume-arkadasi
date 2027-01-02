// İlan modülü: bu klasördeki parçaları birbirine bağlar.
import { Module } from '@nestjs/common';

import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { Rota, RotaSchema } from '../rota/rota.schema';
import { UsersModule } from '../users/users.module';
import { IlanController } from './ilan.controller';
import { Ilan, IlanSchema } from './ilan.schema';
import { IlanService } from './ilan.service';

@Module({
  imports: [
    // Jeton kontrolü ve kullanıcının şehri için gerekli.
    AuthModule,
    UsersModule,
    // walkPosts koleksiyonu, bir de ilana eklenen rota için routes.
    MongooseModule.forFeature([
      { name: Ilan.name, schema: IlanSchema },
      { name: Rota.name, schema: RotaSchema },
    ]),
  ],
  controllers: [IlanController],
  providers: [IlanService],
})
export class IlanModule {}