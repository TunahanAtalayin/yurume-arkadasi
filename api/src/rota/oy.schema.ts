// Bir kişinin bir rotaya verdiği oy.
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'routeVotes' })
export class Oy {
  @Prop({ type: Types.ObjectId, ref: 'Rota', required: true })
  rotaId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  // Verilen yıldız, 1 ile 5 arası.
  @Prop({ required: true, min: 1, max: 5 })
  deger: number;
}

export const OySchema = SchemaFactory.createForClass(Oy);
// Aynı kişi aynı rotaya ikinci bir oy kaydı açamaz. Kuralı veri tabanı uygular.
OySchema.index({ rotaId: 1, userId: 1 }, { unique: true });


