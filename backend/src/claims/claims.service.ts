import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, Model } from 'mongoose';
import { CreateClaimDto } from './dto/create-claim.dto';
import { CreateDamageDto } from './dto/create-damage.dto';
import { UpdateDamageDto } from './dto/update-damage.dto';
import { UpdateClaimStatusDto } from './dto/update-claim-status.dto';
import { Claim, ClaimDocument, ClaimStatus } from './schemas/claim.schema';
import { DefaultClaimStatusTransitionStrategy } from './strategies/claim-status-transition.strategy';

@Injectable()
export class ClaimsService {
  constructor(
    @InjectModel(Claim.name)
    private readonly claimModel: Model<ClaimDocument>,
    private readonly statusStrategy: DefaultClaimStatusTransitionStrategy,
  ) {}

  async create(createClaimDto: CreateClaimDto): Promise<Claim> {
    const claim = new this.claimModel({
      ...createClaimDto,
      status: ClaimStatus.Pending,
      totalAmount: 0,
      damages: [],
    });

    return claim.save();
  }

  async findAll(): Promise<Claim[]> {
    return this.claimModel.find().sort({ createdAt: -1 }).exec();
  }

  async findById(id: string): Promise<Claim> {
    const claim = await this.claimModel.findById(id).exec();

    if (!claim) {
      throw new NotFoundException(`Claim with id ${id} not found`);
    }

    return claim;
  }

  async addDamage(
    id: string,
    createDamageDto: CreateDamageDto,
  ): Promise<Claim> {
    const claim = await this.claimModel.findById(id).exec();

    if (!claim) {
      throw new NotFoundException(`Claim with id ${id} not found`);
    }

    this.ensureClaimIsPending(claim);

    const damage = {
      _id: new Types.ObjectId(),
      part: createDamageDto.part,
      severity: createDamageDto.severity,
      imageUrl: createDamageDto.imageUrl,
      price: createDamageDto.price,
      score: createDamageDto.score,
    };

    claim.damages.push(damage);
    claim.totalAmount = this.calculateTotalAmount(claim.damages);

    return claim.save();
  }

  async updateDamage(
    claimId: string,
    damageId: string,
    updateDamageDto: UpdateDamageDto,
  ): Promise<Claim> {
    const claim = await this.claimModel.findById(claimId).exec();

    if (!claim) {
      throw new NotFoundException(`Claim with id ${claimId} not found`);
    }

    this.ensureClaimIsPending(claim);

    const damage = claim.damages.find(
      (currentDamage) => currentDamage._id?.toString() === damageId,
    );

    if (!damage) {
      throw new NotFoundException(`Damage with id ${damageId} not found`);
    }

    if (updateDamageDto.part !== undefined) damage.part = updateDamageDto.part;
    if (updateDamageDto.severity !== undefined)
      damage.severity = updateDamageDto.severity;
    if (updateDamageDto.imageUrl !== undefined)
      damage.imageUrl = updateDamageDto.imageUrl;
    if (updateDamageDto.price !== undefined)
      damage.price = updateDamageDto.price;
    if (updateDamageDto.score !== undefined)
      damage.score = updateDamageDto.score;

    claim.totalAmount = this.calculateTotalAmount(claim.damages);

    return claim.save();
  }

  async deleteDamage(claimId: string, damageId: string): Promise<Claim> {
    const claim = await this.claimModel.findById(claimId).exec();

    if (!claim) {
      throw new NotFoundException(`Claim with id ${claimId} not found`);
    }

    this.ensureClaimIsPending(claim);

    const damageExists = claim.damages.some(
      (damage) => damage._id?.toString() === damageId,
    );

    if (!damageExists) {
      throw new NotFoundException(`Damage with id ${damageId} not found`);
    }

    claim.damages = claim.damages.filter(
      (damage) => damage._id?.toString() !== damageId,
    );

    claim.totalAmount = this.calculateTotalAmount(claim.damages);

    return claim.save();
  }

  async updateStatus(
    id: string,
    updateClaimStatusDto: UpdateClaimStatusDto,
  ): Promise<Claim> {
    const claim = await this.claimModel.findById(id).exec();

    if (!claim) {
      throw new NotFoundException(`Claim with id ${id} not found`);
    }

    this.statusStrategy.validate(claim, updateClaimStatusDto.status);

    claim.status = updateClaimStatusDto.status;

    return claim.save();
  }

  private ensureClaimIsPending(claim: Claim): void {
    if (claim.status !== ClaimStatus.Pending) {
      throw new BadRequestException(
        'Damages can only be managed when the claim is Pending',
      );
    }
  }

  private calculateTotalAmount(damages: { price: number }[]): number {
    return damages.reduce((total, damage) => total + damage.price, 0);
  }
}
