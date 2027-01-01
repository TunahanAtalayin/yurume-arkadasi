// Rota üzerindeki bir görüş noktasının (view point) şekli.
import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'viewPoints' })
export class Gorus {
  // Hangi rotanın üzerinde? index: bir rotanın noktalarını hızlı bulmak için.
  @Prop({ type: Types.ObjectId, ref: 'Rota', required: true, index: true })
  rotaId: Types.ObjectId;

  // Noktayı ekleyen kişi.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  // Yeri. Sıra [boylam, enlem].
  @Prop(raw({
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  }))
  konum: { type: string; coordinates: number[] };

  @Prop({ required: true, trim: true })
  aciklama: string;
}

export const GorusSchema = SchemaFactory.createForClass(Gorus);
