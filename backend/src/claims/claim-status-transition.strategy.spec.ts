import { BadRequestException } from '@nestjs/common';
import { ClaimStatus, DamageSeverity } from './schemas/claim.schema';
import { DefaultClaimStatusTransitionStrategy } from './strategies/claim-status-transition.strategy';

describe('DefaultClaimStatusTransitionStrategy', () => {
  let strategy: DefaultClaimStatusTransitionStrategy;

  beforeEach(() => {
    strategy = new DefaultClaimStatusTransitionStrategy();
  });

  it('should allow cancel when claim is Pending', () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [],
      description: 'Short description',
    };

    expect(() =>
      strategy.validate(claim as any, ClaimStatus.Canceled),
    ).not.toThrow();
  });

  it('should block cancel when claim is not Pending', () => {
    const claim = {
      status: ClaimStatus.InReview,
      damages: [],
      description: 'Short description',
    };

    expect(() => strategy.validate(claim as any, ClaimStatus.Canceled)).toThrow(
      BadRequestException,
    );
  });

  it('should block finish when high severity exists and description is short', () => {
    const claim = {
      status: ClaimStatus.Pending,
      description: 'Too short',
      damages: [
        {
          severity: DamageSeverity.High,
        },
      ],
    };

    expect(() => strategy.validate(claim as any, ClaimStatus.Finished)).toThrow(
      BadRequestException,
    );
  });

  it('should allow finish when description is long enough', () => {
    const claim = {
      status: ClaimStatus.Pending,
      description:
        'This description is intentionally longer than one hundred characters so the claim can be finished correctly without errors.',
      damages: [
        {
          severity: DamageSeverity.High,
        },
      ],
    };

    expect(() =>
      strategy.validate(claim as any, ClaimStatus.Finished),
    ).not.toThrow();
  });
});
