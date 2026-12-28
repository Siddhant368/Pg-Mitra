export interface MoneySummary {
  monthlyRent: number;
  additionalCharges: number;
  discount: number;
  totalAmount: number;
  amountPaid: number;
  remainingAmount: number;
}

export interface RentRecordResponse extends MoneySummary {
  id: string;
  billNumber?: string;
  pgId: string;
  studentId: string;
  roomId: string | null;
  billingMonth: number;
  billingYear: number;
  dueDate: string;
  paymentStatus: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}
