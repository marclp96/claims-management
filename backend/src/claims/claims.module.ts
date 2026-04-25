import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Claim, ClaimSchema } from './schemas/claim.schema';
import { ClaimsController } from './claims.controller';
import { ClaimsService } from './claims.service';
import { DefaultClaimStatusTransitionStrategy } from './strategies/claim-status-transition.strategy';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Claim.name,
        schema: ClaimSchema,
      },
    ]),
  ],
  controllers: [ClaimsController],
  providers: [ClaimsService, DefaultClaimStatusTransitionStrategy],
})
export class ClaimsModule {}
