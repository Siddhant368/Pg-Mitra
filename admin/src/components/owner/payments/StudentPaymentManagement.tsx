"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  Plus,
  ReceiptText,
  RefreshCw,
  Settings,
  Users,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  ComputedBill,
  INITIAL_SETTINGS,
  MonthlySeriesPoint,
  PaymentMethod,
  PaymentSection,
  PaymentSettings,
  PaymentTransaction,
  StudentRecord,
  formatINR,
  formatMonthLabel,
  getCurrentYearMonth,
  mapApiBill,
  mapApiMonthlySeries,
  mapApiPayment,
  mapApiSettings,
  mapApiStudent,
  toBackendPaymentMethod,
} from "./paymentData";
import { ConfirmDialog, LoadingState, PrimaryButton, ToastBanner, ToastItem } from "./ui";
import OverviewView from "./views/OverviewView";
import RentBillsView from "./views/RentBillsView";
import PaymentsView from "./views/PaymentsView";
import StudentDuesView from "./views/StudentDuesView";
import ReceiptsView from "./views/ReceiptsView";
import ReportsView from "./views/ReportsView";
import SettingsView from "./views/SettingsView";
import {
  GenerateBulkBillsModal,
  GenerateIndividualBillModal,
  ReceiptPreviewModal,
  RecordPaymentModal,
  StudentDetailsModal,
  TransactionDetailsModal,
} from "./modals";

