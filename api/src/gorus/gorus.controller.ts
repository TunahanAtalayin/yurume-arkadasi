// /gorus ile başlayan adresleri karşılar. Hepsi jeton ister.
import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GorusEkleDto } from './gorus-ekle.dto';
import { GorusService } from './gorus.service';

@Controller('gorus')
@UseGuards(JwtAuthGuard)
export class GorusController {
  constructor(private readonly service: GorusService) {}

  // POST /gorus: rotanın üzerine görüş noktası ekler.
  @Post()
  ekle(@Body() dto: GorusEkleDto, @Req() req: { user: { sub: string } }) {
    return this.service.ekle(req.user.sub, dto);
  }

  // GET /gorus/<rota numarası>: o rotanın görüş noktaları.
  @Get(':rotaId')
  listele(@Param('rotaId') rotaId: string) {
    return this.service.listele(rotaId);
  }
}
