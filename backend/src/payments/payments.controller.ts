import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { Role } from '../users/user.schema.js';
import { PaymentsService } from './payments.service.js';
import { GenerateRentRecordsDto } from './dto/generate-rent-records.dto.js';
import { GenerateSingleBillDto } from './dto/generate-single-bill.dto.js';
import { RentRecordQueryDto } from './dto/rent-record-query.dto.js';
import { PaymentQueryDto } from './dto/payment-query.dto.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('overview')
  overview(
    @CurrentUser() user: any,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.paymentsService.getOverview(
      user.userId,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Post('rent-records/generate')
  generate(
    @CurrentUser() user: any,
    @Body() dto: GenerateRentRecordsDto,
  ) {
    return this.paymentsService.generateRentRecords(user.userId, dto);
  }

  @Get('rent-records')
  findRentRecords(
    @CurrentUser() user: any,
    @Query() query: RentRecordQueryDto,
  ) {
    return this.paymentsService.findRentRecords(user.userId, query);
  }

  @Get('rent-records/:id')
  findRentRecord(@CurrentUser() user: any, @Param('id') id: string) {
    return this.paymentsService.findRentRecord(user.userId, id);
  }

  @Get('rent-records/:id/transactions')
  findRentTransactions(
    @CurrentUser() user: any,
    @Param('id') id: string,
  ) {
    return this.paymentsService.findRentTransactions(user.userId, id);
  }

  @Get('students/:studentId/rent-records')
  findStudentRentRecords(
    @CurrentUser() user: any,
    @Param('studentId') studentId: string,
    @Query() query: RentRecordQueryDto,
  ) {
    return this.paymentsService.findStudentRentRecords(
      user.userId,
      studentId,
      query,
    );
  }

  @Get('students/:studentId/summary')
  findStudentSummary(
    @CurrentUser() user: any,
    @Param('studentId') studentId: string,
  ) {
    return this.paymentsService.findStudentSummary(user.userId, studentId);
  }

  @Get('students/:studentId/bill-preview')
  getStudentBillPreview(
    @CurrentUser() user: any,
    @Param('studentId') studentId: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.paymentsService.getStudentBillPreview(
      user.userId,
      studentId,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  @Post('students/:studentId/generate-bill')
  generateSingleBill(
    @CurrentUser() user: any,
    @Param('studentId') studentId: string,
    @Body() dto: GenerateSingleBillDto,
  ) {
    return this.paymentsService.generateSingleBill(
      user.userId,
      studentId,
      dto,
    );
  }

  @Post('record')
  recordPayment(
    @CurrentUser() user: any,
    @Body() dto: CreatePaymentDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.paymentsService.recordPayment(
      user.userId,
      dto,
      idempotencyKey,
    );
  }

  @Get('transactions')
  findTransactions(
    @CurrentUser() user: any,
    @Query() query: PaymentQueryDto,
  ) {
    return this.paymentsService.findTransactions(user.userId, query);
  }

  @Get('transactions/resident/:residentId')
  findResidentTransactions(
    @CurrentUser() user: any,
    @Param('residentId') residentId: string,
    @Query() query: PaymentQueryDto,
  ) {
    return this.paymentsService.findResidentTransactions(
      user.userId,
      residentId,
      query,
    );
  }

  @Get('transactions/:id')
  findTransaction(@CurrentUser() user: any, @Param('id') id: string) {
    return this.paymentsService.findTransaction(user.userId, id);
  }

  @Get('reports/monthly')
  monthlyReport(
    @CurrentUser() user: any,
    @Query('year') year?: string,
  ) {
    return this.paymentsService.getMonthlyReports(
      user.userId,
      year ? Number(year) : undefined,
    );
  }

  @Get('reports/yearly')
  yearlyReport(
    @CurrentUser() user: any,
    @Query('fromYear') fromYear?: string,
    @Query('toYear') toYear?: string,
  ) {
    return this.paymentsService.getYearlyReports(
      user.userId,
      fromYear ? Number(fromYear) : undefined,
      toYear ? Number(toYear) : undefined,
    );
  }

  @Get('reminders/pending')
  pendingReminders(@CurrentUser() user: any) {
    return this.paymentsService.getReminders(user.userId, 'PENDING');
  }

  @Get('reminders/overdue')
  overdueReminders(@CurrentUser() user: any) {
    return this.paymentsService.getReminders(user.userId, 'OVERDUE');
  }
}
