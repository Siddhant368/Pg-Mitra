"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  BookOpen,
  Bug,
  ChevronDown,
  Copy,
  FileText,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Send,
  Shield,
  Sparkles,
} from "lucide-react";
import { FAQ_ITEMS, HELP_GUIDES } from "../mockData";
import { getApiErrorMessage, settingsApi, type SupportTicketRecord } from "../settingsApi";
import {
  BrandBadge,
  BrandButton,
  FieldGroup,
  ModalShell,
  SelectInput,
  SettingsCard,
  TextArea,
  TextInput,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

export default function HelpSupportSection() {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();

  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [selectedGuide, setSelectedGuide] = useState<(typeof HELP_GUIDES)[number] | null>(
    null
  );

  // Real support tickets from MongoDB
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  // Report a problem state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState("UI / Display Issue");
  const [reportPriority, setReportPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [reportSubject, setReportSubject] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportSending, setReportSending] = useState(false);

  // Legal docs modal
  const [legalDoc, setLegalDoc] = useState<"privacy" | "terms" | null>(null);

  useEffect(() => {
    let active = true;
    settingsApi
      .listSupportTickets()
      .then((res) => {
        if (active) setTickets(res.data || []);
      })
      .catch(() => {
        // Quiet fallback so Help Center stays readable even if tickets list fails
      })
      .finally(() => {
        if (active) setLoadingTickets(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const copyContact = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast("success", `${label} copied`, value);
    } catch {
      showToast("info", label, value);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportSending) return;
    if (reportSubject.trim().length < 4 || reportDetails.trim().length < 10) {
      setReportError("Please add a short subject (4+ chars) and description (10+ chars).");
      return;
    }
    setReportError("");
    setReportSending(true);
    try {
      const res = await settingsApi.createSupportTicket({
        subject: reportSubject.trim(),
        description: reportDetails.trim(),
        category: reportCategory,
        priority: reportPriority,
      });
      setTickets((prev) => [res.data, ...prev]);
      setReportOpen(false);
      setReportSubject("");
      setReportDetails("");
      showToast(
        "success",
        "Support request submitted",
        `Ticket created with status "${res.data.status}".`
      );
    } catch (err: unknown) {
      showToast(
        "error",
        "Failed to submit request",
        getApiErrorMessage(err, "Please try again.")
      );
    } finally {
      setReportSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Help Center Visual Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#08756E]/30 bg-gradient-to-r from-[#04241E] via-[#063A32] to-[#084C42] p-5 sm:p-6 text-white shadow-[0_12px_28px_-14px_rgba(4,36,30,0.4)]">
        <Image
          src="/images/rooms-hero.png"
          alt="PG Mitra Help Center"
          fill
          sizes="(max-width: 1024px) 100vw, 960px"
          className="object-cover object-center opacity-28 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#04241E]/95 via-[#063A32]/78 to-[#084C42]/40 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#6EE7B7]">
              <LifeBuoy className="w-3.5 h-3.5" />
              Partner Support Desk
            </span>
            <h3 className="text-lg font-extrabold tracking-tight">
              Need help setting up your PG?
            </h3>
            <p className="text-xs text-[#D7F0E9] leading-relaxed">
              Browse quick guides, check common FAQs, or raise a tracked support request anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-[#E8F7F5] text-[#063A32] text-xs font-bold shadow-md transition-all cursor-pointer shrink-0"
          >
            <MessageSquare className="w-4 h-4" />
            Raise a Ticket
          </button>
        </div>
      </div>

      {/* Help Center Guides */}
      <SettingsCard
        title="Help Center"
        description="Quick step-by-step guides tailored for PG owners and administrators."
        icon={BookOpen}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {HELP_GUIDES.map((guide) => (
            <button
              key={guide.id}
              type="button"
              onClick={() => setSelectedGuide(guide)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer group ${
                isDark
                  ? "bg-[#0E1A2B] border-[#223854] hover:border-[#CDECE7]/50"
                  : "bg-[#F8FAFD] border-[#E1EAF4] hover:border-[#0F8B83]/45 hover:bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <p className="text-[13.5px] font-bold group-hover:text-[#0F8B83] transition-colors">
                  {guide.title}
                </p>
                <BrandBadge tone="beige">{guide.duration}</BrandBadge>
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                }`}
              >
                {guide.description}
              </p>
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Frequently Asked Questions */}
      <SettingsCard
        title="Frequently Asked Questions"
        description="Instant answers to common questions about rent rules, staff access, and security."
        icon={HelpCircle}
      >
        <div className="space-y-4">
          <TextInput
            icon={Search}
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            placeholder="Search FAQs (e.g. rent, Super Admin, WhatsApp)..."
          />

          {filteredFaqs.length === 0 ? (
            <p
              className={`text-xs text-center py-6 rounded-xl border border-dashed ${
                isDark
                  ? "border-[#2C4768] text-[#6F8AAD]"
                  : "border-[#E1EAF4] text-[#7186A5]"
              }`}
            >
              No matching FAQs found. Try another keyword or contact support below.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-xl border overflow-hidden transition-colors ${
                      isOpen
                        ? isDark
                          ? "bg-[#0F8B83]/12 border-[#0F8B83]/45"
                          : "bg-[#E8F7F5] border-[#0F8B83]/25"
                        : isDark
                        ? "bg-[#0E1A2B] border-[#20344D]"
                        : "bg-[#F8FAFD] border-[#E1EAF4]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-3 p-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center flex-wrap gap-2 min-w-0">
                        <span className="text-[13.5px] font-semibold">
                          {faq.question}
                        </span>
                        <BrandBadge tone="neutral">{faq.category}</BrandBadge>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? "rotate-180 text-[#0F8B83]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        className={`px-4 pb-4 text-xs leading-relaxed ${
                          isDark ? "text-[#C4D5E8]" : "text-[#334E73]"
                        }`}
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SettingsCard>

      {/* Contact Support + Report Problem */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SettingsCard
          title="Contact Support"
          description="Reach our PG Mitra onboarding & property support desk."
          icon={LifeBuoy}
        >
          <div className="space-y-3">
            {[
              { label: "Support Email", value: "support@pgmitra.in", icon: Mail },
              { label: "Partner Helpline", value: "+91 20 6700 4410", icon: Phone },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
                    isDark
                      ? "bg-[#0E1A2B] border-[#20344D]"
                      : "bg-[#F8FAFD] border-[#E1EAF4]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#0F8B83]/10 text-[#0F8B83] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-[11px] font-semibold ${
                          isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[13px] font-bold truncate">{item.value}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyContact(item.value, item.label)}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      isDark
                        ? "text-[#C4D5E8] hover:bg-white/10"
                        : "text-[#334E73] hover:bg-[#CDECE7]/45"
                    }`}
                    aria-label={`Copy ${item.label}`}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
            <p
              className={`text-[11.5px] pt-1 ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Mon–Sat · 9:30 AM to 7:00 PM IST · Typical response under 4 hours.
            </p>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Report a Problem"
          description="Submit a tracked support ticket stored securely in MongoDB."
          icon={Bug}
          headerAction={
            <BrandButton size="sm" onClick={() => setReportOpen(true)}>
              <MessageSquare className="w-3.5 h-3.5" />
              New Ticket
            </BrandButton>
          }
        >
          {loadingTickets ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#7186A5]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0F8B83]" />
              <span>Loading your tickets...</span>
            </div>
          ) : tickets.length === 0 ? (
            <div
              className={`p-4 rounded-xl border text-xs leading-relaxed ${
                isDark
                  ? "bg-[#93C5FD]/10 border-[#93C5FD]/25 text-[#BFDBFE]"
                  : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]"
              }`}
            >
              No open support requests. Click <strong>New Ticket</strong> whenever you need help from our team.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className={`p-3 rounded-xl border ${
                    isDark
                      ? "bg-[#0E1A2B] border-[#20344D]"
                      : "bg-[#F8FAFD] border-[#E1EAF4]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold truncate">{t.subject}</p>
                    <BrandBadge
                      tone={
                        t.status === "Resolved" || t.status === "Closed"
                          ? "success"
                          : t.status === "In Progress"
                          ? "blue"
                          : "warning"
                      }
                    >
                      {t.status}
                    </BrandBadge>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                    }`}
                  >
                    {t.category} · Priority: {t.priority}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SettingsCard>
      </div>

      {/* Legal & App Version */}
      <SettingsCard
        title="Legal & App Information"
        description="Review PG Mitra policies and check your current dashboard release."
        icon={FileText}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <BrandButton variant="outline" size="sm" onClick={() => setLegalDoc("privacy")}>
              <Shield className="w-3.5 h-3.5" />
              Privacy Policy
            </BrandButton>
            <BrandButton variant="outline" size="sm" onClick={() => setLegalDoc("terms")}>
              <FileText className="w-3.5 h-3.5" />
              Terms &amp; Conditions
            </BrandButton>
          </div>

          <div
            className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs ${
              isDark
                ? "bg-[#0E1A2B] border-[#223854]"
                : "bg-[#F8FAFD] border-[#E1EAF4]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0F8B83]" />
            <span className="font-bold">App Version 2.4.0</span>
            <BrandBadge tone="success">Up to date</BrandBadge>
          </div>
        </div>
      </SettingsCard>

      {/* Help Guide Reader Modal */}
      <ModalShell
        isOpen={Boolean(selectedGuide)}
        onClose={() => setSelectedGuide(null)}
        title={selectedGuide?.title || "Guide"}
        description={selectedGuide?.description}
        footer={
          <BrandButton variant="primary" onClick={() => setSelectedGuide(null)}>
            Done Reading
          </BrandButton>
        }
      >
        {selectedGuide && (
          <ol className="space-y-3">
            {selectedGuide.steps.map((step, i) => (
              <li
                key={i}
                className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                  isDark
                    ? "bg-[#0E1A2B] border-[#20344D]"
                    : "bg-[#F8FAFD] border-[#E1EAF4]"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-[#0F8B83] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <p className="text-[13px] leading-relaxed pt-0.5">{step}</p>
              </li>
            ))}
          </ol>
        )}
      </ModalShell>

      {/* Report a Problem Modal */}
      <ModalShell
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report a Problem"
        description="Submit a support request directly to your PG Mitra support queue."
        footer={
          <>
            <BrandButton variant="outline" onClick={() => setReportOpen(false)} disabled={reportSending}>
              Cancel
            </BrandButton>
            <BrandButton loading={reportSending} onClick={submitReport}>
              <Send className="w-3.5 h-3.5" />
              Submit Request
            </BrandButton>
          </>
        }
      >
        <form onSubmit={submitReport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldGroup label="Category" htmlFor="rep-cat">
              <SelectInput
                id="rep-cat"
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
              >
                <option>UI / Display Issue</option>
                <option>Payment Configuration</option>
                <option>Staff &amp; Permissions</option>
                <option>Notification Preferences</option>
                <option>Other</option>
              </SelectInput>
            </FieldGroup>
            <FieldGroup label="Priority" htmlFor="rep-prio">
              <SelectInput
                id="rep-prio"
                value={reportPriority}
                onChange={(e) =>
                  setReportPriority(e.target.value as "Low" | "Medium" | "High")
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </SelectInput>
            </FieldGroup>
          </div>

          <FieldGroup label="Subject" htmlFor="rep-sub" required>
            <TextInput
              id="rep-sub"
              value={reportSubject}
              onChange={(e) => {
                setReportSubject(e.target.value);
                setReportError("");
              }}
              placeholder="Brief summary of the issue"
            />
          </FieldGroup>

          <FieldGroup label="Description" htmlFor="rep-desc" required error={reportError}>
            <TextArea
              id="rep-desc"
              rows={4}
              value={reportDetails}
              error={Boolean(reportError)}
              onChange={(e) => {
                setReportDetails(e.target.value);
                setReportError("");
              }}
              placeholder="Explain what happened and what you expected..."
            />
          </FieldGroup>
        </form>
      </ModalShell>

      {/* Legal Doc Modal */}
      <ModalShell
        isOpen={Boolean(legalDoc)}
        onClose={() => setLegalDoc(null)}
        title={legalDoc === "privacy" ? "Privacy Policy" : "Terms & Conditions"}
        description="PG Mitra Admin Dashboard · Summary"
        footer={
          <BrandButton variant="primary" onClick={() => setLegalDoc(null)}>
            Close
          </BrandButton>
        }
      >
        {legalDoc === "privacy" ? (
          <div className={`space-y-3 text-xs leading-relaxed ${isDark ? "text-[#C4D5E8]" : "text-[#334E73]"}`}>
            <p>
              PG Mitra safeguards property owner records, student profiles, and payment ledgers using strict multi-tenant PG isolation and role-based access boundaries.
            </p>
            <p>
              Property administrators only access information belonging to their assigned PG properties. Super Admin governance and platform infrastructure remain strictly isolated.
            </p>
          </div>
        ) : (
          <div className={`space-y-3 text-xs leading-relaxed ${isDark ? "text-[#C4D5E8]" : "text-[#334E73]"}`}>
            <p>
              By using the PG Mitra Admin Dashboard, property owners agree to maintain accurate resident details, transparent rent terms, and compliant house rules.
            </p>
            <p>
              Staff accounts created under your property should only receive permissions necessary for their operational duties.
            </p>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
