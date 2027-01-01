// Görüş noktası modülü: bu klasördeki parçaları birbirine bağlar.
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { Rota, RotaSchema } from '../rota/rota.schema';
import { UsersModule } from '../users/users.module';
import { GorusController } from './gorus.controller';
import { Gorus, GorusSchema } from './gorus.schema';
import { GorusService } from './gorus.service';

@Module({
  imports: [
    // Jeton kontrolü için gerekli.
    AuthModule,
    // Ekleyenin adını okumak için gerekli.
    UsersModule,
    // viewPoints koleksiyonu, bir de noktanın rotaya yakınlığına bakmak için routes.
    MongooseModule.forFeature([
      { name: Gorus.name, schema: GorusSchema },
      { name: Rota.name, schema: RotaSchema },
    ]),
  ],
  controllers: [GorusController],
  providers: [GorusService],
})
export class GorusModule {}
