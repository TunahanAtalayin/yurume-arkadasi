// Veri tabanındaki yürüyüş ilanının şekli.
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'walkPosts' })
export class Ilan {
  // İlanı açan kişi.
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  baslik: string;

  // Buluşma yeri, yazıyla: "Kale girişi" gibi.
  @Prop({ required: true, trim: true })
  yer: string;

  // Yürüyüşün günü ve saati.
  @Prop({ required: true })
  zaman: Date;

  @Prop({ default: '', trim: true })
  aciklama: string;

  // İlanı açanın şehri. İlanı sadece bu şehirdekiler görür.
  @Prop({ required: true })
  sehir: string;

  // İstenirse ilana eklenen kayıtlı rota.
  @Prop({ type: Types.ObjectId, ref: 'Rota' })
  rotaId?: Types.ObjectId;

  // "Katılıyorum" diyenler.
  @Prop({ type: [Types.ObjectId], default: [] })
  katilanlar: Types.ObjectId[];
}

export const IlanSchema = SchemaFactory.createForClass(Ilan);
// Liste hep şehre ve zamana göre aranıyor, bu indeks onu hızlandırır.
IlanSchema.index({ sehir: 1, zaman: 1 });