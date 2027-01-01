// Rota isteğinin kuralları: başlangıç ve bitiş noktası.
import { IsNumber, Max, Min } from 'class-validator';


export class RotaHesaplaDto {
  // Boylam -180 ile 180, enlem -90 ile 90 arasında olmalı.
  @IsNumber() @Min(-180) @Max(180)
  basBoylam: number;

  @IsNumber() @Min(-90) @Max(90)
  basEnlem: number;

  @IsNumber() @Min(-180) @Max(180)
  bitBoylam: number;

  @IsNumber() @Min(-90) @Max(90)
  bitEnlem: number;
}