// /ilan ile başlayan adresleri karşılar. Hepsi jeton ister.
import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IlanAcDto } from './ilan-ac.dto';
import { IlanService } from './ilan.service';

// Kapı görevlisinin isteğe eklediği kullanıcı bilgisi.
type Istek = { user: { sub: string } };

@Controller('ilan')
@UseGuards(JwtAuthGuard)
export class IlanController {
  constructor(private readonly service: IlanService) {}

  // POST /ilan: yeni ilan açar.
  @Post()
  ac(@Body() dto: IlanAcDto, @Req() req: Istek) {
    return this.service.ac(req.user.sub, dto);
  }

  // GET /ilan: kendi şehrimdeki ilanlar.
  @Get()
  listele(@Req() req: Istek) {
    return this.service.listele(req.user.sub);
  }

  // POST /ilan/<numara>/katil: "Katılıyorum".
  @Post(':id/katil')
  katil(@Param('id') id: string, @Req() req: Istek) {
    return this.service.katil(req.user.sub, id);
  }

  // DELETE /ilan/<numara>/katil: vazgeçer.
  @Delete(':id/katil')
  ayril(@Param('id') id: string, @Req() req: Istek) {
    return this.service.ayril(req.user.sub, id);
  }

  // DELETE /ilan/<numara>: kendi ilanını siler.
  @Delete(':id')
  sil(@Param('id') id: string, @Req() req: Istek) {
    return this.service.sil(req.user.sub, id);
  }
}