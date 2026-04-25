import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { ClaimsService } from './claims.service';
import { Claim, ClaimStatus, DamageSeverity } from './schemas/claim.schema';
import { DefaultClaimStatusTransitionStrategy } from './strategies/claim-status-transition.strategy';

describe('ClaimsService', () => {
  let service: ClaimsService;

  const mockClaimModelConstructor = jest.fn();

  const mockClaimModel = Object.assign(mockClaimModelConstructor, {
    find: jest.fn(),
    findById: jest.fn(),
  });

  beforeEach(async () => {
    mockClaimModelConstructor.mockImplementation(
      (data: Record<string, unknown>) => {
        const documentMock = {
          ...data,
          save: jest.fn(),
        };

        documentMock.save.mockResolvedValue(documentMock);

        return documentMock;
      },
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClaimsService,
        DefaultClaimStatusTransitionStrategy,
        {
          provide: getModelToken(Claim.name),
          useValue: mockClaimModel,
        },
      ],
    }).compile();

    service = module.get<ClaimsService>(ClaimsService);

    jest.clearAllMocks();
  });

  it('should create a claim with Pending status, empty damages and totalAmount 0', async () => {
    const dto = {
      title: 'Broken windshield',
      description: 'Customer reported front glass damage after storm.',
    };

    const result = await service.create(dto);

    expect(mockClaimModelConstructor).toHaveBeenCalledWith({
      ...dto,
      status: ClaimStatus.Pending,
      totalAmount: 0,
      damages: [],
    });

    expect(result).toEqual({
      ...dto,
      status: ClaimStatus.Pending,
      totalAmount: 0,
      damages: [],
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      save: expect.any(Function),
    });
  });

  it('should return all claims sorted by creation date', async () => {
    const claims = [{ title: 'Claim 1' }];

    mockClaimModel.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(claims),
      }),
    });

    await expect(service.findAll()).resolves.toEqual(claims);
  });

  it('should return claim by id', async () => {
    const claim = {
      _id: 'claim-id',
      title: 'Broken windshield',
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(service.findById('claim-id')).resolves.toEqual(claim);
  });

  it('should throw NotFoundException when claim does not exist', async () => {
    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.findById('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should add a damage and recalculate total amount', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [],
      totalAmount: 0,
      save: jest.fn(),
    };

    claim.save.mockResolvedValue(claim);

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    const result = await service.addDamage('claim-id', {
      part: 'Front bumper',
      severity: DamageSeverity.High,
      imageUrl: 'https://example.com/bumper.jpg',
      price: 450,
      score: 8,
    });

    expect(result.totalAmount).toBe(450);
    expect(result.damages).toHaveLength(1);
    expect(claim.save).toHaveBeenCalled();
  });

  it('should throw NotFoundException when adding damage to a missing claim', async () => {
    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.addDamage('missing-claim-id', {
        part: 'Front bumper',
        severity: DamageSeverity.High,
        imageUrl: 'https://example.com/bumper.jpg',
        price: 450,
        score: 8,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should block adding damage when claim is not Pending', async () => {
    const claim = {
      status: ClaimStatus.InReview,
      damages: [],
      save: jest.fn(),
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(
      service.addDamage('claim-id', {
        part: 'Door',
        severity: DamageSeverity.Low,
        imageUrl: 'https://example.com/door.jpg',
        price: 100,
        score: 4,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should update a damage and recalculate total amount', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [
        {
          _id: { toString: () => 'damage-id' },
          part: 'Front bumper',
          severity: DamageSeverity.High,
          imageUrl: 'https://example.com/bumper.jpg',
          price: 450,
          score: 8,
        },
      ],
      totalAmount: 450,
      save: jest.fn(),
    };

    claim.save.mockResolvedValue(claim);

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    const result = await service.updateDamage('claim-id', 'damage-id', {
      part: 'Updated bumper',
      severity: DamageSeverity.Mid,
      imageUrl: 'https://example.com/updated.jpg',
      price: 999,
      score: 10,
    });

    expect(result.damages[0].part).toBe('Updated bumper');
    expect(result.damages[0].severity).toBe(DamageSeverity.Mid);
    expect(result.damages[0].imageUrl).toBe('https://example.com/updated.jpg');
    expect(result.damages[0].price).toBe(999);
    expect(result.damages[0].score).toBe(10);
    expect(result.totalAmount).toBe(999);
    expect(claim.save).toHaveBeenCalled();
  });

  it('should throw NotFoundException when updating damage in a missing claim', async () => {
    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.updateDamage('missing-claim-id', 'damage-id', {
        price: 999,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should block updating damage when claim is not Pending', async () => {
    const claim = {
      status: ClaimStatus.Finished,
      damages: [],
      save: jest.fn(),
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(
      service.updateDamage('claim-id', 'damage-id', {
        price: 999,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should throw NotFoundException when updating a missing damage', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [],
      save: jest.fn(),
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(
      service.updateDamage('claim-id', 'missing-damage-id', {
        price: 999,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should delete a damage and recalculate total amount', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [
        {
          _id: { toString: () => 'damage-id' },
          part: 'Front bumper',
          price: 450,
        },
        {
          _id: { toString: () => 'other-damage-id' },
          part: 'Door',
          price: 100,
        },
      ],
      totalAmount: 550,
      save: jest.fn(),
    };

    claim.save.mockResolvedValue(claim);

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    const result = await service.deleteDamage('claim-id', 'damage-id');

    expect(result.damages).toHaveLength(1);
    expect(result.damages[0]._id?.toString()).toBe('other-damage-id');
    expect(result.totalAmount).toBe(100);
    expect(claim.save).toHaveBeenCalled();
  });

  it('should throw NotFoundException when deleting damage from a missing claim', async () => {
    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.deleteDamage('missing-claim-id', 'damage-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should block deleting damage when claim is not Pending', async () => {
    const claim = {
      status: ClaimStatus.Canceled,
      damages: [],
      save: jest.fn(),
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(
      service.deleteDamage('claim-id', 'damage-id'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should throw NotFoundException when deleting a missing damage', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      damages: [],
      save: jest.fn(),
    };

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    await expect(
      service.deleteDamage('claim-id', 'missing-damage-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should update claim status', async () => {
    const claim = {
      status: ClaimStatus.Pending,
      description:
        'This description is intentionally longer than one hundred characters so the claim can be safely finished.',
      damages: [{ severity: DamageSeverity.High }],
      save: jest.fn(),
    };

    claim.save.mockResolvedValue(claim);

    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    const result = await service.updateStatus('claim-id', {
      status: ClaimStatus.Finished,
    });

    expect(result.status).toBe(ClaimStatus.Finished);
    expect(claim.save).toHaveBeenCalled();
  });

  it('should throw NotFoundException when updating status of a missing claim', async () => {
    mockClaimModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.updateStatus('missing-claim-id', {
        status: ClaimStatus.Finished,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
