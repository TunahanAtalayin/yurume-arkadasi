// users koleksiyonuyla konuşan dosya: ekleme ve bulma.
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  // Yeni kullanıcı ekler. Şifre buraya karıştırılmış olarak gelir.
  create(data: { email: string; passwordHash: string; name: string; weightKg?: number; city?: string }) {
    return this.userModel.create(data);
  }

  // Girişte ve kayıtta kullanılır. E-postayı küçük harfe çevirip arar.
  findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  // Jetondaki kullanıcı numarasıyla kişiyi bulur.
  findById(id: string) {
    return this.userModel.findById(id).exec();
  }
}