import { Test, TestingModule } from '@nestjs/testing';
import { ClaimsController } from './claims.controller';
import { ClaimsService } from './claims.service';
import { ClaimStatus, DamageSeverity } from './schemas/claim.schema';

describe('ClaimsController', () => {
  let controller: ClaimsController;

  const mockClaimsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    updateStatus: jest.fn(),
    addDamage: jest.fn(),
    updateDamage: jest.fn(),
    deleteDamage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClaimsController],
      providers: [
        {
          provide: ClaimsService,
          useValue: mockClaimsService,
        },
      ],
    }).compile();

    controller = module.get<ClaimsController>(ClaimsController);

    jest.clearAllMocks();
  });

  it('should create a claim', async () => {
    const dto = {
      title: 'Broken windshield',
      description: 'Customer reported front glass damage after storm.',
    };

    const expected = {
      _id: 'claim-id',
      ...dto,
      status: ClaimStatus.Pending,
      totalAmount: 0,
      damages: [],
    };

    mockClaimsService.create.mockResolvedValue(expected);

    await expect(controller.create(dto)).resolves.toEqual(expected);
    expect(mockClaimsService.create).toHaveBeenCalledWith(dto);
  });

  it('should return all claims', async () => {
    const expected = [
      {
        _id: 'claim-id',
        title: 'Broken windshield',
        status: ClaimStatus.Pending,
      },
    ];

    mockClaimsService.findAll.mockResolvedValue(expected);

    await expect(controller.findAll()).resolves.toEqual(expected);
    expect(mockClaimsService.findAll).toHaveBeenCalled();
  });

  it('should return claim by id', async () => {
    const expected = {
      _id: 'claim-id',
      title: 'Broken windshield',
    };

    mockClaimsService.findById.mockResolvedValue(expected);

    await expect(controller.findById('claim-id')).resolves.toEqual(expected);
    expect(mockClaimsService.findById).toHaveBeenCalledWith('claim-id');
  });

  it('should update claim status', async () => {
    const dto = {
      status: ClaimStatus.InReview,
    };

    const expected = {
      _id: 'claim-id',
      status: ClaimStatus.InReview,
    };

    mockClaimsService.updateStatus.mockResolvedValue(expected);

    await expect(controller.updateStatus('claim-id', dto)).resolves.toEqual(
      expected,
    );
    expect(mockClaimsService.updateStatus).toHaveBeenCalledWith(
      'claim-id',
      dto,
    );
  });

  it('should add damage', async () => {
    const dto = {
      part: 'Front bumper',
      severity: DamageSeverity.High,
      imageUrl: 'https://example.com/bumper.jpg',
      price: 450,
      score: 8,
    };

    const expected = {
      _id: 'claim-id',
      damages: [dto],
      totalAmount: 450,
    };

    mockClaimsService.addDamage.mockResolvedValue(expected);

    await expect(controller.addDamage('claim-id', dto)).resolves.toEqual(
      expected,
    );
    expect(mockClaimsService.addDamage).toHaveBeenCalledWith('claim-id', dto);
  });

  it('should update damage', async () => {
    const dto = {
      price: 999,
      score: 10,
    };

    const expected = {
      _id: 'claim-id',
      totalAmount: 999,
    };

    mockClaimsService.updateDamage.mockResolvedValue(expected);

    await expect(
      controller.updateDamage('claim-id', 'damage-id', dto),
    ).resolves.toEqual(expected);

    expect(mockClaimsService.updateDamage).toHaveBeenCalledWith(
      'claim-id',
      'damage-id',
      dto,
    );
  });

  it('should delete damage', async () => {
    const expected = {
      _id: 'claim-id',
      damages: [],
      totalAmount: 0,
    };

    mockClaimsService.deleteDamage.mockResolvedValue(expected);

    await expect(
      controller.deleteDamage('claim-id', 'damage-id'),
    ).resolves.toEqual(expected);

    expect(mockClaimsService.deleteDamage).toHaveBeenCalledWith(
      'claim-id',
      'damage-id',
    );
  });
});
