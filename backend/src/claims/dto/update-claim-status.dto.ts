import { IsEnum } from 'class-validator';
import { ClaimStatus } from '../schemas/claim.schema';

export class UpdateClaimStatusDto {
  @IsEnum(ClaimStatus)
  status!: ClaimStatus;
}
