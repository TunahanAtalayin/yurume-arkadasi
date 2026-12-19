import { Prop, Schema,SchemaFactory, raw } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Activity {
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

  @Prop(raw({
    type: { type: String, enum: ['LineString'], default: 'LineString' },
    coordinates: { type: [[Number]], default: [] },
  }))
  path: Record<string, any>;
}

export type ActivityDocument = HydratedDocument<Activity>;
export const ActivitySchema = SchemaFactory.createForClass(Activity);