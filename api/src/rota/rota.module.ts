// Rota modülü: bu klasördeki parçaları birbirine bağlar.
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RotaController } from './rota.controller';
import { RotaService } from './rota.service';

@Module({
  // Jeton kontrolü için gerekli.
  imports: [AuthModule],
  controllers: [RotaController],
  providers: [RotaService],
})
export class RotaModule {}