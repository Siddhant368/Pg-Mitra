import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/jwt-auth.guard.js';
import { RolesGuard } from '../../common/roles.guard.js';
import { Roles } from '../../common/roles.decorator.js';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { Role } from '../../users/user.schema.js';
import { PaymentSettingsService } from '../services/payment-settings.service.js';
import { UpdatePaymentSettingsDto } from '../dto/payment-settings.dto.js';
import type { AuthUserContext } from '../services/payments-core.service.js';

@Controller('payments/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.SUPER_ADMIN)
export class PaymentSettingsController {
  constructor(private readonly settingsService: PaymentSettingsService) {}

  @Get()
  getSettings(
    @CurrentUser() user: AuthUserContext,
    @Query('pgId') pgId?: string,
  ) {
    return this.settingsService.getSettings(user, pgId);
  }

  @Patch()
  updateSettings(
    @CurrentUser() user: AuthUserContext,
    @Body() dto: UpdatePaymentSettingsDto,
    @Query('pgId') pgId?: string,
  ) {
    return this.settingsService.updateSettings(user, dto, pgId);
  }
}
