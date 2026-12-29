import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { Role } from '../users/user.schema.js';
import { SettingsExceptionFilter } from './filters/settings-exception.filter.js';
import {
  SettingsService,
  type SettingsUserContext,
} from './settings.service.js';
import {
  AdminChangePasswordDto,
  UpdateAdminProfileDto,
} from './dto/settings.dto.js';

@Controller('admin/profile')
@UseFilters(SettingsExceptionFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.SUPER_ADMIN)
export class AdminProfileController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getProfile(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getProfile(user);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: UpdateAdminProfileDto,
  ) {
    return this.settingsService.updateProfile(user, dto);
  }

  @Patch('password')
  changePassword(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: AdminChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.settingsService.changePassword(user, dto, req, res);
  }
}
