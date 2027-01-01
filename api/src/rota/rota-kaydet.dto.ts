// Rota kaydetme isteğinin kuralları: iki nokta + rotanın adı.
import { IsString, MaxLength, MinLength } from 'class-validator';
import { RotaHesaplaDto } from './rota-hesapla.dto';


// extends: iki noktanın kurallarını RotaHesaplaDto'dan aynen alır.
export class RotaKaydetDto extends RotaHesaplaDto {
  @IsString() @MinLength(2) @MaxLength(60)
  ad: string;
}