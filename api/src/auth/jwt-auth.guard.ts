// Kapı görevlisi: jetonu olmayan ya da jetonu bozuk olan isteği geri çevirir.
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    // Jeton 'Authorization: Bearer ...' başlığında gelir.
    const header: string | undefined = req.headers['authorization'];
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Giriş gerekli');
    try {
      // İmza sağlamsa jetonun içindeki bilgi isteğe eklenir: sub = kullanıcı numarası.
      req.user = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Geçersiz ya da süresi dolmuş jeton');
    }
    return true;
  }
}