// İlan açma isteğinin kuralları.
import { IsISO8601, IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class IlanAcDto {
  @IsString() @MinLength(3) @MaxLength(80)
  baslik: string;

  @IsString() @MinLength(2) @MaxLength(100)
  yer: string;

  // Gün ve saat, ISO biçiminde tarih yazısı.
  @IsISO8601()
  zaman: string;

  // Açıklama ve rota isteğe bağlı.
  @IsOptional() @IsString() @MaxLength(300)
  aciklama?: string;

  @IsOptional() @IsMongoId()
  rotaId?: string;
}