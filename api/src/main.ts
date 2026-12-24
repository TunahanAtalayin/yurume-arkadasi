// Sunucunun başladığı dosya.
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Gelen her veriyi DTO kurallarıyla denetler. whitelist: DTO'da olmayan alanları siler.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  // PORT verilmemişse 3000 numaralı kapıyı dinler.
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
