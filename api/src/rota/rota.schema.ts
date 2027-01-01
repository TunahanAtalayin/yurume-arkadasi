// Veri tabanındaki kayıtlı rotanın şekli.
import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'routes' })
export class Rota {
  // Rotayı kaydeden kişi.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  ad: string;

  // Başlangıç noktası ayrı durur, "yakınımdaki rotalar" buna bakacak.
  @Prop(raw({
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  }))
  baslangic: { type: string; coordinates: number[] };

  // Yolun tamamı. Nokta sırası [boylam, enlem].
  @Prop(raw({
    type: { type: String, enum: ['LineString'], required: true },
    coordinates: { type: [[Number]], required: true },
  }))
  yol: { type: string; coordinates: number[][] };

  @Prop({ required: true })
  mesafeM: number;

  @Prop({ required: true })
  sureSn: number;

  // Yıldızların ortalaması ve oy sayısı. Sıralarken her seferinde oyları saymamak için burada durur.
  @Prop({ default: 0 })
  puan: number;

  @Prop({ default: 0 })
  oySayisi: number;
}

export const RotaSchema = SchemaFactory.createForClass(Rota);
// Harita araması için özel indeks: "şu noktanın 2 km çevresi" gibi sorular.
RotaSchema.index({ baslangic: '2dsphere' });