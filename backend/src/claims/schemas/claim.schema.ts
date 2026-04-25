import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum ClaimStatus {
  Pending = 'Pending',
  InReview = 'InReview',
  Finished = 'Finished',
  Canceled = 'Canceled',
}

export enum DamageSeverity {
  Low = 'low',
  Mid = 'mid',
  High = 'high',
}

@Schema({ _id: true })
export class Damage {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  part!: string;

  @Prop({ required: true, enum: DamageSeverity })
  severity!: DamageSeverity;

  @Prop({ required: true, trim: true })
  imageUrl!: string;

  @Prop({ required: true, min: 0 })
  price!: number;

  @Prop({ required: true, min: 1, max: 10 })
  score!: number;
}

export const DamageSchema = SchemaFactory.createForClass(Damage);

@Schema({ timestamps: true })
export class Claim {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, trim: true })
  description!: string;

  @Prop({
    required: true,
    enum: ClaimStatus,
    default: ClaimStatus.Pending,
  })
  status!: ClaimStatus;

  @Prop({ required: true, default: 0, min: 0 })
  totalAmount!: number;

  @Prop({ type: [DamageSchema], default: [] })
  damages!: Damage[];
}

export type ClaimDocument = HydratedDocument<Claim>;

export const ClaimSchema = SchemaFactory.createForClass(Claim);
