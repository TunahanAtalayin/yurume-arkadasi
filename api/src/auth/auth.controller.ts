// /auth ile başlayan adresleri karşılar. Buralar jeton istemez.
import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './register.dto';
import { LoginDto } from './login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /auth/register: yeni hesap açar.
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  // POST /auth/login: giriş yapar.
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }
}