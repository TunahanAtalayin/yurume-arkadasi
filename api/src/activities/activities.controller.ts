// /activities ile başlayan adresleri karşılar, işi service'e devreder.
import { Body, Controller, Get, Post, Req,Query, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './create-activity.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('activities')
// Buradaki bütün adresler jeton ister, jetonsuz istek 401 alır.
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private readonly service: ActivitiesService) {}

  // POST /activities: yeni yürüyüş kaydeder. Kullanıcı numarası jetondan (sub) gelir, telefondan değil.
  @Post()
  create(@Body() body: CreateActivityDto, @Req() req: { user: { sub: string } }) {
    return this.service.create(req.user.sub, body);
  }

  // GET /activities: giriş yapan kişinin kendi yürüyüşleri.
  @Get()
  findMine(@Req() req: { user: { sub: string } }) {
    return this.service.findMine(req.user.sub);
  }

  // GET /activities/ozet: bugün, 7 gün, 30 gün toplamları ve seri.
  @Get('ozet')
  ozet(@Req() req: { user: { sub: string } }) {
    return this.service.ozet(req.user.sub);
  }
  // GET /activities/siralama: son 7 günün sıralaması. ?kapsam=sehir ile sadece aynı şehir.
  @Get('siralama')
  siralama(@Req() req: { user: { sub: string } }, @Query('kapsam') kapsam?: string) {
    return this.service.siralama(req.user.sub, kapsam);
  }
}