const NAV_ITEMS: {
  id: PaymentSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Payment Overview", shortLabel: "Overview", icon: LayoutDashboard },
  { id: "bills", label: "Rent Bills", shortLabel: "Bills", icon: FileText },
  { id: "payments", label: "Payments", shortLabel: "Payments", icon: CreditCard },
  { id: "dues", label: "Student Dues", shortLabel: "Dues", icon: Users },
  { id: "receipts", label: "Receipts", shortLabel: "Receipts", icon: ReceiptText },
  { id: "reports", label: "Reports & Analytics", shortLabel: "Reports", icon: BarChart3 },
  { id: "settings", label: "Payment Settings", shortLabel: "Settings", icon: Settings },
];

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function StudentPaymentManagement() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [section, setSection] = useState<PaymentSection>("overview");
  const [billingMonth, setBillingMonth] = useState(getCurrentYearMonth());

  // 100% Live MongoDB Data (Zero mock/demo data)
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [bills, setBills] = useState<ComputedBill[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [monthlySeries, setMonthlySeries] = useState<MonthlySeriesPoint[]>(() =>
    mapApiMonthlySeries([])
  );
  const [settings, setSettings] = useState<PaymentSettings>(INITIAL_SETTINGS);

  const overdueBadgeCount = useMemo(
    () => bills.filter((b) => b.status === "Overdue").length,
    [bills]
  );

  // Modals
  const [individualBillOpen, setIndividualBillOpen] = useState(false);
  const [bulkBillOpen, setBulkBillOpen] = useState(false);
  const [recordModalState, setRecordModalState] = useState<{
    open: boolean;
    studentId?: string;
    billId?: string;
  }>({ open: false });
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(
    null
  );
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentTransaction | null>(null);
  const [receiptPayment, setReceiptPayment] =
    useState<PaymentTransaction | null>(null);

  // Confirm Dialog & Toast
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Confirm",
    onConfirm: () => {},
  });
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback(
    (type: ToastItem["type"], title: string, description?: string) => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({ id: Date.now(), type, title, description });
      toastTimer.current = window.setTimeout(() => setToast(null), 4000);
    },
    []
  );

  // Fetch all live data from MongoDB via backend APIs
  const loadLiveData = useCallback(
    async (isInitial = false) => {
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError("");

      const year = Number(billingMonth.split("-")[0]) || new Date().getFullYear();

      try {
        const [studentsRes, billsRes, txRes, monthlyRes, settingsRes] =
          await Promise.all([
            fetchApi("/owner/students?accountStatus=ACTIVE&limit=100&page=1"),
            fetchApi("/payments/bills?limit=100&page=1"),
            fetchApi("/payments/transactions?limit=100&page=1"),
            fetchApi(`/payments/dashboard/monthly-collection?year=${year}`),
            fetchApi("/payments/settings"),
          ]);

        setStudents(
          Array.isArray(studentsRes)
            ? studentsRes.map((item: Record<string, unknown>) => mapApiStudent(item))
            : []
        );

        const rawBills = billsRes?.data?.items;
        setBills(
          Array.isArray(rawBills)
            ? rawBills.map((item: Record<string, unknown>) => mapApiBill(item))
            : []
        );

        const rawTx = txRes?.data?.items;
        setPayments(
          Array.isArray(rawTx)
            ? rawTx.map((item: Record<string, unknown>) => mapApiPayment(item))
            : []
        );

        const rawMonthly = monthlyRes?.data?.monthly;
        setMonthlySeries(
          mapApiMonthlySeries(Array.isArray(rawMonthly) ? rawMonthly : [])
        );

        setSettings(mapApiSettings(settingsRes?.data || null));
      } catch (err: unknown) {
        const message = getErrorMessage(
          err,
          "Unable to load payment records from the database."
        );
        setError(message);
        setStudents([]);
        setBills([]);
        setPayments([]);
        setMonthlySeries(mapApiMonthlySeries([]));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [billingMonth]
  );

  const hasMountedRef = useRef(false);
  useEffect(() => {
    const initial = !hasMountedRef.current;
    hasMountedRef.current = true;
    loadLiveData(initial);
  }, [loadLiveData]);

  // Live API Mutations
  const handleCreateIndividualBill = async (payload: {
    student: StudentRecord;
    billingMonth: string;
    rentAmount: number;
    electricityCharges: number;
    maintenanceCharges: number;
    extraCharges: number;
    discount: number;
    dueDate: string;
    notes?: string;
  }) => {
    const [yearStr, monthStr] = payload.billingMonth.split("-");
    const billingYear = Number(yearStr);
    const billingMonthNum = Number(monthStr);

    try {
      const res = await fetchApi("/payments/bills/generate", {
        method: "POST",
        body: JSON.stringify({
          residentId: payload.student.id,
          billingMonth: billingMonthNum,
          billingYear,
          dueDate: payload.dueDate,
          rentAmount: payload.rentAmount,
          electricityCharges: payload.electricityCharges,
          maintenanceCharges: payload.maintenanceCharges,
          extraCharges: payload.extraCharges,
          discount: payload.discount,
          notes: payload.notes,
        }),
      });
      const created = res?.data;
      setIndividualBillOpen(false);
      setBillingMonth(payload.billingMonth);
      notify(
        "success",
        "Rent Bill Generated",
        `${created?.billNumber || "Bill"} saved for ${payload.student.name}.`
      );
      await loadLiveData(false);
    } catch (err: unknown) {
      notify(
        "error",
        "Could Not Generate Bill",
        getErrorMessage(err, "Please check the details and try again.")
      );
    }
  };

  const handleCreateBulkBills = async (payload: {
    studentIds: string[];
    billingMonth: string;
    dueDate: string;
    electricityCharges: number;
    maintenanceCharges: number;
    extraCharges: number;
    discount: number;
  }) => {
    const [yearStr, monthStr] = payload.billingMonth.split("-");
    const billingYear = Number(yearStr);
    const billingMonthNum = Number(monthStr);

    try {
      const res = await fetchApi("/payments/bills/generate-bulk", {
        method: "POST",
        body: JSON.stringify({
          residentIds: payload.studentIds,
          billingMonth: billingMonthNum,
          billingYear,
          dueDate: payload.dueDate,
          electricityCharges: payload.electricityCharges,
          maintenanceCharges: payload.maintenanceCharges,
          extraCharges: payload.extraCharges,
          discount: payload.discount,
        }),
      });
      const data = res?.data || {};
      const genCount = Number(data.generatedCount || 0);
      const skipCount = Number(data.skippedCount || 0);
      const failCount = Number(data.failedCount || 0);
      const firstReason =
        Array.isArray(data.failed) && data.failed[0]?.reason
          ? ` (${data.failed[0].reason})`
          : "";

      setBulkBillOpen(false);
      setBillingMonth(payload.billingMonth);
      notify(
        genCount > 0 ? "success" : failCount > 0 ? "error" : "info",
        `Generated ${genCount} Bill${genCount === 1 ? "" : "s"}`,
        `Skipped: ${skipCount} · Failed: ${failCount}${firstReason}`
      );
      await loadLiveData(false);
    } catch (err: unknown) {
      notify(
        "error",
        "Bulk Generation Failed",
        getErrorMessage(err, "Please try again.")
      );
    }
  };

  const handleSavePayment = async (payload: {
    bill: ComputedBill;
    amount: number;
    method: PaymentMethod;
    reference: string;
    paymentDate: string;
    notes?: string;
    idempotencyKey: string;
  }) => {
    try {
      const res = await fetchApi("/payments/record", {
        method: "POST",
        headers: { "Idempotency-Key": payload.idempotencyKey },
        body: JSON.stringify({
          residentId: payload.bill.studentId,
          billId: payload.bill.id,
          amount: payload.amount,
          paymentMethod: toBackendPaymentMethod(payload.method),
          transactionReference: payload.reference || undefined,
          paymentDate: payload.paymentDate,
          notes: payload.notes,
        }),
      });
      const data = res?.data || {};
      setRecordModalState({ open: false });
      notify(
        "success",
        data.duplicate ? "Payment Already Recorded" : "Payment Recorded",
        `${formatINR(payload.amount)} saved · Receipt ${data.receiptNumber || data.transactionId || ""}`
      );
      await loadLiveData(false);
    } catch (err: unknown) {
      notify(
        "error",
        "Payment Failed",
        getErrorMessage(err, "Could not record the payment.")
      );
      throw err;
    }
  };

  const handleSaveSettings = async (next: PaymentSettings) => {
    try {
      const res = await fetchApi("/payments/settings", {
        method: "PATCH",
        body: JSON.stringify({
          defaultDueDay: next.defaultDueDay,
          currency: next.currency,
          invoicePrefix: next.invoicePrefix,
          enableAutomaticBillGeneration: next.autoGenerateBills,
          enablePaymentReminders: next.sendReminders,
          lateFeeEnabled: next.lateFeeEnabled,
          lateFeeAmount: next.lateFeeValue,
          lateFeeType: next.lateFeeType,
        }),
      });
      setSettings(mapApiSettings(res?.data || null));
      setBillingMonth(next.defaultBillingMonth);
      notify(
        "success",
        "Settings Saved",
        "Payment settings updated in MongoDB."
      );
    } catch (err: unknown) {
      notify(
        "error",
        "Settings Update Failed",
        getErrorMessage(err, "Could not save settings.")
      );
    }
  };

  const handleDownloadPdf = (payment: PaymentTransaction) => {
    notify(
      "info",
      "Use Print to Save PDF",
      `Opening printable receipt ${payment.receiptNumber}.`
    );
    setReceiptPayment(payment);
    window.setTimeout(() => window.print(), 250);
  };

  const handlePrintReceipt = (payment: PaymentTransaction) => {
    setReceiptPayment(payment);
    window.setTimeout(() => window.print(), 250);
  };

  const isNoPgError = /no pg found/i.test(error);

  return (
    <div className="min-h-full bg-[#F5F8FC]/55 text-[#102A56]">
      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      <div className="max-w-[1600px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row gap-5">
        {/* Payment Management Sidebar (Desktop Vertical) */}
        <aside className="hidden lg:flex flex-col w-60 xl:w-64 shrink-0">
          <div className="bg-white border border-[#E1EAF4] rounded-2xl p-3.5 sticky top-4 space-y-4">
            <div className="px-2.5 pt-1 pb-3 border-b border-[#E1EAF4]/70">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#0F8B83]">
                PG Mitra Finance
              </p>
              <h2 className="text-base font-bold text-[#102A56] mt-0.5">
                Payment Management
              </h2>
              <p className="text-[11px] text-[#7186A5] mt-0.5">
                {formatMonthLabel(billingMonth)}
              </p>
            </div>

            <nav className="space-y-1" aria-label="Payment management sections">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0F8B83] text-[#F5F8FC]"
                        : "text-[#334E73] hover:bg-[#F5F8FC] hover:text-[#102A56]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-[#E1EAF4]" : "text-[#0F8B83]"
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {id === "dues" && overdueBadgeCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          active
                            ? "bg-[#F5F8FC] text-[#0F8B83]"
                            : "bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]"
                        }`}
                      >
                        {overdueBadgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#E1EAF4]/70 px-2.5">
              <div className="rounded-xl bg-[#E8F7F5] border border-[#0F8B83]/20 p-3 text-[11px]">
                <p className="font-bold text-[#102A56] flex items-center justify-between">
                  <span>Live Database</span>
                  <button
                    type="button"
                    onClick={() => loadLiveData(false)}
                    disabled={refreshing}
                    className="text-[#0F8B83] hover:text-[#08756E] cursor-pointer"
                    title="Refresh data"
                    aria-label="Refresh payment data"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                    />
                  </button>
                </p>
                <p className="text-[#7186A5] mt-0.5 leading-snug">
                  Showing only real records from your MongoDB database.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile & Tablet App-Style Navigation Strip */}
        <div className="lg:hidden space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#0F8B83]">
                PG Mitra Finance
              </p>
              <h2 className="text-base font-extrabold text-[#102A56] leading-tight truncate">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => loadLiveData(false)}
                disabled={refreshing}
                className="w-8 h-8 rounded-full bg-white border border-[#E1EAF4] flex items-center justify-center text-[#0F8B83]"
                aria-label="Refresh database records"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              </button>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E1EAF4] text-[11px] font-bold text-[#102A56] shadow-2xs shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F8B83]" />
                {formatMonthLabel(billingMonth).replace(/\s20(\d{2})$/, " '$1")}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
            <div className="grid grid-flow-col auto-cols-[minmax(68px,1fr)] gap-1.5 min-w-max sm:min-w-0 bg-white border border-[#E1EAF4] rounded-2xl p-1.5 shadow-[0_2px_10px_rgba(16,42,86,0.04)]">
              {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`relative flex flex-col items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-[10px] font-bold transition-all min-h-[54px] cursor-pointer active:scale-95 ${
                      active
                        ? "bg-[#0F8B83] text-white shadow-xs shadow-[#0F8B83]/25"
                        : "text-[#7186A5] hover:bg-[#F5F8FC] hover:text-[#102A56]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="leading-none whitespace-nowrap">{shortLabel}</span>
                    {id === "dues" && overdueBadgeCount > 0 && (
                      <span
                        className={`absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-black flex items-center justify-center leading-none ${
                          active
                            ? "bg-white text-[#0F8B83]"
                            : "bg-[#E11D48] text-white"
                        }`}
                      >
                        {overdueBadgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Section Content */}
        <section className="flex-1 min-w-0">
          {loading ? (
            <LoadingState />
          ) : error ? (
            <div className="bg-white border border-[#E1EAF4] rounded-2xl p-8 text-center shadow-xs">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3 ${
                  isNoPgError
                    ? "bg-[#E8F7F5] text-[#0F8B83]"
                    : "bg-[#FFF1F2] text-[#E11D48]"
                }`}
              >
                {isNoPgError ? (
                  <Building2 className="w-6 h-6" />
                ) : (
                  <AlertCircle className="w-6 h-6" />
                )}
              </div>
              <h3 className="text-base font-bold text-[#102A56]">
                {isNoPgError
                  ? "No PG added yet"
                  : "Could not load payment data"}
              </h3>
              <p className="text-xs text-[#7186A5] mt-1 max-w-md mx-auto">
                {isNoPgError
                  ? "Add a PG property and admit residents first to start generating rent bills and recording payments."
                  : error}
              </p>
              <div className="mt-5 flex justify-center">
                {isNoPgError ? (
                  <Link
                    href="/owner/pgs/add"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0F8B83] text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    Add PG Property
                  </Link>
                ) : (
                  <PrimaryButton onClick={() => loadLiveData(true)}>
                    <RefreshCw className="w-4 h-4" />
                    Retry
                  </PrimaryButton>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`animate-in fade-in duration-150 ${
                refreshing ? "opacity-70 transition-opacity" : ""
              }`}
            >
              {section === "overview" && (
                <OverviewView
                  billingMonth={billingMonth}
                  bills={bills}
                  payments={payments}
                  monthlySeries={monthlySeries}
                  onNavigate={setSection}
                  onOpenGenerateBill={() => setIndividualBillOpen(true)}
                  onOpenRecordPayment={(bill) =>
                    setRecordModalState({
                      open: true,
                      studentId: bill?.studentId,
                      billId: bill?.id,
                    })
                  }
                  onViewReceipt={(tx) => setReceiptPayment(tx)}
                />
              )}

              {section === "bills" && (
                <RentBillsView
                  bills={bills}
                  billingMonth={billingMonth}
                  onChangeBillingMonth={setBillingMonth}
                  onOpenIndividualBill={() => setIndividualBillOpen(true)}
                  onOpenBulkBills={() => setBulkBillOpen(true)}
                  onRecordPayment={(bill) =>
                    setRecordModalState({
                      open: true,
                      studentId: bill.studentId,
                      billId: bill.id,
                    })
                  }
                />
              )}

              {section === "payments" && (
                <PaymentsView
                  payments={payments}
                  onOpenRecordPayment={() =>
                    setRecordModalState({ open: true })
                  }
                  onViewPayment={(tx) => setSelectedPayment(tx)}
                  onViewReceipt={(tx) => setReceiptPayment(tx)}
                />
              )}

              {section === "dues" && (
                <StudentDuesView
                  students={students}
                  bills={bills}
                  billingMonth={billingMonth}
                  onViewStudentDetails={(stu) => setSelectedStudent(stu)}
                  onRecordPayment={(stu, bill) =>
                    setRecordModalState({
                      open: true,
                      studentId: stu.id,
                      billId: bill?.id,
                    })
                  }
                />
              )}

              {section === "receipts" && (
                <ReceiptsView
                  payments={payments}
                  onViewReceipt={(tx) => setReceiptPayment(tx)}
                  onDownloadPdf={handleDownloadPdf}
                  onPrintReceipt={handlePrintReceipt}
                />
              )}

              {section === "reports" && (
                <ReportsView
                  bills={bills}
                  payments={payments}
                  monthlySeries={monthlySeries}
                  billingMonth={billingMonth}
                  onNotify={(title, desc) => notify("success", title, desc)}
                />
              )}

              {section === "settings" && (
                <SettingsView
                  settings={settings}
                  onSave={handleSaveSettings}
                  onRequestReset={(resetFn) =>
                    setConfirmState({
                      open: true,
                      title: "Reset Payment Settings?",
                      message:
                        "This will reset your PG payment settings back to defaults in MongoDB.",
                      confirmLabel: "Reset Defaults",
                      destructive: false,
                      onConfirm: () => {
                        resetFn();
                        setConfirmState((s) => ({ ...s, open: false }));
                      },
                    })
                  }
                />
              )}
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      {individualBillOpen && (
        <GenerateIndividualBillModal
          students={students}
          bills={bills}
          defaultMonth={billingMonth}
          settings={settings}
          onClose={() => setIndividualBillOpen(false)}
          onCreate={handleCreateIndividualBill}
        />
      )}

      {bulkBillOpen && (
        <GenerateBulkBillsModal
          students={students}
          bills={bills}
          defaultMonth={billingMonth}
          settings={settings}
          onClose={() => setBulkBillOpen(false)}
          onCreateBulk={handleCreateBulkBills}
        />
      )}

      {recordModalState.open && (
        <RecordPaymentModal
          students={students}
          bills={bills}
          initialStudentId={recordModalState.studentId}
          initialBillId={recordModalState.billId}
          onClose={() => setRecordModalState({ open: false })}
          onSave={handleSavePayment}
        />
      )}

      {selectedStudent && (
        <StudentDetailsModal
          student={selectedStudent}
          bills={bills}
          payments={payments}
          onClose={() => setSelectedStudent(null)}
          onRecordPayment={(stu, bill) => {
            setSelectedStudent(null);
            setRecordModalState({
              open: true,
              studentId: stu.id,
              billId: bill?.id,
            });
          }}
          onViewReceipt={(tx) => setReceiptPayment(tx)}
        />
      )}

      {selectedPayment && (
        <TransactionDetailsModal
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onViewReceipt={(tx) => {
            setSelectedPayment(null);
            setReceiptPayment(tx);
          }}
        />
      )}

      {receiptPayment && (
        <ReceiptPreviewModal
          payment={receiptPayment}
          onClose={() => setReceiptPayment(null)}
          onDownloadPdf={handleDownloadPdf}
        />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        destructive={confirmState.destructive}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
