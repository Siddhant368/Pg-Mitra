import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/jwt-auth.guard.js';
import { RolesGuard } from '../../common/roles.guard.js';
import { Roles } from '../../common/roles.decorator.js';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { Role } from '../../users/user.schema.js';
import { RentBillService } from '../services/rent-bill.service.js';
import { GenerateBillDto } from '../dto/generate-bill.dto.js';
import { GenerateBulkBillsDto } from '../dto/generate-bulk-bills.dto.js';
import { UpdateBillDto } from '../dto/update-bill.dto.js';
import { DuesQueryDto } from '../dto/dues-query.dto.js';
import type { AuthUserContext } from '../services/payments-core.service.js';

@Controller('payments/bills')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.SUPER_ADMIN)
export class RentBillController {
  constructor(private readonly rentBillService: RentBillService) {}

  @Post('generate')
  generateBill(
    @CurrentUser() user: AuthUserContext,
    @Body() dto: GenerateBillDto,
  ) {
    return this.rentBillService.generateBill(user, dto);
  }

  @Post('generate-bulk')
  generateBulkBills(
    @CurrentUser() user: AuthUserContext,
    @Body() dto: GenerateBulkBillsDto,
  ) {
    return this.rentBillService.generateBulkBills(user, dto);
  }

  @Get()
  findBills(
    @CurrentUser() user: AuthUserContext,
    @Query() query: DuesQueryDto,
  ) {
    return this.rentBillService.findBills(user, query);
  }

  @Get(':id/history')
  getBillHistory(
    @CurrentUser() user: AuthUserContext,
    @Param('id') id: string,
  ) {
    return this.rentBillService.getBillHistory(user, id);
  }

  @Get(':id')
  findBillById(@CurrentUser() user: AuthUserContext, @Param('id') id: string) {
    return this.rentBillService.findBillById(user, id);
  }

  @Patch(':id')
  updateBill(
    @CurrentUser() user: AuthUserContext,
    @Param('id') id: string,
    @Body() dto: UpdateBillDto,
  ) {
    return this.rentBillService.updateBill(user, id, dto);
  }
}
