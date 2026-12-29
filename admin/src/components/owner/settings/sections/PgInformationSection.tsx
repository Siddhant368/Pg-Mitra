"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  BedDouble,
  Building,
  Check,
  Clock,
  DoorOpen,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  ScrollText,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { AVAILABLE_FACILITIES } from "../mockData";
import type { PgInformationData, PropertyImageItem } from "../types";
import {
  BrandBadge,
  BrandButton,
  ConfirmDialog,
  FieldGroup,
  ModalShell,
  SettingsCard,
  TextInput,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

export default function PgInformationSection({
  data,
  onChange,
  onSave,
  saving,
}: {
  data: PgInformationData;
  onChange: (next: PgInformationData) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [newFacility, setNewFacility] = useState("");
  const [newRule, setNewRule] = useState("");
  const [newRuleMandatory, setNewRuleMandatory] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<PropertyImageItem | null>(null);
  const [imageToDelete, setImageToDelete] = useState<PropertyImageItem | null>(null);

  const allFacilities = Array.from(
    new Set([...AVAILABLE_FACILITIES, ...data.facilities])
  );

  const toggleFacility = (facility: string) => {
    const exists = data.facilities.includes(facility);
    onChange({
      ...data,
      facilities: exists
        ? data.facilities.filter((f) => f !== facility)
        : [...data.facilities, facility],
    });
  };

  const addCustomFacility = () => {
    const trimmed = newFacility.trim();
    if (!trimmed) return;
    if (data.facilities.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      showToast("warning", "Already added", `${trimmed} is already in your facilities list.`);
      return;
    }
    onChange({ ...data, facilities: [...data.facilities, trimmed] });
    setNewFacility("");
    showToast("success", "Facility added", `${trimmed} enabled for this property.`);
  };

  const addRule = () => {
    const trimmed = newRule.trim();
    if (!trimmed) return;
    onChange({
      ...data,
      rules: [
        ...data.rules,
        { id: `rule-${Date.now()}`, text: trimmed, mandatory: newRuleMandatory },
      ],
    });
    setNewRule("");
    showToast("success", "Rule added", "House rule added to your property guidelines.");
  };

  const handleImageUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter((f) =>
      ["image/png", "image/jpeg", "image/webp"].includes(f.type)
    );
    if (validFiles.length === 0) {
      showToast("error", "Invalid images", "Please select PNG, JPG, or WebP images.");
      return;
    }
    validFiles.slice(0, 4).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const item: PropertyImageItem = {
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url: reader.result,
            label: file.name.replace(/\.[^.]+$/, "").slice(0, 32),
            isCover: data.images.length === 0,
          };
          onChange({ ...data, images: [...data.images, item] });
        }
      };
      reader.readAsDataURL(file);
    });
    showToast("info", "Images added", `${Math.min(validFiles.length, 4)} photo(s) added to gallery preview.`);
  };

  const handleValidateAndSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!data.propertyName.trim()) next.propertyName = "Property name is required.";
    if (data.totalFloors < 1) next.totalFloors = "At least 1 floor.";
    if (data.totalRooms < 1) next.totalRooms = "At least 1 room.";
    if (data.totalBeds < data.totalRooms) {
      next.totalBeds = "Total beds should be at least equal to total rooms.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showToast("error", "Validation failed", "Please review your property capacity details.");
      return;
    }
    onSave();
  };

  const avgBedsPerRoom =
    data.totalRooms > 0 ? (data.totalBeds / data.totalRooms).toFixed(1) : "0.0";

  return (
    <form onSubmit={handleValidateAndSave} className="space-y-5" noValidate>
      {/* Top Snapshot Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Floors", value: data.totalFloors, icon: Layers, tone: "maroon" },
          { label: "Total Rooms", value: data.totalRooms, icon: DoorOpen, tone: "beige" },
          { label: "Total Beds", value: data.totalBeds, icon: BedDouble, tone: "blue" },
          { label: "Avg Beds / Room", value: avgBedsPerRoom, icon: Sparkles, tone: "maroon" },
        ].map((stat) => {
          const Icon = stat.icon;
          const iconCls =
            stat.tone === "maroon"
              ? isDark
                ? "bg-[#0F8B83]/28 text-[#6EE7B7]"
                : "bg-[#0F8B83]/10 text-[#0F8B83]"
              : stat.tone === "beige"
              ? isDark
                ? "bg-[#CDECE7]/18 text-[#CDECE7]"
                : "bg-[#CDECE7]/45 text-[#063A32]"
              : isDark
              ? "bg-[#93C5FD]/18 text-[#BFDBFE]"
              : "bg-[#93C5FD]/30 text-[#1E40AF]";
          return (
            <div
              key={stat.label}
              className={`rounded-2xl border p-4 transition-all ${
                isDark
                  ? "bg-[#112033] border-[#223854]"
                  : "bg-white border-[#E1EAF4] shadow-[0_1px_2px_rgba(16,42,86,0.03)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11.5px] font-semibold ${
                    isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                  }`}
                >
                  {stat.label}
                </span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconCls}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold tracking-tight mt-2 tabular-nums">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Property Details & Check-in/out */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <SettingsCard
          className="xl:col-span-2"
          title="Property Overview & Capacity"
          description="Keep your building name and structural inventory accurate across rooms and occupancy reports."
          icon={Building}
        >
          <div className="space-y-4">
            <FieldGroup
              label="Property Name"
              htmlFor="prop-name"
              required
              error={errors.propertyName}
            >
              <TextInput
                id="prop-name"
                icon={Building}
                value={data.propertyName}
                error={Boolean(errors.propertyName)}
                onChange={(e) => {
                  onChange({ ...data, propertyName: e.target.value });
                  setErrors((p) => ({ ...p, propertyName: "" }));
                }}
              />
            </FieldGroup>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldGroup
                label="Total Floors"
                htmlFor="prop-floors"
                required
                error={errors.totalFloors}
              >
                <TextInput
                  id="prop-floors"
                  type="number"
                  min={1}
                  max={50}
                  value={data.totalFloors}
                  error={Boolean(errors.totalFloors)}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      totalFloors: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </FieldGroup>

              <FieldGroup
                label="Total Rooms"
                htmlFor="prop-rooms"
                required
                error={errors.totalRooms}
              >
                <TextInput
                  id="prop-rooms"
                  type="number"
                  min={1}
                  max={500}
                  value={data.totalRooms}
                  error={Boolean(errors.totalRooms)}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      totalRooms: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </FieldGroup>

              <FieldGroup
                label="Total Beds"
                htmlFor="prop-beds"
                required
                error={errors.totalBeds}
              >
                <TextInput
                  id="prop-beds"
                  type="number"
                  min={1}
                  max={2000}
                  value={data.totalBeds}
                  error={Boolean(errors.totalBeds)}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      totalBeds: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </FieldGroup>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Check-in & Check-out"
          description="Standard timings shared with incoming residents."
          icon={Clock}
        >
          <div className="space-y-4">
            <FieldGroup label="Check-in Time" htmlFor="checkin-time">
              <TextInput
                id="checkin-time"
                type="time"
                value={data.checkInTime}
                onChange={(e) => onChange({ ...data, checkInTime: e.target.value })}
              />
            </FieldGroup>
            <FieldGroup label="Check-out Time" htmlFor="checkout-time">
              <TextInput
                id="checkout-time"
                type="time"
                value={data.checkOutTime}
                onChange={(e) => onChange({ ...data, checkOutTime: e.target.value })}
              />
            </FieldGroup>
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between border ${
                isDark
                  ? "bg-[#93C5FD]/10 border-[#93C5FD]/25 text-[#BFDBFE]"
                  : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]"
              }`}
            >
              <span className="font-medium">Resident window</span>
              <span className="font-bold tabular-nums">
                {data.checkInTime} → {data.checkOutTime}
              </span>
            </div>
          </div>
        </SettingsCard>
      </div>

      {/* Available Facilities Card */}
      <SettingsCard
        title="Available Facilities"
        description="Select every amenity available at your PG. Click a pill to enable or disable."
        icon={Sparkles}
        badge={
          <BrandBadge tone="blue">{data.facilities.length} selected</BrandBadge>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {allFacilities.map((facility) => {
              const selected = data.facilities.includes(facility);
              return (
                <button
                  key={facility}
                  type="button"
                  onClick={() => toggleFacility(facility)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-[0.97] ${
                    selected
                      ? "bg-[#0F8B83] text-[#FFFFFF] border-[#08756E] shadow-xs"
                      : isDark
                      ? "bg-[#0E1A2B] text-[#BDD0E6] border-[#243C59] hover:border-[#0F8B83]/60"
                      : "bg-[#F8FAFD] text-[#334E73] border-[#E1EAF4] hover:border-[#0F8B83]/45 hover:bg-white"
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{facility}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-dashed border-[#E1EAF4]/70">
            <div className="flex-1">
              <TextInput
                value={newFacility}
                onChange={(e) => setNewFacility(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomFacility();
                  }
                }}
                placeholder="Add custom facility (e.g. Terrace Café, Lift)..."
              />
            </div>
            <BrandButton variant="secondary" onClick={addCustomFacility}>
              <Plus className="w-4 h-4" />
              Add Facility
            </BrandButton>
          </div>
        </div>
      </SettingsCard>

      {/* PG Rules Card */}
      <SettingsCard
        title="PG Rules & Guidelines"
        description="Define clear expectations displayed to students during onboarding."
        icon={ScrollText}
        badge={<BrandBadge tone="beige">{data.rules.length} rules</BrandBadge>}
      >
        <div className="space-y-3">
          {data.rules.length === 0 ? (
            <p
              className={`text-xs text-center py-6 rounded-xl border border-dashed ${
                isDark
                  ? "border-[#2C4768] text-[#6F8AAD]"
                  : "border-[#E1EAF4] text-[#7186A5]"
              }`}
            >
              No rules added yet. Add your first house rule below.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.rules.map((rule, idx) => (
                <li
                  key={rule.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                    isDark
                      ? "bg-[#0E1A2B] border-[#20344D]"
                      : "bg-[#F8FAFD] border-[#E1EAF4]"
                  }`}
                >
                  <span className="w-6 h-6 rounded-lg bg-[#0F8B83]/10 text-[#0F8B83] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium leading-relaxed">
                      {rule.text}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          rules: data.rules.map((r) =>
                            r.id === rule.id ? { ...r, mandatory: !r.mandatory } : r
                          ),
                        })
                      }
                      className="mt-1.5 cursor-pointer"
                    >
                      <BrandBadge tone={rule.mandatory ? "maroon" : "neutral"}>
                        {rule.mandatory ? "Mandatory" : "Advisory"}
                      </BrandBadge>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        rules: data.rules.filter((r) => r.id !== rule.id),
                      })
                    }
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                      isDark
                        ? "text-[#6F8AAD] hover:bg-rose-500/20 hover:text-rose-300"
                        : "text-[#7186A5] hover:bg-rose-50 hover:text-rose-700"
                    }`}
                    aria-label="Remove rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="flex-1">
              <TextInput
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addRule();
                  }
                }}
                placeholder="Write a new PG rule..."
              />
            </div>
            <label
              className={`inline-flex items-center gap-2 px-3 h-11 rounded-xl border text-xs font-semibold cursor-pointer shrink-0 ${
                isDark
                  ? "bg-[#0E1A2B] border-[#243C59] text-[#E2ECF7]"
                  : "bg-[#F8FAFD] border-[#E1EAF4] text-[#1E3A6E]"
              }`}
            >
              <input
                type="checkbox"
                checked={newRuleMandatory}
                onChange={(e) => setNewRuleMandatory(e.target.checked)}
                className="accent-[#0F8B83] w-3.5 h-3.5"
              />
              Mandatory
            </label>
            <BrandButton variant="secondary" onClick={addRule}>
              <Plus className="w-4 h-4" />
              Add Rule
            </BrandButton>
          </div>
        </div>
      </SettingsCard>

      {/* Property Images Gallery Card */}
      <SettingsCard
        title="Property Images"
        description="Showcase exterior views and room types. Mark one photo as your cover image."
        icon={ImageIcon}
        headerAction={
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                handleImageUpload(e.target.files);
                e.target.value = "";
              }}
            />
            <BrandButton
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Upload Images
            </BrandButton>
          </>
        }
        footer={
          <>
            <span
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              {data.images.length} photo(s) in property gallery
            </span>
            <BrandButton type="submit" loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Save PG Information
            </BrandButton>
          </>
        }
      >
        {data.images.length === 0 && (
          <div className="mb-4 space-y-2">
            <p className={`text-xs font-medium ${isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"}`}>
              Sample room inspiration — click <strong>Upload Images</strong> to add your real PG photos:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { src: "/images/room-single.jpg", label: "Single Room Idea" },
                { src: "/images/room-double.jpg", label: "Double Sharing Idea" },
                { src: "/images/room-triple.jpg", label: "Triple Sharing Idea" },
              ].map((sample) => (
                <div
                  key={sample.src}
                  className="relative aspect-[16/10] rounded-xl overflow-hidden border border-[#E1EAF4]/80 opacity-85"
                >
                  <Image
                    src={sample.src}
                    alt={sample.label}
                    fill
                    sizes="(max-width: 640px) 100vw, 300px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04241E]/75 via-transparent to-transparent" />
                  <span className="absolute bottom-2 left-2.5 text-[10.5px] font-semibold text-white">
                    {sample.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {data.images.map((img) => (
            <div
              key={img.id}
              className={`group relative rounded-2xl overflow-hidden border transition-all ${
                img.isCover
                  ? "border-[#0F8B83] ring-2 ring-[#0F8B83]/20"
                  : isDark
                  ? "border-[#243C59]"
                  : "border-[#E1EAF4]"
              }`}
            >
              <button
                type="button"
                onClick={() => setPreviewImage(img)}
                className="block w-full aspect-[4/3] overflow-hidden bg-[#F5F8FC] cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.label}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>

              {img.isCover && (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F8B83] text-[#FFFFFF] text-[10px] font-bold shadow-md">
                  <Star className="w-2.5 h-2.5 fill-current" />
                  Cover
                </span>
              )}

              <div
                className={`p-2.5 flex items-center justify-between gap-2 ${
                  isDark ? "bg-[#0E1A2B]" : "bg-[#F8FAFD]"
                }`}
              >
                <span className="text-xs font-semibold truncate">{img.label}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {!img.isCover && (
                    <button
                      type="button"
                      title="Set as cover image"
                      onClick={() =>
                        onChange({
                          ...data,
                          images: data.images.map((item) => ({
                            ...item,
                            isCover: item.id === img.id,
                          })),
                        })
                      }
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        isDark
                          ? "text-[#8FA8C6] hover:bg-[#CDECE7]/20 hover:text-[#CDECE7]"
                          : "text-[#7186A5] hover:bg-[#CDECE7]/40 hover:text-[#063A32]"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="Delete image"
                    onClick={() => setImageToDelete(img)}
                    className={`p-1 rounded-md transition-colors cursor-pointer ${
                      isDark
                        ? "text-[#8FA8C6] hover:bg-rose-500/20 hover:text-rose-300"
                        : "text-[#7186A5] hover:bg-rose-50 hover:text-rose-700"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={`aspect-[4/3] sm:aspect-auto sm:min-h-[168px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 p-4 transition-all cursor-pointer ${
              isDark
                ? "border-[#2F496B] bg-[#0E1A2B]/60 text-[#8FA8C6] hover:border-[#CDECE7]/60 hover:text-[#CDECE7]"
                : "border-[#CBD9EA] bg-[#F8FAFD] text-[#7186A5] hover:border-[#0F8B83]/60 hover:text-[#0F8B83] hover:bg-[#E8F7F5]"
            }`}
          >
            <UploadCloud className="w-6 h-6" />
            <span className="text-xs font-bold">Add Photo</span>
            <span className="text-[10.5px] opacity-80">PNG, JPG or WebP</span>
          </button>
        </div>
      </SettingsCard>

      {/* Lightbox Preview Modal */}
      <ModalShell
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.label || "Property Image"}
        maxWidth="max-w-2xl"
      >
        {previewImage && (
          <div className="space-y-3">
            <div className="rounded-xl overflow-hidden border border-[#E1EAF4]/60 bg-[#081421]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.label}
                className="w-full max-h-[60vh] object-contain"
              />
            </div>
            <div className="flex justify-end">
              <BrandButton variant="outline" size="sm" onClick={() => setPreviewImage(null)}>
                <X className="w-3.5 h-3.5" />
                Close Preview
              </BrandButton>
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        isOpen={Boolean(imageToDelete)}
        onClose={() => setImageToDelete(null)}
        title="Remove Property Image?"
        message={`Remove "${imageToDelete?.label ?? "this photo"}" from the property gallery preview?`}
        confirmLabel="Remove Photo"
        onConfirm={() => {
          if (!imageToDelete) return;
          const remaining = data.images.filter((i) => i.id !== imageToDelete.id);
          if (imageToDelete.isCover && remaining.length > 0) {
            remaining[0] = { ...remaining[0], isCover: true };
          }
          onChange({ ...data, images: remaining });
          showToast("info", "Photo removed", "Gallery preview updated.");
          setImageToDelete(null);
        }}
      />
    </form>
  );
}
