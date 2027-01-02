// Ana modül: bütün parçaları birleştirir ve veri tabanına bağlanır.
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ActivitiesModule } from './activities/activities.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { RotaModule } from './rota/rota.module';
import { GorusModule } from './gorus/gorus.module';
import { IlanModule } from './ilan/ilan.module';
@Module({
  imports: [
    // .env dosyasını okur, isGlobal ile her modülde kullanılabilir yapar.
    ConfigModule.forRoot({ isGlobal: true }),
    // MongoDB Atlas'a bağlanır. Adres .env içindeki MONGODB_URI'den gelir.
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI'),
      }),
    }),
    ActivitiesModule,
    UsersModule,
    AuthModule,
    RotaModule,
    // Rota üzerindeki görüş noktaları.
    GorusModule,
    // Yürüyüş ilanları.
    IlanModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
