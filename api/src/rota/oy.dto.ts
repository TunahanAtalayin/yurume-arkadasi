// Oy verme isteğinin kuralı: 1 ile 5 arası tam yıldız.
import { IsInt, Max, Min } from 'class-validator';

export class OyDto {
  @IsInt() @Min(1) @Max(5)
  deger: number;
}