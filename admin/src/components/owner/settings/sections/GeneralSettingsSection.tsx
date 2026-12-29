"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  Building2,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Trash2,
  UploadCloud,
  Users,
} from "lucide-react";
import { INDIAN_STATES, getInitials } from "../mockData";
import type { GeneralSettingsData, PgType } from "../types";
import {
  BrandBadge,
  BrandButton,
  ConfirmDialog,
  FieldGroup,
  SelectInput,
  SettingsCard,
  TextArea,
  TextInput,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

const PG_TYPES: { value: PgType; label: string; hint: string }[] = [
  { value: "Boys", label: "Boys", hint: "Male residents only" },
  { value: "Girls", label: "Girls", hint: "Female residents only" },
  { value: "Co-living", label: "Co-living", hint: "Mixed wings / floors" },
];

export default function GeneralSettingsSection({
  data,
  onChange,
  onSave,
  onReset,
  saving,
  isDirty,
}: {
  data: GeneralSettingsData;
  onChange: (next: GeneralSettingsData) => void;
  onSave: () => void;
  onReset: () => void;
  saving: boolean;
  isDirty: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resetOpen, setResetOpen] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!data.pgName.trim()) next.pgName = "PG name is required.";
    if (!/^\d{10}$/.test(data.contactNumber.replace(/\D/g, ""))) {
      next.contactNumber = "Enter a valid 10-digit contact number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailAddress.trim())) {
      next.emailAddress = "Enter a valid email address.";
    }
    if (!data.address.trim()) next.address = "Street address is required.";
    if (!data.city.trim()) next.city = "City is required.";
    if (!/^\d{6}$/.test(data.pinCode.trim())) {
      next.pinCode = "PIN code must be exactly 6 digits.";
    }
    if (data.description.trim().length > 400) {
      next.description = "Description should stay under 400 characters.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast(
        "error",
        "Please fix validation errors",
        "Review the highlighted fields before saving general settings."
      );
      return;
    }
    onSave();
  };

  const handleLogoFile = (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      showToast("error", "Unsupported file type", "Upload a PNG, JPG, WebP, or SVG logo.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("error", "File too large", "Logo image must be smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...data, logoUrl: reader.result });
        showToast("info", "Logo preview updated", "Click Save Changes to keep this logo.");
      }
    };
    reader.readAsDataURL(file);
  };

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Brand Identity & Logo Card */}
      <SettingsCard
        title="PG Brand Identity"
        description="Configure your property name, resident type, and official logo displayed across receipts and communications."
        icon={Building2}
        badge={
          isDirty ? <BrandBadge tone="warning">Unsaved changes</BrandBadge> : undefined
        }
      >
        <div className="space-y-6">
          {/* Logo Upload Strip */}
          <div
            className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border border-dashed transition-colors ${
              isDark
                ? "bg-[#0E1A2B] border-[#2F496B]"
                : "bg-[#F8FAFD] border-[#CBD9EA]"
            }`}
          >
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 border-[#CDECE7] bg-[#0F8B83] flex items-center justify-center shadow-sm">
              {data.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.logoUrl}
                  alt="PG Logo preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl font-extrabold tracking-tight text-[#F5F8FC]">
                  {getInitials(data.pgName)}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-bold tracking-tight">PG Logo Upload</p>
                <BrandBadge tone="beige">PNG · JPG · SVG</BrandBadge>
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                }`}
              >
                Recommended square aspect ratio (512×512 px, max 2 MB). Preview updates immediately in browser.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    handleLogoFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <BrandButton
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {data.logoUrl ? (
                    <ImagePlus className="w-3.5 h-3.5" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  {data.logoUrl ? "Replace Logo" : "Upload Logo"}
                </BrandButton>
                {data.logoUrl && (
                  <BrandButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onChange({ ...data, logoUrl: null });
                      showToast("info", "Logo removed", "Default PG monogram restored.");
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#0F8B83]" />
                    Remove
                  </BrandButton>
                )}
              </div>
            </div>

            {/* Subtle Property Visual Preview on the right */}
            <div className="hidden md:block relative w-44 h-24 rounded-xl overflow-hidden border border-[#E1EAF4] shrink-0 shadow-xs">
              <Image
                src="/images/pg-exterior-2.jpg"
                alt={data.pgName || "Property preview"}
                fill
                sizes="176px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#04241E]/75 via-transparent to-transparent"
              />
              <span className="absolute bottom-2 left-2.5 right-2.5 text-[10px] font-bold text-white truncate">
                {data.city ? `${data.city} · ${data.pgType}` : data.pgType}
              </span>
            </div>
          </div>

          {/* PG Name & PG Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldGroup
              label="PG Name"
              htmlFor="pg-name"
              required
              error={errors.pgName}
              helper="Displayed on rent receipts, announcements, and admin views."
            >
              <TextInput
                id="pg-name"
                icon={Building2}
                value={data.pgName}
                error={Boolean(errors.pgName)}
                onChange={(e) => {
                  onChange({ ...data, pgName: e.target.value });
                  clearError("pgName");
                }}
                placeholder="e.g. PG Mitra Residency"
              />
            </FieldGroup>

            <FieldGroup
              label="PG Type"
              required
              helper="Defines the primary accommodation category for your property."
            >
              <div
                className="grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="PG Type"
              >
                {PG_TYPES.map((option) => {
                  const active = data.pgType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChange({ ...data, pgType: option.value })}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? "bg-[#0F8B83] text-[#FFFFFF] border-[#08756E] shadow-sm"
                          : isDark
                          ? "bg-[#0E1A2B] text-[#C4D5E8] border-[#243C59] hover:border-[#0F8B83]/60"
                          : "bg-[#F8FAFD] text-[#1E3A6E] border-[#E1EAF4] hover:border-[#0F8B83]/45 hover:bg-[#E8F7F5]"
                      }`}
                    >
                      <span className="flex items-center justify-center gap-1 text-[12.5px] font-bold">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </FieldGroup>
          </div>

          {/* Description */}
          <FieldGroup
            label="PG Description"
            htmlFor="pg-description"
            error={errors.description}
            helper={`${data.description.length}/400 characters`}
          >
            <TextArea
              id="pg-description"
              rows={3}
              maxLength={420}
              value={data.description}
              error={Boolean(errors.description)}
              onChange={(e) => {
                onChange({ ...data, description: e.target.value });
                clearError("description");
              }}
              placeholder="Write a concise overview of your PG, nearby landmarks, and resident community..."
            />
          </FieldGroup>
        </div>
      </SettingsCard>

      {/* Contact & Address Card */}
      <SettingsCard
        title="Contact & Location Details"
        description="Primary front-desk phone, email, and verified street address for student communication and invoices."
        icon={MapPin}
        footer={
          <>
            <p
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Changes are saved securely to your PG record in MongoDB.
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
              <BrandButton
                variant="outline"
                onClick={() => setResetOpen(true)}
                disabled={saving}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </BrandButton>
              <BrandButton type="submit" loading={saving}>
                <Save className="w-3.5 h-3.5" />
                Save Changes
              </BrandButton>
            </div>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldGroup
              label="Contact Number"
              htmlFor="pg-phone"
              required
              error={errors.contactNumber}
            >
              <TextInput
                id="pg-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                icon={Phone}
                value={data.contactNumber}
                error={Boolean(errors.contactNumber)}
                onChange={(e) => {
                  onChange({
                    ...data,
                    contactNumber: e.target.value.replace(/\D/g, "").slice(0, 10),
                  });
                  clearError("contactNumber");
                }}
                placeholder="10-digit mobile number"
              />
            </FieldGroup>

            <FieldGroup
              label="Email Address"
              htmlFor="pg-email"
              required
              error={errors.emailAddress}
            >
              <TextInput
                id="pg-email"
                type="email"
                icon={Mail}
                value={data.emailAddress}
                error={Boolean(errors.emailAddress)}
                onChange={(e) => {
                  onChange({ ...data, emailAddress: e.target.value });
                  clearError("emailAddress");
                }}
                placeholder="desk@yourpg.in"
              />
            </FieldGroup>
          </div>

          <FieldGroup
            label="PG Address"
            htmlFor="pg-address"
            required
            error={errors.address}
          >
            <TextInput
              id="pg-address"
              icon={MapPin}
              value={data.address}
              error={Boolean(errors.address)}
              onChange={(e) => {
                onChange({ ...data, address: e.target.value });
                clearError("address");
              }}
              placeholder="Building number, street, landmark"
            />
          </FieldGroup>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FieldGroup
              label="City"
              htmlFor="pg-city"
              required
              error={errors.city}
            >
              <TextInput
                id="pg-city"
                value={data.city}
                error={Boolean(errors.city)}
                onChange={(e) => {
                  onChange({ ...data, city: e.target.value });
                  clearError("city");
                }}
                placeholder="e.g. Pune"
              />
            </FieldGroup>

            <FieldGroup label="State" htmlFor="pg-state" required>
              <SelectInput
                id="pg-state"
                value={data.state}
                onChange={(e) => onChange({ ...data, state: e.target.value })}
              >
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup
              label="PIN Code"
              htmlFor="pg-pincode"
              required
              error={errors.pinCode}
            >
              <TextInput
                id="pg-pincode"
                inputMode="numeric"
                maxLength={6}
                value={data.pinCode}
                error={Boolean(errors.pinCode)}
                onChange={(e) => {
                  onChange({
                    ...data,
                    pinCode: e.target.value.replace(/\D/g, "").slice(0, 6),
                  });
                  clearError("pinCode");
                }}
                placeholder="411036"
              />
            </FieldGroup>
          </div>
        </div>
      </SettingsCard>

      <ConfirmDialog
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset General Settings?"
        message="This will restore all fields in General Settings back to their default placeholder values. Any unsaved edits in this section will be lost."
        confirmLabel="Reset Settings"
        onConfirm={() => {
          onReset();
          setErrors({});
          setResetOpen(false);
        }}
      />
    </form>
  );
}
