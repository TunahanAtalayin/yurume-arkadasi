// Kayıt verisinin kuralları.
import { IsEmail, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(2)
  name: string;

  // Kilo gelmezse veri tabanındaki varsayılan (70) kullanılır.
  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(250)
  weightKg?: number;

  // Şehir gelmezse varsayılan Erzincan olur.
  @IsOptional()
  @IsString()
  city?: string;
}