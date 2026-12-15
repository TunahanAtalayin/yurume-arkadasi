import { Controller } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { Body, Post, Get } from '@nestjs/common';
import { CreateActivityDto } from './create-activity.dto';  
@Controller('activities')
export class ActivitiesController {
  constructor(private readonly service: ActivitiesService) {}

  @Post()
  create(@Body() body: CreateActivityDto) {
    return this.service.create(body);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}

