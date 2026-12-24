import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './create-activity.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private readonly service: ActivitiesService) {}

  @Post()
  create(@Body() body: CreateActivityDto, @Req() req: { user: { sub: string } }) {
    return this.service.create(req.user.sub, body);
  }

  @Get()
  findMine(@Req() req: { user: { sub: string } }) {
    return this.service.findMine(req.user.sub);
  }

  @Get('ozet')
  ozet(@Req() req: { user: { sub: string } }) {
    return this.service.ozet(req.user.sub);
}
}