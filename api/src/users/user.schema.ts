// Veri tabanındaki kullanıcı kaydının şekli.
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class User {
  // Benzersiz ve küçük harfli, aynı e-postayla iki hesap açılamaz.
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  // Şifrenin kendisi değil, karıştırılmış hâli.
  passwordHash: string;

  @Prop({ required: true, trim: true })
  name: string;

  // Kalori hesabında kullanılır.
  @Prop({ default: 70 })
  weightKg: number;

  // Şehir sıralamasında kullanılır.
  @Prop({ default: 'Erzincan' })
  city: string;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);