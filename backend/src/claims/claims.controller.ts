import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CreateClaimDto } from './dto/create-claim.dto';
import { CreateDamageDto } from './dto/create-damage.dto';
import { UpdateDamageDto } from './dto/update-damage.dto';
import { UpdateClaimStatusDto } from './dto/update-claim-status.dto';
import { ClaimsService } from './claims.service';
import { Claim } from './schemas/claim.schema';

@Controller('claims')
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Post()
  async create(@Body() createClaimDto: CreateClaimDto): Promise<Claim> {
    return this.claimsService.create(createClaimDto);
  }

  @Get()
  async findAll(): Promise<Claim[]> {
    return this.claimsService.findAll();
  }

  @Get(':id')
  async findById(@Param('id') id: string): Promise<Claim> {
    return this.claimsService.findById(id);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() updateClaimStatusDto: UpdateClaimStatusDto,
  ): Promise<Claim> {
    return this.claimsService.updateStatus(id, updateClaimStatusDto);
  }

  @Post(':id/damages')
  async addDamage(
    @Param('id') id: string,
    @Body() createDamageDto: CreateDamageDto,
  ): Promise<Claim> {
    return this.claimsService.addDamage(id, createDamageDto);
  }

  @Patch(':claimId/damages/:damageId')
  async updateDamage(
    @Param('claimId') claimId: string,
    @Param('damageId') damageId: string,
    @Body() updateDamageDto: UpdateDamageDto,
  ): Promise<Claim> {
    return this.claimsService.updateDamage(claimId, damageId, updateDamageDto);
  }

  @Delete(':claimId/damages/:damageId')
  async deleteDamage(
    @Param('claimId') claimId: string,
    @Param('damageId') damageId: string,
  ): Promise<Claim> {
    return this.claimsService.deleteDamage(claimId, damageId);
  }
}
