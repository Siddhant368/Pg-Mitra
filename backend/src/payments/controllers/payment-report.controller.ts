import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/jwt-auth.guard.js';
import { RolesGuard } from '../../common/roles.guard.js';
import { Roles } from '../../common/roles.decorator.js';
import { CurrentUser } from '../../common/current-user.decorator.js';
import { Role } from '../../users/user.schema.js';
import { PaymentReportService } from '../services/payment-report.service.js';
import { DuesQueryDto } from '../dto/dues-query.dto.js';
import { ReportQueryDto } from '../dto/report-query.dto.js';
import type { AuthUserContext } from '../services/payments-core.service.js';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.SUPER_ADMIN)
export class PaymentReportController {
  constructor(private readonly reportService: PaymentReportService) {}

  /* ----------------------------- Student Dues ----------------------------- */
  @Get('dues')
  getStudentDues(
    @CurrentUser() user: AuthUserContext,
    @Query() query: DuesQueryDto,
  ) {
    return this.reportService.getStudentDues(user, query);
  }

  @Get('dues/:residentId')
  getResidentDues(
    @CurrentUser() user: AuthUserContext,
    @Param('residentId') residentId: string,
  ) {
    return this.reportService.getResidentDues(user, residentId);
  }

  /* ------------------------------ Dashboard ------------------------------- */
  @Get('dashboard/summary')
  getDashboardSummary(
    @CurrentUser() user: AuthUserContext,
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Query('pgId') pgId?: string,
  ) {
    return this.reportService.getDashboardSummary(
      user,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
      pgId,
    );
  }

  @Get('dashboard/monthly-collection')
  getMonthlyCollection(
    @CurrentUser() user: AuthUserContext,
    @Query('year') year?: string,
    @Query('pgId') pgId?: string,
  ) {
    return this.reportService.getMonthlyCollection(
      user,
      year ? Number(year) : undefined,
      pgId,
    );
  }

  @Get('dashboard/recent-transactions')
  getRecentTransactions(
    @CurrentUser() user: AuthUserContext,
    @Query('limit') limit?: string,
    @Query('pgId') pgId?: string,
  ) {
    return this.reportService.getRecentTransactions(
      user,
      limit ? Number(limit) : 10,
      pgId,
    );
  }

  /* ------------------------------- Receipts ------------------------------- */
  @Get('receipts')
  getReceipts(
    @CurrentUser() user: AuthUserContext,
    @Query() query: DuesQueryDto,
  ) {
    return this.reportService.getReceipts(user, query);
  }

  @Get('receipts/:receiptNumber')
  getReceiptByNumber(
    @CurrentUser() user: AuthUserContext,
    @Param('receiptNumber') receiptNumber: string,
  ) {
    return this.reportService.getReceiptByNumber(user, receiptNumber);
  }

  /* ------------------------------- Reports -------------------------------- */
  @Get('reports/pending')
  getPendingReport(
    @CurrentUser() user: AuthUserContext,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportService.getStatusBillsReport(user, 'PENDING', query);
  }

  @Get('reports/overdue')
  getOverdueReport(
    @CurrentUser() user: AuthUserContext,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportService.getStatusBillsReport(user, 'OVERDUE', query);
  }

  @Get('reports/payment-methods')
  getPaymentMethodsReport(
    @CurrentUser() user: AuthUserContext,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportService.getPaymentMethodsReport(user, query);
  }

  @Get('reports/export')
  async exportReportCsv(
    @CurrentUser() user: AuthUserContext,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const { filename, csv } = await this.reportService.exportReportCsv(
      user,
      query,
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  }
}
