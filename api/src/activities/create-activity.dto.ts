import { IsIn, IsInt, IsISO8601, IsObject, IsOptional, Max, Min } from 'class-validator';


export class CreateActivityDto {
  @IsIn(['walk'])
  type?: 'walk' | 'bike';


  @IsISO8601()
  startedAt: string;


  @IsInt()
  @Min(1)
  @Max(86400)
  durationSec: number;

  @IsInt()
  @Min(0)
  @Max(200000)
  steps?: number;

  @IsInt()
  @Min(0)
  distanceM: number;



  @IsOptional()
  @IsObject()
  path?: { type: 'LineString'; coordinates: number[][] };
}