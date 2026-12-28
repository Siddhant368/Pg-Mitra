"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  IndianRupee,
  Loader2,
  Printer,
  ReceiptText,
} from "lucide-react";
import {
  ComputedBill,
  MONTH_OPTIONS,
  PAYMENT_METHODS,
  PaymentMethod,
  PaymentSettings,
  PaymentTransaction,
  StudentRecord,
  TODAY_ISO,
  calcBillTotal,
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getInitials,
} from "./paymentData";
import {
  MethodPill,
  ModalFrame,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "./ui";

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm text-[#102A56] outline-none focus:border-[#0F8B83] transition-colors";
const labelCls = "block text-xs font-semibold text-[#102A56] mb-1";

/* -------------------------------------------------------------------------- */
/* 1. Generate Individual Bill Modal                                          */
/* -------------------------------------------------------------------------- */
export function GenerateIndividualBillModal({
  students,
  bills,
  defaultMonth,
  settings,
  onClose,
  onCreate,
}: {
  students: StudentRecord[];
  bills: ComputedBill[];
  defaultMonth: string;
  settings: PaymentSettings;
  onClose: () => void;
  onCreate: (payload: {
    student: StudentRecord;
    billingMonth: string;
    rentAmount: number;
    electricityCharges: number;
    maintenanceCharges: number;
    extraCharges: number;
    discount: number;
    dueDate: string;
    notes?: string;
  }) => void;
}) {
  const defaultStudent = students[0];
  const [studentId, setStudentId] = useState(defaultStudent?.id || "");
  const [billingMonth, setBillingMonth] = useState(defaultMonth);
  const [rentAmount, setRentAmount] = useState(
    String(defaultStudent?.monthlyRent || 0)
  );
  const [electricityCharges, setElectricityCharges] = useState("550");
  const [maintenanceCharges, setMaintenanceCharges] = useState("300");
  const [extraCharges, setExtraCharges] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [dueDate, setDueDate] = useState(
    `${defaultMonth}-${String(settings.defaultDueDay).padStart(2, "0")}`
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const selectedStudent = students.find((s) => s.id === studentId);
  const duplicateBill = bills.find(
    (b) => b.studentId === studentId && b.billingMonth === billingMonth
  );

  const previewTotal = calcBillTotal({
    rentAmount: Number(rentAmount) || 0,
    electricityCharges: Number(electricityCharges) || 0,
    maintenanceCharges: Number(maintenanceCharges) || 0,
    extraCharges: Number(extraCharges) || 0,
    discount: Number(discount) || 0,
  });

  const handleStudentChange = (nextId: string) => {
    setStudentId(nextId);
    const s = students.find((item) => item.id === nextId);
    if (s) setRentAmount(String(s.monthlyRent));
    setError("");
  };

  const handleMonthChange = (nextMonth: string) => {
    setBillingMonth(nextMonth);
    setDueDate(
      `${nextMonth}-${String(settings.defaultDueDay).padStart(2, "0")}`
    );
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedStudent) return setError("Please select a student.");
    if (duplicateBill) {
      return setError(
        `Bill ${duplicateBill.billNumber} already exists for ${selectedStudent.name} in ${formatMonthLabel(billingMonth)}.`
      );
    }
    const rent = Number(rentAmount) || 0;
    const elec = Number(electricityCharges) || 0;
    const maint = Number(maintenanceCharges) || 0;
    const extra = Number(extraCharges) || 0;
    const disc = Number(discount) || 0;

    if (rent <= 0) return setError("Rent amount must be greater than ₹0.");
    if (elec < 0 || maint < 0 || extra < 0 || disc < 0)
      return setError("Charges and discount cannot be negative.");
    if (disc > rent + elec + maint + extra)
      return setError("Discount cannot exceed the total charges.");
    if (!dueDate) return setError("Please select a valid due date.");

    onCreate({
      student: selectedStudent,
      billingMonth,
      rentAmount: rent,
      electricityCharges: elec,
      maintenanceCharges: maint,
      extraCharges: extra,
      discount: disc,
      dueDate,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <ModalFrame
      title="Generate Individual Rent Bill"
      subtitle="Create a monthly invoice with itemized charges and live total calculation"
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Student *</label>
            <select
              value={studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className={inputCls}
              required
              disabled={students.length === 0}
            >
              {students.length === 0 ? (
                <option value="">No active residents found</option>
              ) : (
                students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.studentCode})
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className={labelCls}>Room Number</label>
            <input
              type="text"
              readOnly
              value={
                selectedStudent
                  ? `Room ${selectedStudent.roomNumber} · Bed ${selectedStudent.bedNumber}`
                  : "-"
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC]/70 text-xs sm:text-sm font-semibold text-[#7186A5]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Billing Month *</label>
            <select
              value={billingMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              className={inputCls}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Due Date *</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputCls}
              required
            />
          </div>
        </div>

        {duplicateBill && (
          <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#BE123C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              A bill (<strong>{duplicateBill.billNumber}</strong>) already
              exists for {selectedStudent?.name} in{" "}
              {formatMonthLabel(billingMonth)}.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Rent Amount (₹) *</label>
            <input
              type="number"
              min={1}
              value={rentAmount}
              onChange={(e) => setRentAmount(e.target.value)}
              className={`${inputCls} font-mono font-semibold`}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Electricity (₹)</label>
            <input
              type="number"
              min={0}
              value={electricityCharges}
              onChange={(e) => setElectricityCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Maintenance (₹)</label>
            <input
              type="number"
              min={0}
              value={maintenanceCharges}
              onChange={(e) => setMaintenanceCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Extra Charges (₹)</label>
            <input
              type="number"
              min={0}
              value={extraCharges}
              onChange={(e) => setExtraCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="col-span-2 sm:col-span-2">
            <label className={labelCls}>Discount (₹)</label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Notes (optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Includes parking / AC meter reading"
            className={inputCls}
          />
        </div>

        {/* Live Total Preview */}
        <div className="rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7186A5]">
              Total Bill Preview
            </p>
            <p className="text-[11px] text-[#7186A5] mt-0.5 tabular-nums">
              {settings.invoicePrefix}-{billingMonth.replace("-", "")}-XXXX
            </p>
          </div>
          <p className="text-2xl font-bold text-[#0F8B83] tabular-nums">
            {formatINR(previewTotal)}
          </p>
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E1EAF4]/70">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={Boolean(duplicateBill)}>
            Generate Bill
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Generate Bulk Bills Modal                                               */
/* -------------------------------------------------------------------------- */
export function GenerateBulkBillsModal({
  students,
  bills,
  defaultMonth,
  settings,
  onClose,
  onCreateBulk,
}: {
  students: StudentRecord[];
  bills: ComputedBill[];
  defaultMonth: string;
  settings: PaymentSettings;
  onClose: () => void;
  onCreateBulk: (payload: {
    studentIds: string[];
    billingMonth: string;
    dueDate: string;
    electricityCharges: number;
    maintenanceCharges: number;
    extraCharges: number;
    discount: number;
  }) => void;
}) {
  const [billingMonth, setBillingMonth] = useState(defaultMonth);
  const [dueDate, setDueDate] = useState(
    `${defaultMonth}-${String(settings.defaultDueDay).padStart(2, "0")}`
  );
  const [electricityCharges, setElectricityCharges] = useState("550");
  const [maintenanceCharges, setMaintenanceCharges] = useState("300");
  const [extraCharges, setExtraCharges] = useState("0");
  const [discount, setDiscount] = useState("0");

  const alreadyBilledIds = useMemo(() => {
    return new Set(
      bills
        .filter((b) => b.billingMonth === billingMonth)
        .map((b) => b.studentId)
    );
  }, [bills, billingMonth]);

  const unbilledStudents = useMemo(
    () => students.filter((s) => !alreadyBilledIds.has(s.id)),
    [students, alreadyBilledIds]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    unbilledStudents.map((s) => s.id)
  );

  const handleMonthChange = (nextMonth: string) => {
    setBillingMonth(nextMonth);
    setDueDate(
      `${nextMonth}-${String(settings.defaultDueDay).padStart(2, "0")}`
    );
    const nextBilled = new Set(
      bills.filter((b) => b.billingMonth === nextMonth).map((b) => b.studentId)
    );
    setSelectedIds(
      students.filter((s) => !nextBilled.has(s.id)).map((s) => s.id)
    );
  };

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalPreview = selectedIds.reduce((sum, id) => {
    const s = students.find((st) => st.id === id);
    if (!s) return sum;
    return (
      sum +
      calcBillTotal({
        rentAmount: s.monthlyRent,
        electricityCharges: Number(electricityCharges) || 0,
        maintenanceCharges: Number(maintenanceCharges) || 0,
        extraCharges: Number(extraCharges) || 0,
        discount: Number(discount) || 0,
      })
    );
  }, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIds.length) return;
    onCreateBulk({
      studentIds: selectedIds,
      billingMonth,
      dueDate,
      electricityCharges: Math.max(0, Number(electricityCharges) || 0),
      maintenanceCharges: Math.max(0, Number(maintenanceCharges) || 0),
      extraCharges: Math.max(0, Number(extraCharges) || 0),
      discount: Math.max(0, Number(discount) || 0),
    });
  };

  return (
    <ModalFrame
      title="Generate Bulk Rent Bills"
      subtitle="Select residents to generate monthly bills together (already billed residents are disabled)"
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Billing Month *</label>
            <select
              value={billingMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              className={inputCls}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Due Date *</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputCls}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className={labelCls}>Electricity (₹)</label>
            <input
              type="number"
              min={0}
              value={electricityCharges}
              onChange={(e) => setElectricityCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Maint. (₹)</label>
            <input
              type="number"
              min={0}
              value={maintenanceCharges}
              onChange={(e) => setMaintenanceCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Extra (₹)</label>
            <input
              type="number"
              min={0}
              value={extraCharges}
              onChange={(e) => setExtraCharges(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Discount (₹)</label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#102A56]">
              Residents ({selectedIds.length} selected ·{" "}
              {unbilledStudents.length} unbilled)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(unbilledStudents.map((s) => s.id))
                }
                className="text-[#0F8B83] font-semibold hover:underline cursor-pointer"
              >
                Select Unbilled
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[#7186A5] font-medium hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-xl border border-[#E1EAF4] divide-y divide-[#EDF2F7]">
            {students.map((s) => {
              const billed = alreadyBilledIds.has(s.id);
              const checked = selectedIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs ${
                    billed
                      ? "bg-[#F5F8FC]/50 opacity-60 cursor-not-allowed"
                      : "hover:bg-[#F5F8FC]/40 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      disabled={billed}
                      checked={checked}
                      onChange={() => toggle(s.id)}
                      className="accent-[#0F8B83]"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#102A56] truncate">
                        {s.name}
                      </p>
                      <p className="text-[10px] text-[#7186A5]">
                        Room {s.roomNumber} · {formatINR(s.monthlyRent)}/mo
                      </p>
                    </div>
                  </div>
                  {billed && (
                    <span className="text-[10px] font-semibold text-[#15803D] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
                      Already billed
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#7186A5]">
            Estimated Batch Total ({selectedIds.length} bills)
          </span>
          <span className="text-lg font-bold text-[#0F8B83] tabular-nums">
            {formatINR(totalPreview)}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E1EAF4]/70">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={selectedIds.length === 0}>
            Generate {selectedIds.length} Bill
            {selectedIds.length === 1 ? "" : "s"}
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Record Payment Modal                                                    */
/* -------------------------------------------------------------------------- */
export function RecordPaymentModal({
  students,
  bills,
  initialStudentId,
  initialBillId,
  onClose,
  onSave,
}: {
  students: StudentRecord[];
  bills: ComputedBill[];
  initialStudentId?: string;
  initialBillId?: string;
  onClose: () => void;
  onSave: (payload: {
    bill: ComputedBill;
    amount: number;
    method: PaymentMethod;
    reference: string;
    paymentDate: string;
    notes?: string;
    idempotencyKey: string;
  }) => Promise<void> | void;
}) {
  const unpaidBills = useMemo(
    () => bills.filter((b) => b.remainingAmount > 0),
    [bills]
  );

  const defaultBill =
    (initialBillId && unpaidBills.find((b) => b.id === initialBillId)) ||
    (initialStudentId &&
      unpaidBills.find((b) => b.studentId === initialStudentId)) ||
    unpaidBills[0];

  const [studentId, setStudentId] = useState(
    initialStudentId || defaultBill?.studentId || students[0]?.id || ""
  );

  const studentUnpaidBills = useMemo(
    () => unpaidBills.filter((b) => b.studentId === studentId),
    [unpaidBills, studentId]
  );

  const [billId, setBillId] = useState(
    defaultBill?.id || studentUnpaidBills[0]?.id || ""
  );
  const selectedBill = studentUnpaidBills.find((b) => b.id === billId) || null;

  const [amount, setAmount] = useState(
    selectedBill ? String(selectedBill.remainingAmount) : ""
  );
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [reference, setReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(TODAY_ISO);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const idempotencyRef = useRef<string | null>(null);

  const handleStudentChange = (nextStudentId: string) => {
    setStudentId(nextStudentId);
    const nextBills = unpaidBills.filter((b) => b.studentId === nextStudentId);
    const first = nextBills[0];
    setBillId(first?.id || "");
    setAmount(first ? String(first.remainingAmount) : "");
    setError("");
  };

  const handleBillChange = (nextBillId: string) => {
    setBillId(nextBillId);
    const b = studentUnpaidBills.find((item) => item.id === nextBillId);
    setAmount(b ? String(b.remainingAmount) : "");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    if (!selectedBill) {
      return setError("Please select an unpaid bill for this student.");
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return setError("Payment amount must be greater than ₹0.");
    }
    if (amt > selectedBill.remainingAmount) {
      return setError(
        `Amount cannot exceed remaining balance of ${formatINR(selectedBill.remainingAmount)}.`
      );
    }
    if (!paymentDate) return setError("Please choose a payment date.");

    if (!idempotencyRef.current) {
      idempotencyRef.current = `pay-${selectedBill.id}-${globalThis.crypto.randomUUID()}`;
    }

    setSaving(true);
    try {
      await onSave({
        bill: selectedBill,
        amount: amt,
        method,
        reference: reference.trim(),
        paymentDate,
        notes: notes.trim() || undefined,
        idempotencyKey: idempotencyRef.current,
      });
    } catch (err: unknown) {
      // Allow retry with a fresh key after a failed validation/conflict response.
      idempotencyRef.current = null;
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Could not record payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalFrame
      title="Record Rent Payment"
      subtitle="Automatically updates bill balance, payment status, and issues a receipt"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Select Student *</label>
            <select
              value={studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className={inputCls}
              required
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Room {s.roomNumber})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Select Bill *</label>
            <select
              value={billId}
              onChange={(e) => handleBillChange(e.target.value)}
              className={inputCls}
              required
            >
              {studentUnpaidBills.length === 0 ? (
                <option value="">No unpaid bills</option>
              ) : (
                studentUnpaidBills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.billNumber} · {formatMonthLabel(b.billingMonth)}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Balance Breakdown */}
        {selectedBill ? (
          <div className="grid grid-cols-3 gap-2.5 bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl p-3 text-center tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase text-[#7186A5]">
                Total Bill
              </p>
              <p className="text-sm font-bold text-[#102A56] mt-0.5">
                {formatINR(selectedBill.totalBill)}
              </p>
            </div>
            <div className="border-x border-[#E1EAF4]">
              <p className="text-[10px] font-semibold uppercase text-[#7186A5]">
                Already Paid
              </p>
              <p className="text-sm font-bold text-[#15803D] mt-0.5">
                {formatINR(selectedBill.paidAmount)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase text-[#7186A5]">
                Remaining
              </p>
              <p className="text-sm font-bold text-[#0F8B83] mt-0.5">
                {formatINR(selectedBill.remainingAmount)}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E1EAF4] bg-[#F5F8FC]/60 px-3.5 py-3 text-xs text-[#7186A5]">
            No unpaid bill exists for this student. Generate a rent bill first
            before recording a payment.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#102A56]">
                Payment Amount (₹) *
              </label>
              {selectedBill && (
                <button
                  type="button"
                  onClick={() =>
                    setAmount(String(selectedBill.remainingAmount))
                  }
                  className="text-[10px] font-bold text-[#0F8B83] hover:underline cursor-pointer"
                >
                  Full due
                </button>
              )}
            </div>
            <input
              type="number"
              min={1}
              max={selectedBill?.remainingAmount}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              className={`${inputCls} font-mono font-bold`}
              required
              disabled={!selectedBill}
            />
          </div>
          <div>
            <label className={labelCls}>Payment Date *</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className={inputCls}
              required
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Payment Method *</label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`h-9 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  method === m
                    ? "bg-[#0F8B83] text-[#F5F8FC] border-[#0F8B83]"
                    : "bg-white text-[#7186A5] border-[#E1EAF4] hover:bg-[#F5F8FC]"
                }`}
              >
                {m === "Bank Transfer" ? "Bank" : m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Transaction Reference / UTR</label>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. UTR434912345678 or receipt slip #"
            className={`${inputCls} font-mono`}
          />
        </div>

        <div>
          <label className={labelCls}>Notes (optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Paid via PhonePe at reception"
            className={inputCls}
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E1EAF4]/70">
          <SecondaryButton onClick={onClose} disabled={saving}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={!selectedBill || saving}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <IndianRupee className="w-4 h-4" />
                Save Payment
              </>
            )}
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Student Payment Details Modal                                           */
/* -------------------------------------------------------------------------- */
export function StudentDetailsModal({
  student,
  bills,
  payments,
  onClose,
  onRecordPayment,
  onViewReceipt,
}: {
  student: StudentRecord;
  bills: ComputedBill[];
  payments: PaymentTransaction[];
  onClose: () => void;
  onRecordPayment: (student: StudentRecord, bill?: ComputedBill) => void;
  onViewReceipt: (tx: PaymentTransaction) => void;
}) {
  const studentBills = bills
    .filter((b) => b.studentId === student.id)
    .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth));
  const studentPayments = payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const totalBilled = studentBills.reduce((s, b) => s + b.totalBill, 0);
  const totalPaid = studentBills.reduce((s, b) => s + b.paidAmount, 0);
  const totalPending = studentBills.reduce((s, b) => s + b.remainingAmount, 0);

  return (
    <ModalFrame
      title={student.name}
      subtitle={`${student.studentCode} · Room ${student.roomNumber} (${student.bedNumber}) · ${student.phone}`}
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F8FC] border border-[#E1EAF4]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0F8B83] text-[#F5F8FC] font-bold flex items-center justify-center shrink-0">
              {getInitials(student.name)}
            </div>
            <div>
              <p className="text-sm font-bold text-[#102A56]">{student.name}</p>
              <p className="text-xs text-[#7186A5]">
                {student.floor} · Monthly Rent {formatINR(student.monthlyRent)}
              </p>
            </div>
          </div>
          {totalPending > 0 && (
            <PrimaryButton
              onClick={() =>
                onRecordPayment(
                  student,
                  studentBills.find((b) => b.remainingAmount > 0)
                )
              }
            >
              <IndianRupee className="w-4 h-4" />
              Record Payment
            </PrimaryButton>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
          <div className="border border-[#E1EAF4] rounded-xl p-3">
            <p className="text-[10px] font-semibold uppercase text-[#7186A5]">
              Total Billed
            </p>
            <p className="text-lg font-bold text-[#102A56] mt-0.5">
              {formatINR(totalBilled)}
            </p>
          </div>
          <div className="border border-[#A7F3D0] bg-[#ECFDF5]/50 rounded-xl p-3">
            <p className="text-[10px] font-semibold uppercase text-[#15803D]">
              Total Paid
            </p>
            <p className="text-lg font-bold text-[#15803D] mt-0.5">
              {formatINR(totalPaid)}
            </p>
          </div>
          <div className="border border-[#FECDD3] bg-[#FFF1F2]/50 rounded-xl p-3">
            <p className="text-[10px] font-semibold uppercase text-[#BE123C]">
              Pending Balance
            </p>
            <p className="text-lg font-bold text-[#BE123C] mt-0.5">
              {formatINR(totalPending)}
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7186A5] mb-2">
            Monthly Rent Bills ({studentBills.length})
          </h3>
          <div className="space-y-2">
            {studentBills.length === 0 ? (
              <p className="text-xs text-[#7186A5] py-4 text-center border border-dashed border-[#E1EAF4] rounded-xl">
                No bills generated yet for this resident.
              </p>
            ) : (
              studentBills.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[#E1EAF4]/80 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#102A56]">
                      {formatMonthLabel(b.billingMonth)}{" "}
                      <span className="font-mono font-normal text-[#7186A5]">
                        ({b.billNumber})
                      </span>
                    </p>
                    <p className="text-[11px] text-[#7186A5] mt-0.5">
                      Due {formatDisplayDate(b.dueDate)} · Paid{" "}
                      {formatINR(b.paidAmount)} / {formatINR(b.totalBill)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={b.status} />
                    {b.remainingAmount > 0 && (
                      <button
                        type="button"
                        onClick={() => onRecordPayment(student, b)}
                        className="px-2.5 py-1 rounded-lg bg-[#0F8B83] text-[#F5F8FC] text-[11px] font-semibold cursor-pointer"
                      >
                        Pay {formatINR(b.remainingAmount)}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7186A5] mb-2">
            Payment History ({studentPayments.length})
          </h3>
          <div className="space-y-2">
            {studentPayments.length === 0 ? (
              <p className="text-xs text-[#7186A5] py-4 text-center border border-dashed border-[#E1EAF4] rounded-xl">
                No payments recorded yet.
              </p>
            ) : (
              studentPayments.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onViewReceipt(tx)}
                  className="w-full text-left flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E1EAF4]/80 hover:bg-[#F5F8FC]/50 transition-colors cursor-pointer text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#102A56]">
                        {tx.transactionId}
                      </span>
                      <MethodPill method={tx.method} />
                    </div>
                    <p className="text-[11px] text-[#7186A5] mt-1">
                      {formatDisplayDate(tx.paymentDate)} · Ref: {tx.reference}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#15803D] tabular-nums">
                      +{formatINR(tx.amount)}
                    </p>
                    <StatusPill status={tx.status} />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Transaction Details Modal                                               */
/* -------------------------------------------------------------------------- */
export function TransactionDetailsModal({
  payment,
  onClose,
  onViewReceipt,
}: {
  payment: PaymentTransaction;
  onClose: () => void;
  onViewReceipt: (tx: PaymentTransaction) => void;
}) {
  return (
    <ModalFrame
      title="Payment Details"
      subtitle={`Transaction ${payment.transactionId}`}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-[#7186A5]">
              Amount
            </p>
            <p className="text-2xl font-bold text-[#102A56] tabular-nums">
              {formatINR(payment.amount, true)}
            </p>
          </div>
          <StatusPill status={payment.status} />
        </div>

        <div className="border border-[#E1EAF4] rounded-xl divide-y divide-[#EDF2F7] text-xs">
          {[
            ["Transaction ID", payment.transactionId],
            ["Receipt Number", payment.receiptNumber],
            ["Bill Number", payment.billNumber],
            ["Student Name", payment.studentName],
            ["Room Number", `Room ${payment.roomNumber}`],
            ["Payment Date", formatDisplayDate(payment.paymentDate)],
            ["Reference / UTR", payment.reference],
            ["Notes", payment.notes || "—"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
              <span className="text-[#7186A5] font-medium">{k}</span>
              <span className="text-[#102A56] font-semibold text-right break-all">
                {v}
              </span>
            </div>
          ))}
          <div className="flex justify-between items-center gap-4 px-4 py-2.5">
            <span className="text-[#7186A5] font-medium">Payment Method</span>
            <MethodPill method={payment.method} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
          {payment.status === "Success" && (
            <PrimaryButton onClick={() => onViewReceipt(payment)}>
              <ReceiptText className="w-4 h-4" />
              View Receipt
            </PrimaryButton>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Receipt Preview Modal                                                   */
/* -------------------------------------------------------------------------- */
export function ReceiptPreviewModal({
  payment,
  onClose,
  onDownloadPdf,
}: {
  payment: PaymentTransaction;
  onClose: () => void;
  onDownloadPdf: (payment: PaymentTransaction) => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyReceipt = async () => {
    try {
      await navigator.clipboard.writeText(payment.receiptNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <ModalFrame
      title="Rent Payment Receipt"
      subtitle={payment.receiptNumber}
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Printable Receipt Card */}
        <div className="border-2 border-[#E1EAF4] rounded-2xl overflow-hidden bg-white">
          <div className="bg-[#0F8B83] text-[#F5F8FC] px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-bold tracking-tight">PG Mitra</p>
              <p className="text-[11px] text-[#E1EAF4]">
                Official Rent Payment Receipt
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-[#E1EAF4]">
                Receipt #
              </p>
              <p className="text-xs font-mono font-bold">
                {payment.receiptNumber}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl px-4 py-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-[#7186A5]">
                  Amount Received
                </p>
                <p className="text-2xl font-bold text-[#102A56] tabular-nums">
                  {formatINR(payment.amount, true)}
                </p>
              </div>
              <StatusPill status={payment.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Received From
                </p>
                <p className="font-bold text-[#102A56] mt-0.5">
                  {payment.studentName}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Room Number
                </p>
                <p className="font-bold text-[#102A56] mt-0.5">
                  Room {payment.roomNumber}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Bill Number
                </p>
                <p className="font-mono font-semibold text-[#102A56] mt-0.5">
                  {payment.billNumber}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Payment Date
                </p>
                <p className="font-semibold text-[#102A56] mt-0.5">
                  {formatDisplayDate(payment.paymentDate)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Payment Method
                </p>
                <div className="mt-1">
                  <MethodPill method={payment.method} />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#7186A5]">
                  Reference / UTR
                </p>
                <p className="font-mono font-semibold text-[#102A56] mt-0.5 break-all">
                  {payment.reference}
                </p>
              </div>
            </div>

            {payment.notes && (
              <div className="text-xs bg-[#F5F8FC]/50 border border-[#E1EAF4]/70 rounded-lg px-3 py-2 text-[#7186A5]">
                <strong className="text-[#102A56]">Notes:</strong>{" "}
                {payment.notes}
              </div>
            )}

            <p className="text-[10px] text-[#7186A5] pt-3 border-t border-dashed border-[#E1EAF4] text-center">
              This is a computer-generated receipt issued by PG Mitra Admin
              Dashboard.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
          <SecondaryButton onClick={copyReceipt}>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#15803D]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? "Copied" : "Copy #"}
          </SecondaryButton>
          <SecondaryButton onClick={() => onDownloadPdf(payment)}>
            <Download className="w-4 h-4 text-[#0F8B83]" />
            Download PDF
          </SecondaryButton>
          <PrimaryButton onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Print Receipt
          </PrimaryButton>
        </div>
      </div>
    </ModalFrame>
  );
}
