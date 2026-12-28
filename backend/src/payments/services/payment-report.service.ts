import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  RentPaymentStatus,
  RentRecord,
  RentRecordDocument,
} from '../schemas/rent-record.schema.js';
import {
  Payment,
  PaymentDocument,
  PaymentTransactionStatus,
} from '../schemas/payment.schema.js';
import {
  Student,
  StudentDocumentType,
} from '../../students/schemas/student.schema.js';
import { DuesQueryDto } from '../dto/dues-query.dto.js';
import { ReportQueryDto } from '../dto/report-query.dto.js';
import {
  AuthUserContext,
  PaymentsCoreService,
} from './payments-core.service.js';

@Injectable()
export class PaymentReportService {
  constructor(
    private readonly core: PaymentsCoreService,
    @InjectModel(RentRecord.name)
    private readonly rentRecordModel: Model<RentRecordDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocumentType>,
  ) {}

  async getDashboardSummary(
    user: AuthUserContext,
    month?: number,
    year?: number,
    pgId?: string,
  ) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, pgId);
    await this.core.refreshOverdue(pgIds);

    const now = new Date();
    const billingMonth = month || now.getMonth() + 1;
    const billingYear = year || now.getFullYear();

    const [aggRows, upcomingCount] = await Promise.all([
      this.rentRecordModel
        .aggregate([
          {
            $match: {
              pgId: { $in: pgIds },
              billingMonth,
              billingYear,
            },
          },
          {
            $group: {
              _id: null,
              totalMonthlyRent: { $sum: '$totalAmount' },
              totalCollected: { $sum: '$amountPaid' },
              totalPending: {
                $sum: {
                  $cond: [
                    {
                      $in: [
                        '$paymentStatus',
                        [
                          RentPaymentStatus.PENDING,
                          RentPaymentStatus.PARTIALLY_PAID,
                        ],
                      ],
                    },
                    '$remainingAmount',
                    0,
                  ],
                },
              },
              totalOverdue: {
                $sum: {
                  $cond: [
                    { $eq: ['$paymentStatus', RentPaymentStatus.OVERDUE] },
                    '$remainingAmount',
                    0,
                  ],
                },
              },
              fullyPaidResidents: {
                $sum: {
                  $cond: [
                    { $eq: ['$paymentStatus', RentPaymentStatus.PAID] },
                    1,
                    0,
                  ],
                },
              },
              partiallyPaidResidents: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        '$paymentStatus',
                        RentPaymentStatus.PARTIALLY_PAID,
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              unpaidResidents: {
                $sum: {
                  $cond: [
                    { $eq: ['$paymentStatus', RentPaymentStatus.PENDING] },
                    1,
                    0,
                  ],
                },
              },
              overdueResidents: {
                $sum: {
                  $cond: [
                    { $eq: ['$paymentStatus', RentPaymentStatus.OVERDUE] },
                    1,
                    0,
                  ],
                },
              },
              totalBills: { $sum: 1 },
            },
          },
        ])
        .exec(),
      this.rentRecordModel.countDocuments({
        pgId: { $in: pgIds },
        remainingAmount: { $gt: 0 },
        dueDate: { $gte: this.core.startOfToday() },
      }),
    ]);

    const row = aggRows[0] || {
      totalMonthlyRent: 0,
      totalCollected: 0,
      totalPending: 0,
      totalOverdue: 0,
      fullyPaidResidents: 0,
      partiallyPaidResidents: 0,
      unpaidResidents: 0,
      overdueResidents: 0,
      totalBills: 0,
    };

    const collectionPercentage =
      row.totalMonthlyRent > 0
        ? Number(((row.totalCollected / row.totalMonthlyRent) * 100).toFixed(2))
        : 0;

    return this.core.success('Dashboard summary fetched successfully', {
      billingMonth,
      billingYear,
      totalMonthlyRent: this.core.fromPaise(row.totalMonthlyRent),
      totalCollected: this.core.fromPaise(row.totalCollected),
      totalPending: this.core.fromPaise(row.totalPending),
      totalOverdue: this.core.fromPaise(row.totalOverdue),
      fullyPaidResidents: row.fullyPaidResidents,
      partiallyPaidResidents: row.partiallyPaidResidents,
      unpaidResidents: row.unpaidResidents,
      overdueResidents: row.overdueResidents,
      totalBills: row.totalBills,
      upcomingDuePayments: upcomingCount,
      collectionPercentage,
    });
  }

  async getMonthlyCollection(
    user: AuthUserContext,
    year?: number,
    pgId?: string,
  ) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, pgId);
    await this.core.refreshOverdue(pgIds);
    const reportYear = year || new Date().getFullYear();

    const rows = await this.rentRecordModel
      .aggregate([
        { $match: { pgId: { $in: pgIds }, billingYear: reportYear } },
        {
          $group: {
            _id: '$billingMonth',
            expectedAmount: { $sum: '$totalAmount' },
            collectedAmount: { $sum: '$amountPaid' },
            pendingAmount: { $sum: '$remainingAmount' },
            billCount: { $sum: 1 },
            paidCount: {
              $sum: {
                $cond: [
                  { $eq: ['$paymentStatus', RentPaymentStatus.PAID] },
                  1,
                  0,
                ],
              },
            },
            overdueCount: {
              $sum: {
                $cond: [
                  { $eq: ['$paymentStatus', RentPaymentStatus.OVERDUE] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec();

    const map = new Map(rows.map((r: any) => [r._id, r]));
    const monthly = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const item: any = map.get(m);
      const expected = item?.expectedAmount || 0;
      const collected = item?.collectedAmount || 0;
      const pending = item?.pendingAmount || 0;
      return {
        month: m,
        expectedAmount: this.core.fromPaise(expected),
        collectedAmount: this.core.fromPaise(collected),
        pendingAmount: this.core.fromPaise(pending),
        billCount: item?.billCount || 0,
        paidCount: item?.paidCount || 0,
        overdueCount: item?.overdueCount || 0,
        collectionPercentage:
          expected > 0 ? Number(((collected / expected) * 100).toFixed(2)) : 0,
      };
    });

    return this.core.success('Monthly collection fetched successfully', {
      year: reportYear,
      monthly,
    });
  }

  async getRecentTransactions(
    user: AuthUserContext,
    limit = 10,
    pgId?: string,
  ) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, pgId);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
    const items = await this.paymentModel
      .find({ pgId: { $in: pgIds } })
      .populate('studentId', 'name studentId phone accommodation.roomNumber')
      .populate('rentRecordId', 'billNumber billingMonth billingYear totalAmount amountPaid remainingAmount paymentStatus')
      .populate('pgId', 'name')
      .sort({ paymentDate: -1, createdAt: -1 })
      .limit(safeLimit)
      .exec();

    return this.core.success('Recent transactions fetched successfully', {
      items: items.map((p) => this.core.formatPayment(p)),
    });
  }

  async getStudentDues(user: AuthUserContext, query: DuesQueryDto) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, query.pgId);
    await this.core.refreshOverdue(pgIds);

    const match: any = { pgId: { $in: pgIds } };
    if (query.month) match.billingMonth = query.month;
    if (query.year) match.billingYear = query.year;

    const status = this.core.normalizeStatusQuery(query.status);
    if (status) match.paymentStatus = status;

    if (query.search?.trim() || query.roomNumber?.trim()) {
      const sFilter: any = {
        'accommodation.pgId': { $in: pgIds.map((id) => id.toString()) },
      };
      if (query.roomNumber?.trim()) {
        sFilter['accommodation.roomNumber'] = query.roomNumber.trim();
      }
      if (query.search?.trim()) {
        const regex = new RegExp(this.core.escapeRegex(query.search.trim()), 'i');
        sFilter.$or = [
          { name: regex },
          { studentId: regex },
          { 'accommodation.roomNumber': regex },
        ];
      }
      const matched = await this.studentModel
        .find(sFilter)
        .select('_id')
        .lean()
        .exec();
      match.studentId = { $in: matched.map((s: any) => s._id) };
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const sortDir = query.sortOrder === 'asc' ? 1 : -1;
    const sortMap: Record<string, string> = {
      remainingAmount: 'remainingAmount',
      totalAmount: 'totalAmount',
      amountPaid: 'paidAmount',
      dueDate: 'nextDueDate',
      createdAt: 'lastBillCreatedAt',
    };
    const sortField = sortMap[query.sortBy || 'remainingAmount'] || 'remainingAmount';

    const pipeline: any[] = [
      { $match: match },
      {
        $group: {
          _id: '$studentId',
          totalAmount: { $sum: '$totalAmount' },
          paidAmount: { $sum: '$amountPaid' },
          remainingAmount: { $sum: '$remainingAmount' },
          billCount: { $sum: 1 },
          overdueCount: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', RentPaymentStatus.OVERDUE] },
                1,
                0,
              ],
            },
          },
          partialCount: {
            $sum: {
              $cond: [
                { $eq: ['$paymentStatus', RentPaymentStatus.PARTIALLY_PAID] },
                1,
                0,
              ],
            },
          },
          nextDueDate: { $min: '$dueDate' },
          lastBillCreatedAt: { $max: '$createdAt' },
        },
      },
      {
        $lookup: {
          from: 'students',
          localField: '_id',
          foreignField: '_id',
          as: 'resident',
        },
      },
      { $unwind: '$resident' },
      { $sort: { [sortField]: sortDir } },
      {
        $facet: {
          items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
          totals: [
            {
              $group: {
                _id: null,
                totalOutstanding: { $sum: '$remainingAmount' },
                totalCollected: { $sum: '$paidAmount' },
                totalBilled: { $sum: '$totalAmount' },
              },
            },
          ],
        },
      },
    ];

    const [result] = await this.rentRecordModel.aggregate(pipeline).exec();
    const rawItems = result?.items || [];
    const total = result?.totalCount?.[0]?.count || 0;
    const totals = result?.totals?.[0] || {
      totalOutstanding: 0,
      totalCollected: 0,
      totalBilled: 0,
    };

    const items = rawItems.map((row: any) => {
      let overallStatus = 'PAID';
      if (row.remainingAmount > 0) {
        if (row.overdueCount > 0) overallStatus = 'OVERDUE';
        else if (row.paidAmount > 0 || row.partialCount > 0) {
          overallStatus = 'PARTIALLY_PAID';
        } else {
          overallStatus = 'UNPAID';
        }
      }
      return {
        residentId: row._id.toString(),
        studentCode: row.resident.studentId,
        name: row.resident.name,
        phone: row.resident.phone,
        roomNumber: row.resident.accommodation?.roomNumber || null,
        monthlyRent: row.resident.accommodation?.monthlyRent || 0,
        billCount: row.billCount,
        totalAmount: this.core.fromPaise(row.totalAmount),
        paidAmount: this.core.fromPaise(row.paidAmount),
        remainingAmount: this.core.fromPaise(row.remainingAmount),
        dueDate: row.nextDueDate?.toISOString?.() || row.nextDueDate,
        status: overallStatus,
      };
    });

    return this.core.success('Student dues fetched successfully', {
      items,
      summary: {
        totalBilled: this.core.fromPaise(totals.totalBilled),
        totalCollected: this.core.fromPaise(totals.totalCollected),
        totalOutstanding: this.core.fromPaise(totals.totalOutstanding),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }

  async getResidentDues(user: AuthUserContext, residentId: string) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const { student, pgId } = await this.core.findAuthorizedStudent(
      user,
      residentId,
      pgIds,
    );
    await this.core.refreshOverdue(pgIds);

    const [bills, payments] = await Promise.all([
      this.rentRecordModel
        .find({ pgId, studentId: student._id })
        .populate('roomId', 'roomNumber floor')
        .populate('pgId', 'name city')
        .sort({ billingYear: -1, billingMonth: -1 })
        .exec(),
      this.paymentModel
        .find({ pgId, studentId: student._id })
        .populate('rentRecordId', 'billNumber billingMonth billingYear')
        .sort({ paymentDate: -1, createdAt: -1 })
        .exec(),
    ]);

    const totalBilled = bills.reduce((s, b) => s + b.totalAmount, 0);
    const totalPaid = bills.reduce((s, b) => s + b.amountPaid, 0);
    const totalRemaining = bills.reduce((s, b) => s + b.remainingAmount, 0);

    return this.core.success('Resident dues fetched successfully', {
      resident: {
        id: student._id.toString(),
        studentId: student.studentId,
        name: student.name,
        phone: student.phone,
        email: student.email,
        roomNumber: student.accommodation?.roomNumber || null,
        monthlyRent: student.accommodation?.monthlyRent || 0,
      },
      summary: {
        totalBilled: this.core.fromPaise(totalBilled),
        totalPaid: this.core.fromPaise(totalPaid),
        totalRemaining: this.core.fromPaise(totalRemaining),
      },
      bills: bills.map((b) => this.core.formatBill(b)),
      payments: payments.map((p) => this.core.formatPayment(p)),
    });
  }

  async getReceipts(user: AuthUserContext, query: DuesQueryDto) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, query.pgId);
    const filter: any = {
      pgId: { $in: pgIds },
      paymentStatus: PaymentTransactionStatus.SUCCESS,
    };

    if (query.from || query.to) {
      filter.paymentDate = {};
      if (query.from) filter.paymentDate.$gte = new Date(query.from);
      if (query.to) filter.paymentDate.$lte = this.core.endOfDayDate(query.to);
    }

    if (query.search?.trim()) {
      const regex = new RegExp(this.core.escapeRegex(query.search.trim()), 'i');
      const students = await this.studentModel
        .find({
          'accommodation.pgId': { $in: pgIds.map((id) => id.toString()) },
          $or: [
            { name: regex },
            { studentId: regex },
            { 'accommodation.roomNumber': regex },
          ],
        })
        .select('_id')
        .lean()
        .exec();
      filter.$or = [
        { receiptNumber: regex },
        { transactionId: regex },
        { studentId: { $in: students.map((s: any) => s._id) } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;

    const [items, total] = await Promise.all([
      this.paymentModel
        .find(filter)
        .populate('studentId', 'name studentId phone email accommodation.roomNumber')
        .populate('pgId', 'name address city contactPhone')
        .populate('rentRecordId', 'billNumber billingMonth billingYear totalAmount amountPaid remainingAmount paymentStatus')
        .sort({ paymentDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.paymentModel.countDocuments(filter).exec(),
    ]);

    return this.core.success('Receipts fetched successfully', {
      items: items.map((p) => this.core.formatPayment(p)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }

  async getReceiptByNumber(user: AuthUserContext, receiptNumberOrId: string) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const orQuery: any[] = [
      { receiptNumber: receiptNumberOrId },
      { transactionId: receiptNumberOrId },
    ];
    if (Types.ObjectId.isValid(receiptNumberOrId)) {
      orQuery.push({ _id: new Types.ObjectId(receiptNumberOrId) });
    }

    const payment = await this.paymentModel
      .findOne({ pgId: { $in: pgIds }, $or: orQuery })
      .populate('studentId', 'name studentId phone email accommodation')
      .populate('pgId', 'name address city contactPhone')
      .populate('rentRecordId', 'billNumber billingMonth billingYear totalAmount amountPaid remainingAmount paymentStatus dueDate')
      .exec();

    if (!payment) {
      throw new NotFoundException('Receipt not found or access denied');
    }

    return this.core.success(
      'Receipt fetched successfully',
      this.core.formatPayment(payment),
    );
  }

  async getPaymentMethodsReport(user: AuthUserContext, query: ReportQueryDto) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, query.pgId);
    const match: any = {
      pgId: { $in: pgIds },
      paymentStatus: PaymentTransactionStatus.SUCCESS,
    };
    if (query.from || query.to) {
      match.paymentDate = {};
      if (query.from) match.paymentDate.$gte = new Date(query.from);
      if (query.to) match.paymentDate.$lte = this.core.endOfDayDate(query.to);
    }

    const rows = await this.paymentModel
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: '$paymentMethod',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalAmount: -1 } },
      ])
      .exec();

    const grandTotal = rows.reduce((s: number, r: any) => s + r.totalAmount, 0);
    const distribution = rows.map((r: any) => ({
      paymentMethod: r._id,
      count: r.count,
      totalAmount: this.core.fromPaise(r.totalAmount),
      percentage:
        grandTotal > 0
          ? Number(((r.totalAmount / grandTotal) * 100).toFixed(2))
          : 0,
    }));

    return this.core.success('Payment methods report fetched successfully', {
      totalCollected: this.core.fromPaise(grandTotal),
      distribution,
    });
  }

  async getStatusBillsReport(
    user: AuthUserContext,
    status: 'PENDING' | 'OVERDUE',
    query: ReportQueryDto,
  ) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, query.pgId);
    await this.core.refreshOverdue(pgIds);

    const filter: any = {
      pgId: { $in: pgIds },
      remainingAmount: { $gt: 0 },
      paymentStatus:
        status === 'OVERDUE'
          ? RentPaymentStatus.OVERDUE
          : { $in: [RentPaymentStatus.PENDING, RentPaymentStatus.PARTIALLY_PAID] },
    };
    if (query.month) filter.billingMonth = query.month;
    if (query.year) filter.billingYear = query.year;

    const page = query.page || 1;
    const limit = query.limit || 20;

    const [items, total, totalsAgg] = await Promise.all([
      this.rentRecordModel
        .find(filter)
        .populate('studentId', 'name studentId phone accommodation.roomNumber')
        .populate('roomId', 'roomNumber floor')
        .populate('pgId', 'name')
        .sort({ dueDate: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.rentRecordModel.countDocuments(filter).exec(),
      this.rentRecordModel
        .aggregate([
          { $match: filter },
          {
            $group: {
              _id: null,
              totalAmount: { $sum: '$totalAmount' },
              paidAmount: { $sum: '$amountPaid' },
              remainingAmount: { $sum: '$remainingAmount' },
            },
          },
        ])
        .exec(),
    ]);

    const t = totalsAgg[0] || {
      totalAmount: 0,
      paidAmount: 0,
      remainingAmount: 0,
    };

    return this.core.success(
      status === 'OVERDUE'
        ? 'Overdue rent report fetched successfully'
        : 'Pending rent report fetched successfully',
      {
        summary: {
          totalAmount: this.core.fromPaise(t.totalAmount),
          paidAmount: this.core.fromPaise(t.paidAmount),
          remainingAmount: this.core.fromPaise(t.remainingAmount),
          billCount: total,
        },
        items: items.map((r) => this.core.formatBill(r)),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    );
  }

  async exportReportCsv(
    user: AuthUserContext,
    query: ReportQueryDto,
  ): Promise<{ filename: string; csv: string }> {
    const type = query.type || 'monthly';
    const cell = (v: unknown) => this.core.sanitizeCsvCell(v);
    let rows: unknown[][] = [];
    let filename = `pgmitra-${type}-report.csv`;

    if (type === 'monthly') {
      const res = await this.getMonthlyCollection(user, query.year, query.pgId);
      filename = `pgmitra-monthly-collection-${res.data.year}.csv`;
      rows = [
        ['Month', 'Expected Amount', 'Collected Amount', 'Pending Amount', 'Paid Bills', 'Overdue Bills', 'Collection %'],
        ...res.data.monthly.map((m: any) => [
          m.month,
          m.expectedAmount,
          m.collectedAmount,
          m.pendingAmount,
          m.paidCount,
          m.overdueCount,
          `${m.collectionPercentage}%`,
        ]),
      ];
    } else if (type === 'payment-methods') {
      const res = await this.getPaymentMethodsReport(user, query);
      rows = [
        ['Payment Method', 'Transactions', 'Total Collected', 'Percentage'],
        ...res.data.distribution.map((d: any) => [
          d.paymentMethod,
          d.count,
          d.totalAmount,
          `${d.percentage}%`,
        ]),
      ];
    } else if (type === 'residents') {
      const res = await this.getStudentDues(user, {
        pgId: query.pgId,
        month: query.month,
        year: query.year,
        page: 1,
        limit: 100,
      });
      rows = [
        ['Student Code', 'Name', 'Room', 'Total Billed', 'Paid Amount', 'Remaining Amount', 'Due Date', 'Status'],
        ...res.data.items.map((r: any) => [
          r.studentCode,
          r.name,
          r.roomNumber || '',
          r.totalAmount,
          r.paidAmount,
          r.remainingAmount,
          r.dueDate ? String(r.dueDate).slice(0, 10) : '',
          r.status,
        ]),
      ];
    } else {
      const res = await this.getStatusBillsReport(
        user,
        type === 'overdue' ? 'OVERDUE' : 'PENDING',
        { ...query, page: 1, limit: 100 },
      );
      rows = [
        ['Bill Number', 'Student', 'Room', 'Total Amount', 'Paid Amount', 'Remaining Amount', 'Due Date', 'Status'],
        ...res.data.items.map((b: any) => [
          b.billNumber || '',
          b.resident?.name || '',
          b.room?.roomNumber || b.resident?.roomNumber || '',
          b.totalAmount,
          b.paidAmount,
          b.remainingAmount,
          b.dueDate ? String(b.dueDate).slice(0, 10) : '',
          b.status,
        ]),
      ];
    }

    const csv = '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\n');
    return { filename, csv };
  }
}
