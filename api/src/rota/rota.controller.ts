// /rota ile başlayan adresleri karşılar. Hepsi jeton ister.
import { Body, Controller, Get, Param, Post, Req, UseGuards,Query } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RotaHesaplaDto } from './rota-hesapla.dto';
import { RotaService } from './rota.service';
import { RotaKaydetDto } from './rota-kaydet.dto';
import { RotaYakinDto } from './rota-yakin.dto';
import { OyDto } from './oy.dto';
@Controller('rota')
@UseGuards(JwtAuthGuard)
export class RotaController {
  constructor(private readonly service: RotaService) {}

  // POST /rota/hesapla: iki nokta arasındaki en kısa yaya yolu.
  @Post('hesapla')
  hesapla(@Body() dto: RotaHesaplaDto) {
    return this.service.hesapla(dto);
    
  }
    // POST /rota: rotayı isimle kaydeder.
  @Post()
  kaydet(@Body() dto: RotaKaydetDto, @Req() req: { user: { sub: string } }) {
    return this.service.kaydet(req.user.sub, dto);
  }

  // GET /rota/benim: kendi rotalarının listesi.
  @Get('benim')
  benimkiler(@Req() req: { user: { sub: string } }) {
    return this.service.benimkiler(req.user.sub);
  }

    // GET /rota/populer: herkesin rotaları, en yüksek puanlı üstte.
  @Get('populer')
  populer(@Req() req: { user: { sub: string } }) {
    return this.service.populer(req.user.sub);
  }

    // GET /rota/yakin?boylam=..&enlem=..&yaricapM=..: çevredeki rotalar, en yüksek puanlı üstte.
  @Get('yakin')
  yakin(@Query() dto: RotaYakinDto, @Req() req: { user: { sub: string } }) {
    return this.service.yakin(req.user.sub, dto);
  }
  
  // POST /rota/<numara>/oy: rotaya 1-5 arası yıldız verir.
  @Post(':id/oy')
  oyVer(@Param('id') id: string, @Body() dto: OyDto, @Req() req: { user: { sub: string } }) {
    return this.service.oyVer(req.user.sub, id, dto.deger);
  }


  // GET /rota/<numara>: tek rota. 'benim'in altında durmalı, yoksa 'benim' yazısını numara sanar.
  @Get(':id')
  getir(@Param('id') id: string) {
    return this.service.getir(id);
  }
}