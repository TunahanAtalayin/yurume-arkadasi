// Görüş noktası ekleme isteğinin kuralları.
import { IsMongoId, IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class GorusEkleDto {
  // Hangi rotaya ekleniyor.
  @IsMongoId()
  rotaId: string;

  @IsNumber() @Min(-180) @Max(180)
  boylam: number;

  @IsNumber() @Min(-90) @Max(90)
  enlem: number;

  @IsString() @MinLength(2) @MaxLength(200)
  aciklama: string;
}
