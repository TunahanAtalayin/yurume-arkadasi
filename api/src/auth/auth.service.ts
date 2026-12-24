// Kayıt ve girişin asıl işleri: şifre karıştırma, karşılaştırma, jeton üretme.
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './register.dto';
import { LoginDto } from './login.dto';

@Injectable()
export class AuthService {
  constructor(private users: UsersService, private jwt: JwtService) {}

  // Jetonu üretir, kullanıcının gösterilebilir bilgisiyle birlikte döner.
  private async yanit(user: { id: string; email: string; name: string; weightKg: number; city: string }) {
    const access_token = await this.jwt.signAsync({ sub: user.id, email: user.email });
    return {
      access_token,
      user: { id: user.id, email: user.email, name: user.name, weightKg: user.weightKg, city: user.city },
    };
  }

  // Yeni hesap. Aynı e-posta varsa 409 döner.
  async register(dto: RegisterDto) {
    const varMi = await this.users.findByEmail(dto.email);
    if (varMi) throw new ConflictException('Bu e-posta zaten kayıtlı');
    // Şifre düz yazı saklanmaz, bcrypt ile geri çevrilemez biçimde karıştırılır.
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
      weightKg: dto.weightKg,
      city: dto.city,
    });
    return this.yanit(user);
  }

  // Giriş. Şifre tutmazsa 401 döner.
  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email);
    const dogru = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    // E-posta mı şifre mi yanlış söylenmez, kayıtlı e-postalar anlaşılmasın.
    if (!user || !dogru) throw new UnauthorizedException('E-posta ya da şifre hatalı');
    return this.yanit(user);
  }
}