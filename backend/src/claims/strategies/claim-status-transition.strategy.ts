import { BadRequestException, Injectable } from '@nestjs/common';
import { Claim, ClaimStatus, DamageSeverity } from '../schemas/claim.schema';

export interface ClaimStatusTransitionStrategy {
  validate(claim: Claim, targetStatus: ClaimStatus): void;
}

@Injectable()
export class DefaultClaimStatusTransitionStrategy implements ClaimStatusTransitionStrategy {
  validate(claim: Claim, targetStatus: ClaimStatus): void {
    if (targetStatus === ClaimStatus.Canceled) {
      this.validateCancelTransition(claim);
    }

    if (targetStatus === ClaimStatus.Finished) {
      this.validateFinishTransition(claim);
    }
  }

  private validateCancelTransition(claim: Claim): void {
    if (claim.status !== ClaimStatus.Pending) {
      throw new BadRequestException(
        'A claim can only be canceled from Pending status',
      );
    }
  }

  private validateFinishTransition(claim: Claim): void {
    const hasHighSeverityDamage = claim.damages.some(
      (damage) => damage.severity === DamageSeverity.High,
    );

    if (hasHighSeverityDamage && claim.description.length <= 100) {
      throw new BadRequestException(
        'Claims with high severity damages require a description longer than 100 characters to be finished',
      );
    }
  }
}
