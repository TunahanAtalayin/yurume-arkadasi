// Veri tabanındaki yürüyüş kaydının şekli.
import { Prop, Schema,SchemaFactory, raw } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// timestamps: createdAt ve updatedAt alanlarını otomatik ekler.
@Schema({ timestamps: true })
export class Activity {
  // Yürüyüşün sahibi. index, kişiye göre aramayı hızlandırır.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ default: 'walk', enum: ['walk', 'bike'] })
  type: string;

  @Prop({ required: true })
  startedAt: Date;

  @Prop({ required: true })
  durationSec: number;

  @Prop({ default: 0 })
  steps: number;

  @Prop({ required: true })
  distanceM: number;

  @Prop({ default: 0 })
  calories: number;

  // Rota, GeoJSON LineString biçiminde. Nokta sırası [boylam, enlem].
  @Prop(raw({
    type: { type: String, enum: ['LineString'], default: 'LineString' },
    coordinates: { type: [[Number]], default: [] },
  }))
  path: Record<string, any>;
}

export type ActivityDocument = HydratedDocument<Activity>;
export const ActivitySchema = SchemaFactory.createForClass(Activity);