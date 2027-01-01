// Yakındaki rotalar isteğinin kuralları: neredeyim ve kaç metre çevreme bakılsın.
import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class RotaYakinDto {
  // Adresteki değerler yazı olarak gelir, @Type onları sayıya çevirir.
  @Type(() => Number) @IsNumber() @Min(-180) @Max(180)
  boylam: number;

  @Type(() => Number) @IsNumber() @Min(-90) @Max(90)
  enlem: number;

  // En az 100 metre, en çok 50 km.
  @Type(() => Number) @IsNumber() @Min(100) @Max(50000)
  yaricapM: number;
}