import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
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
  AdminPaymentSettingsDto,
  CreateStaffDto,
  CreateSupportTicketDto,
  UpdateAppearanceSettingsDto,
  UpdateGeneralSettingsDto,
  UpdateNotificationSettingsDto,
  UpdatePropertySettingsDto,
  UpdateStaffDto,
  UpdateSupportTicketStatusDto,
} from './dto/settings.dto.js';

@Controller('admin/settings')
@UseFilters(SettingsExceptionFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.SUPER_ADMIN)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getAll(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getAllSettings(user);
  }

  @Patch('general')
  updateGeneral(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: UpdateGeneralSettingsDto,
  ) {
    return this.settingsService.updateGeneralSettings(user, dto);
  }

  @Patch('property')
  updateProperty(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: UpdatePropertySettingsDto,
  ) {
    return this.settingsService.updatePropertySettings(user, dto);
  }

  @Get('payment')
  getPayment(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getPaymentSettings(user);
  }

  @Patch('payment')
  updatePayment(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: AdminPaymentSettingsDto,
  ) {
    return this.settingsService.updatePaymentSettings(user, dto);
  }

  @Get('notifications')
  getNotifications(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getNotificationSettings(user);
  }

  @Patch('notifications')
  updateNotifications(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: UpdateNotificationSettingsDto,
  ) {
    return this.settingsService.updateNotificationSettings(user, dto);
  }

  @Get('staff')
  listStaff(
    @CurrentUser() user: SettingsUserContext,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.settingsService.listStaff(user, { search, role });
  }

  @Get('staff/:id')
  getStaff(
    @CurrentUser() user: SettingsUserContext,
    @Param('id') id: string,
  ) {
    return this.settingsService.getStaffById(user, id);
  }

  @Post('staff')
  createStaff(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: CreateStaffDto,
  ) {
    return this.settingsService.createStaff(user, dto);
  }

  @Patch('staff/:id')
  updateStaff(
    @CurrentUser() user: SettingsUserContext,
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.settingsService.updateStaff(user, id, dto);
  }

  @Delete('staff/:id')
  deleteStaff(
    @CurrentUser() user: SettingsUserContext,
    @Param('id') id: string,
  ) {
    return this.settingsService.deleteStaff(user, id);
  }

  @Get('appearance')
  getAppearance(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getAppearance(user);
  }

  @Patch('appearance')
  updateAppearance(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: UpdateAppearanceSettingsDto,
  ) {
    return this.settingsService.updateAppearance(user, dto);
  }

  @Get('security')
  getSecurity(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.getSecurityOverview(user);
  }

  @Get('security/sessions')
  listSessions(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.listSessions(user);
  }

  @Delete('security/sessions/:sessionId')
  revokeSession(
    @CurrentUser() user: SettingsUserContext,
    @Param('sessionId') sessionId: string,
  ) {
    return this.settingsService.revokeSession(user, sessionId);
  }

  @Delete('security/sessions')
  logoutAll(
    @CurrentUser() user: SettingsUserContext,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.settingsService.logoutAllDevices(user, req, res);
  }

  @Post('support')
  createSupport(
    @CurrentUser() user: SettingsUserContext,
    @Body() dto: CreateSupportTicketDto,
  ) {
    return this.settingsService.createSupportTicket(user, dto);
  }

  @Get('support')
  listSupport(@CurrentUser() user: SettingsUserContext) {
    return this.settingsService.listSupportTickets(user);
  }

  @Get('support/:id')
  getSupport(
    @CurrentUser() user: SettingsUserContext,
    @Param('id') id: string,
  ) {
    return this.settingsService.getSupportTicket(user, id);
  }

  @Patch('support/:id/status')
  @Roles(Role.SUPER_ADMIN)
  updateSupportStatus(
    @CurrentUser() user: SettingsUserContext,
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketStatusDto,
  ) {
    return this.settingsService.updateSupportTicketStatus(user, id, dto);
  }
}
