import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';
import { DamageSeverity } from '../schemas/claim.schema';

export class CreateDamageDto {
  @IsString()
  @IsNotEmpty()
  part!: string;

  @IsEnum(DamageSeverity)
  severity!: DamageSeverity;

  @IsString()
  @IsNotEmpty()
  @IsUrl()
  imageUrl!: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  score!: number;
}
