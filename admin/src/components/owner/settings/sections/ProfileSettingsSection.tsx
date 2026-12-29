"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  Briefcase,
  Camera,
  CheckCircle2,
  Mail,
  Phone,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import { getInitials } from "../mockData";
import type { ProfileSettingsData } from "../types";
import {
  BrandBadge,
  BrandButton,
  FieldGroup,
  SettingsCard,
  TextInput,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

export default function ProfileSettingsSection({
  data,
  accountRoleLabel,
  onChange,
  onSave,
  saving,
}: {
  data: ProfileSettingsData;
  accountRoleLabel: string;
  onChange: (next: ProfileSettingsData) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handlePhotoChange = (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast("error", "Unsupported format", "Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast("error", "Image too large", "Profile picture must be under 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...data, avatarUrl: reader.result });
        showToast("info", "Photo ready", "Click Update Profile to apply your new picture.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (data.fullName.trim().length < 2) {
      next.fullName = "Enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!/^\d{10}$/.test(data.mobileNumber.replace(/\D/g, ""))) {
      next.mobileNumber = "Enter a valid 10-digit mobile number.";
    }
    if (!data.designation.trim()) {
      next.designation = "Designation is required.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showToast("error", "Check profile details", "Please fix the highlighted fields.");
      return;
    }
    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Profile Hero Card with Scenic Cover Photo */}
      <section
        className={`rounded-2xl border overflow-hidden ${
          isDark
            ? "bg-[#112033] border-[#223854] shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
            : "bg-white border-[#E1EAF4] shadow-[0_1px_2px_rgba(16,42,86,0.03),0_10px_28px_-14px_rgba(15,139,131,0.08)]"
        }`}
      >
        <div className="relative h-28 sm:h-32 w-full overflow-hidden">
          <Image
            src="/images/Blue Morning Hostel Landscape.png"
            alt="PG Mitra scenic backdrop"
            fill
            sizes="(max-width: 1024px) 100vw, 960px"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#04241E]/80 via-[#063A32]/45 to-[#0F8B83]/25"
          />
          <div className="absolute bottom-3 right-4 hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#04241E]/55 backdrop-blur-xs border border-white/20 text-[10.5px] font-semibold text-[#E8F7F5]">
            <Shield className="w-3 h-3 text-[#34D399]" />
            PG Mitra Admin Account
          </div>
        </div>

        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-11 sm:-mt-12 relative z-10">
            <div className="relative w-24 h-24 shrink-0">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white bg-gradient-to-br from-[#0F8B83] to-[#063A32] flex items-center justify-center shadow-[0_12px_28px_-8px_rgba(4,36,30,0.45)]">
                {data.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.avatarUrl}
                    alt={data.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-extrabold text-[#F5F8FC] tracking-tight">
                    {getInitials(data.fullName)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change profile picture"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0F8B83] text-white border-2 border-white flex items-center justify-center shadow-md hover:bg-[#08756E] transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-w-0 space-y-1.5 sm:pb-0.5">
              <div className="flex items-center flex-wrap gap-2">
                <h3 className="text-lg font-extrabold tracking-tight truncate">
                  {data.fullName || "Admin Name"}
                </h3>
                <BrandBadge tone="maroon">
                  <Shield className="w-3 h-3" />
                  {accountRoleLabel}
                </BrandBadge>
                <BrandBadge tone="success">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </BrandBadge>
              </div>
              <p
                className={`text-xs font-medium ${
                  isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"
                }`}
              >
                {data.designation || "Property Administrator"} · {data.email}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  handlePhotoChange(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <BrandButton
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="w-3.5 h-3.5" />
                Change Photo
              </BrandButton>
              {data.avatarUrl && (
                <BrandButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onChange({ ...data, avatarUrl: null });
                    showToast("info", "Photo removed", "Reverted to initials avatar.");
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#0F8B83]" />
                  Remove
                </BrandButton>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Personal Details Form */}
      <SettingsCard
        title="Personal Information"
        description="Update your administrator identity and primary contact details."
        icon={User}
        footer={
          <>
            <p
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Account role changes are managed at platform level for security.
            </p>
            <BrandButton type="submit" loading={saving}>
              Update Profile
            </BrandButton>
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FieldGroup
            label="Admin Full Name"
            htmlFor="admin-name"
            required
            error={errors.fullName}
          >
            <TextInput
              id="admin-name"
              icon={User}
              value={data.fullName}
              error={Boolean(errors.fullName)}
              onChange={(e) => {
                onChange({ ...data, fullName: e.target.value });
                setErrors((p) => ({ ...p, fullName: "" }));
              }}
              placeholder="Enter full name"
            />
          </FieldGroup>

          <FieldGroup
            label="Email Address"
            htmlFor="admin-email"
            required
            error={errors.email}
          >
            <TextInput
              id="admin-email"
              type="email"
              icon={Mail}
              value={data.email}
              error={Boolean(errors.email)}
              onChange={(e) => {
                onChange({ ...data, email: e.target.value });
                setErrors((p) => ({ ...p, email: "" }));
              }}
              placeholder="name@pgmitra.in"
            />
          </FieldGroup>

          <FieldGroup
            label="Mobile Number"
            htmlFor="admin-mobile"
            required
            error={errors.mobileNumber}
          >
            <TextInput
              id="admin-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              icon={Phone}
              value={data.mobileNumber}
              error={Boolean(errors.mobileNumber)}
              onChange={(e) => {
                onChange({
                  ...data,
                  mobileNumber: e.target.value.replace(/\D/g, "").slice(0, 10),
                });
                setErrors((p) => ({ ...p, mobileNumber: "" }));
              }}
              placeholder="10-digit mobile number"
            />
          </FieldGroup>

          <FieldGroup
            label="Designation"
            htmlFor="admin-designation"
            required
            error={errors.designation}
          >
            <TextInput
              id="admin-designation"
              icon={Briefcase}
              value={data.designation}
              error={Boolean(errors.designation)}
              onChange={(e) => {
                onChange({ ...data, designation: e.target.value });
                setErrors((p) => ({ ...p, designation: "" }));
              }}
              placeholder="e.g. PG Owner & Administrator"
            />
          </FieldGroup>
        </div>
      </SettingsCard>
    </form>
  );
}
