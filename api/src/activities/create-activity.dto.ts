// Telefondan gelen yürüyüş verisinin kuralları. Uymayan istek 400 alır.
import { IsIn, IsInt, IsISO8601, IsObject, IsOptional, Max, Min } from 'class-validator';


export class CreateActivityDto {
  @IsIn(['walk'])
  type?: 'walk' | 'bike';


  // Başlangıç zamanı, ISO biçiminde tarih yazısı.
  @IsISO8601()
  startedAt: string;


  @IsInt()
  @Min(1)
  // 86400 saniye = 24 saat.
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
  // Rota isteğe bağlı, GPS nokta bulamamış olabilir.
  path?: { type: 'LineString'; coordinates: number[][] };
}