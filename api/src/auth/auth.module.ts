// Kayıt ve giriş modülü.
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    UsersModule,
    // Jeton ayarı: .env içindeki JWT_SECRET ile imzalanır, 30 gün geçerlidir.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30d' },
      }),
    }),
  ],
  providers: [AuthService],
  controllers: [AuthController],
  // Diğer modüller de jeton kontrolü yapabilsin diye dışarı açılır.
  exports: [AuthService, JwtModule],
})
export class AuthModule {}