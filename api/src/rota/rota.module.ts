// Rota modülü: bu klasördeki parçaları birbirine bağlar.
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RotaController } from './rota.controller';
import { RotaService } from './rota.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Rota, RotaSchema } from './rota.schema';
import { Oy, OySchema } from './oy.schema';
@Module({
  // Jeton kontrolü için gerekli.
    imports: [
    AuthModule,
    // routes koleksiyonunu bu modülde kullanılabilir yapar.
        MongooseModule.forFeature([
      { name: Rota.name, schema: RotaSchema },
      { name: Oy.name, schema: OySchema },
    ]),
  ],
  controllers: [RotaController],
  providers: [RotaService],
})
export class RotaModule {}