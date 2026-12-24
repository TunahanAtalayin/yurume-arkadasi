// /rota ile başlayan adresleri karşılar. Hepsi jeton ister.
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RotaHesaplaDto } from './rota-hesapla.dto';
import { RotaService } from './rota.service';

@Controller('rota')
@UseGuards(JwtAuthGuard)
export class RotaController {
  constructor(private readonly service: RotaService) {}

  // POST /rota/hesapla: iki nokta arasındaki en kısa yaya yolu.
  @Post('hesapla')
  hesapla(@Body() dto: RotaHesaplaDto) {
    return this.service.hesapla(dto);
  }
}