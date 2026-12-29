"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Lock,
  Mail,
  Pencil,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  PERMISSION_DEFINITIONS,
  ROLE_DEFAULT_PERMISSIONS,
  getInitials,
} from "../mockData";
import { getApiErrorMessage, permissionsMapToArray, settingsApi } from "../settingsApi";
import type {
  PermissionKey,
  StaffMember,
  StaffRole,
  StaffStatus,
} from "../types";
import {
  BrandBadge,
  BrandButton,
  ConfirmDialog,
  FieldGroup,
  ModalShell,
  SelectInput,
  SettingsCard,
  TextInput,
  ToggleRow,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

const STAFF_ROLES: StaffRole[] = [
  "Property Manager",
  "Warden",
  "Accountant",
  "Front Desk",
];

const STAFF_STATUSES: StaffStatus[] = ["Active", "Invited", "Inactive"];

function getStatusTone(status: StaffStatus) {
  if (status === "Active") return "success";
  if (status === "Invited") return "blue";
  return "neutral";
}

function getRoleTone(role: StaffRole) {
  if (role === "Property Manager") return "maroon";
  if (role === "Accountant") return "beige";
  if (role === "Warden") return "blue";
  return "neutral";
}

export default function StaffPermissionsSection({
  hasPg = true,
}: {
  hasPg?: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(hasPg);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("All");

  // Add / Edit Staff modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Warden" as StaffRole,
    status: "Active" as StaffStatus,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Permissions modal
  const [permTarget, setPermTarget] = useState<StaffMember | null>(null);
  const [permDraft, setPermDraft] = useState<Record<PermissionKey, boolean> | null>(
    null
  );

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  useEffect(() => {
    if (!hasPg) return;
    let active = true;
    settingsApi
      .listStaff()
      .then((res) => {
        if (active) setStaff(res.data || []);
      })
      .catch((err: unknown) => {
        if (active) {
          showToast(
            "error",
            "Unable to load staff",
            getApiErrorMessage(err, "Please try again shortly.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasPg, showToast]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      const matchesRole = roleFilter === "All" || m.role === roleFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.role.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [staff, search, roleFilter]);

  const openAddModal = () => {
    setEditingMember(null);
    setFormState({
      name: "",
      email: "",
      phone: "",
      role: "Warden",
      status: "Invited",
    });
    setFormErrors({});
    setEditorOpen(true);
  };

  const openEditModal = (member: StaffMember) => {
    setEditingMember(member);
    setFormState({
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
      status: member.status,
    });
    setFormErrors({});
    setEditorOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const errs: Record<string, string> = {};
    if (formState.name.trim().length < 2) errs.name = "Staff name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (!/^\d{10}$/.test(formState.phone.replace(/\D/g, ""))) {
      errs.phone = "Enter a valid 10-digit phone number.";
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      if (editingMember) {
        const res = await settingsApi.updateStaff(editingMember.id, {
          name: formState.name.trim(),
          email: formState.email.trim(),
          phone: formState.phone.trim(),
          role: formState.role,
          status: formState.status,
        });
        setStaff((prev) =>
          prev.map((m) => (m.id === editingMember.id ? res.data : m))
        );
        showToast(
          "success",
          "Staff member updated",
          `${res.data.name} (${res.data.role}) saved to database.`
        );
      } else {
        const res = await settingsApi.createStaff({
          name: formState.name.trim(),
          email: formState.email.trim(),
          phone: formState.phone.trim(),
          role: formState.role,
          status: formState.status,
        });
        setStaff((prev) => [res.data, ...prev]);
        showToast(
          "success",
          "New staff added",
          `${res.data.name} added as ${res.data.role}.`
        );
      }
      setEditorOpen(false);
    } catch (err: unknown) {
      showToast(
        "error",
        editingMember ? "Update failed" : "Could not add staff",
        getApiErrorMessage(err, "Please review the fields and try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openPermissions = (member: StaffMember) => {
    setPermTarget(member);
    setPermDraft({ ...member.permissions });
  };

  const handleSavePermissions = async () => {
    if (!permTarget || !permDraft || submitting) return;
    setSubmitting(true);
    try {
      const res = await settingsApi.updateStaff(permTarget.id, {
        permissions: permissionsMapToArray(permDraft),
      });
      setStaff((prev) =>
        prev.map((m) => (m.id === permTarget.id ? res.data : m))
      );
      showToast(
        "success",
        "Permissions updated",
        `Access controls saved for ${permTarget.name}.`
      );
      setPermTarget(null);
      setPermDraft(null);
    } catch (err: unknown) {
      showToast(
        "error",
        "Failed to save permissions",
        getApiErrorMessage(err, "Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || submitting) return;
    setSubmitting(true);
    try {
      await settingsApi.deleteStaff(deleteTarget.id);
      setStaff((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast(
        "info",
        "Staff member removed",
        `${deleteTarget.name} access has been revoked.`
      );
      setDeleteTarget(null);
    } catch (err: unknown) {
      showToast(
        "error",
        "Failed to remove staff",
        getApiErrorMessage(err, "Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const countPermissions = (member: StaffMember) =>
    Object.values(member.permissions).filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Restricted Super Admin Boundary Banner */}
      <div
        className={`flex items-start gap-3 p-4 rounded-2xl border ${
          isDark
            ? "bg-[#CDECE7]/10 border-[#CDECE7]/25 text-[#D1FAE5]"
            : "bg-[#E8F7F5] border-[#A7E2DC] text-[#063A32]"
        }`}
      >
        <ShieldAlert className="w-4.5 h-4.5 shrink-0 mt-0.5 text-[#0F8B83]" />
        <p className="text-xs leading-relaxed">
          <span className="font-bold">Property-Level Access Only:</span> PG Admin can assign operational permissions for students, payments, rooms, and notifications. Super Admin permissions are strictly isolated on the backend and cannot be granted from this dashboard.
        </p>
      </div>

      {/* Staff List Card */}
      <SettingsCard
        title="Staff & Permissions"
        description="Manage wardens, managers, accountants, and front-desk access for your PG."
        icon={Users}
        badge={<BrandBadge tone="blue">{staff.length} team members</BrandBadge>}
        headerAction={
          <BrandButton onClick={openAddModal} size="sm" disabled={!hasPg}>
            <UserPlus className="w-3.5 h-3.5" />
            Add New Staff
          </BrandButton>
        }
      >
        {!hasPg ? (
          <p className="py-10 text-center text-xs text-[#7186A5]">
            Add your PG property first to invite and manage staff members.
          </p>
        ) : loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#7186A5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F8B83]" />
            <span>Loading staff directory...</span>
          </div>
        ) : (
          <>
            {/* Search & Filter Row */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <div className="flex-1">
                <TextInput
                  icon={Search}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by staff name, email, phone, or role..."
                />
              </div>
              <div className="sm:w-48">
                <SelectInput
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="All">All Roles</option>
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </SelectInput>
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto rounded-xl border border-[#E1EAF4]/80">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`text-[11px] font-bold uppercase tracking-wider border-b ${
                      isDark
                        ? "bg-[#0E1A2B] border-[#20344D] text-[#8FA8C6]"
                        : "bg-[#F8FAFD] border-[#EFF4FA] text-[#7186A5]"
                    }`}
                  >
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Assigned Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Access</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y ${
                    isDark ? "divide-[#1E334D]" : "divide-[#EFF4FA]"
                  }`}
                >
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className={`py-10 text-center text-xs ${
                          isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                        }`}
                      >
                        {staff.length === 0
                          ? "No staff members added yet. Click Add New Staff to get started."
                          : "No staff members match your current filter."}
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((member) => (
                      <tr
                        key={member.id}
                        className={`transition-colors ${
                          isDark ? "hover:bg-white/[0.03]" : "hover:bg-[#F8FAFD]/70"
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#0F8B83]/12 text-[#0F8B83] border border-[#0F8B83]/20 flex items-center justify-center text-xs font-extrabold shrink-0">
                              {getInitials(member.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-bold truncate">
                                {member.name}
                              </p>
                              <p
                                className={`text-[11px] ${
                                  isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                                }`}
                              >
                                Joined {member.joinedAt}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium">{member.email}</p>
                          <p
                            className={`text-[11px] mt-0.5 tabular-nums ${
                              isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                            }`}
                          >
                            +91 {member.phone}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <BrandBadge tone={getRoleTone(member.role)}>
                            {member.role}
                          </BrandBadge>
                        </td>
                        <td className="py-3.5 px-4">
                          <BrandBadge tone={getStatusTone(member.status)}>
                            {member.status}
                          </BrandBadge>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              isDark ? "text-[#C4D5E8]" : "text-[#334E73]"
                            }`}
                          >
                            {countPermissions(member)} / {PERMISSION_DEFINITIONS.length} perms
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <BrandButton
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(member)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </BrandButton>
                            <BrandButton
                              variant="blue"
                              size="sm"
                              onClick={() => openPermissions(member)}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Permissions
                            </BrandButton>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(member)}
                              aria-label={`Remove ${member.name}`}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                isDark
                                  ? "text-[#6F8AAD] hover:bg-rose-500/20 hover:text-rose-300"
                                  : "text-[#7186A5] hover:bg-rose-50 hover:text-rose-700"
                              }`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card List */}
            <div className="lg:hidden space-y-3">
              {filteredStaff.length === 0 ? (
                <p
                  className={`py-8 text-center text-xs rounded-xl border border-dashed ${
                    isDark
                      ? "border-[#2C4768] text-[#6F8AAD]"
                      : "border-[#E1EAF4] text-[#7186A5]"
                  }`}
                >
                  {staff.length === 0
                    ? "No staff members added yet."
                    : "No staff members match your search."}
                </p>
              ) : (
                filteredStaff.map((member) => (
                  <div
                    key={member.id}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isDark
                        ? "bg-[#0E1A2B] border-[#20344D]"
                        : "bg-[#F8FAFD] border-[#E1EAF4]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#0F8B83] text-[#FFFFFF] flex items-center justify-center text-xs font-extrabold shrink-0">
                          {getInitials(member.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{member.name}</p>
                          <p
                            className={`text-xs truncate ${
                              isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                            }`}
                          >
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <BrandBadge tone={getStatusTone(member.status)}>
                        {member.status}
                      </BrandBadge>
                    </div>

                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <BrandBadge tone={getRoleTone(member.role)}>
                        {member.role}
                      </BrandBadge>
                      <span
                        className={`tabular-nums ${
                          isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                        }`}
                      >
                        +91 {member.phone}
                      </span>
                      <span
                        className={`font-semibold ${
                          isDark ? "text-[#C4D5E8]" : "text-[#334E73]"
                        }`}
                      >
                        · {countPermissions(member)}/{PERMISSION_DEFINITIONS.length} permissions
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E1EAF4]/60">
                      <BrandButton
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(member)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit Staff
                      </BrandButton>
                      <BrandButton
                        variant="blue"
                        size="sm"
                        onClick={() => openPermissions(member)}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Manage Perms
                      </BrandButton>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </SettingsCard>

      {/* Add / Edit Staff Modal */}
      <ModalShell
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingMember ? "Edit Staff Member" : "Add New Staff Member"}
        description="Assign a PG-level operational role. Super Admin permissions are unavailable."
        footer={
          <>
            <BrandButton variant="outline" onClick={() => setEditorOpen(false)} disabled={submitting}>
              Cancel
            </BrandButton>
            <BrandButton onClick={handleSaveMember} loading={submitting}>
              {editingMember ? "Save Changes" : "Add Staff"}
            </BrandButton>
          </>
        }
      >
        <form onSubmit={handleSaveMember} className="space-y-4" noValidate>
          <FieldGroup
            label="Staff Name"
            htmlFor="staff-name"
            required
            error={formErrors.name}
          >
            <TextInput
              id="staff-name"
              value={formState.name}
              error={Boolean(formErrors.name)}
              onChange={(e) => {
                setFormState((p) => ({ ...p, name: e.target.value }));
                setFormErrors((p) => ({ ...p, name: "" }));
              }}
              placeholder="e.g. Suresh Verma"
            />
          </FieldGroup>

          <FieldGroup
            label="Email Address"
            htmlFor="staff-email"
            required
            error={formErrors.email}
          >
            <TextInput
              id="staff-email"
              type="email"
              icon={Mail}
              value={formState.email}
              error={Boolean(formErrors.email)}
              onChange={(e) => {
                setFormState((p) => ({ ...p, email: e.target.value }));
                setFormErrors((p) => ({ ...p, email: "" }));
              }}
              placeholder="staff@yourpg.in"
            />
          </FieldGroup>

          <FieldGroup
            label="Phone Number"
            htmlFor="staff-phone"
            required
            error={formErrors.phone}
          >
            <TextInput
              id="staff-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              icon={Phone}
              value={formState.phone}
              error={Boolean(formErrors.phone)}
              onChange={(e) => {
                setFormState((p) => ({
                  ...p,
                  phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                }));
                setFormErrors((p) => ({ ...p, phone: "" }));
              }}
              placeholder="10-digit mobile number"
            />
          </FieldGroup>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldGroup label="Assigned Role" htmlFor="staff-role" required>
              <SelectInput
                id="staff-role"
                value={formState.role}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    role: e.target.value as StaffRole,
                  }))
                }
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup label="Account Status" htmlFor="staff-status" required>
              <SelectInput
                id="staff-status"
                value={formState.status}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    status: e.target.value as StaffStatus,
                  }))
                }
              >
                {STAFF_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          </div>
        </form>
      </ModalShell>

      {/* Manage Permissions Modal */}
      <ModalShell
        isOpen={Boolean(permTarget && permDraft)}
        onClose={() => {
          setPermTarget(null);
          setPermDraft(null);
        }}
        title={`Manage Permissions — ${permTarget?.name ?? ""}`}
        description={`Role: ${permTarget?.role ?? ""}. Toggle individual property permissions below.`}
        maxWidth="max-w-xl"
        footer={
          <>
            <BrandButton
              variant="outline"
              disabled={submitting}
              onClick={() => {
                if (permTarget) {
                  setPermDraft({ ...ROLE_DEFAULT_PERMISSIONS[permTarget.role] });
                }
              }}
            >
              Apply Role Defaults
            </BrandButton>
            <BrandButton onClick={handleSavePermissions} loading={submitting}>
              Save Permissions
            </BrandButton>
          </>
        }
      >
        {permDraft && (
          <div className="space-y-3">
            {PERMISSION_DEFINITIONS.map((perm) => (
              <ToggleRow
                key={perm.key}
                title={perm.label}
                description={perm.description}
                badge={<BrandBadge tone="neutral">{perm.category}</BrandBadge>}
                checked={permDraft[perm.key]}
                onChange={(val) =>
                  setPermDraft((prev) =>
                    prev ? { ...prev, [perm.key]: val } : prev
                  )
                }
              />
            ))}

            <div
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs mt-2 ${
                isDark
                  ? "bg-[#0E1A2B] border-[#243C59] text-[#6F8AAD]"
                  : "bg-[#F5F8FC] border-[#E1EAF4] text-[#7186A5]"
              }`}
            >
              <Lock className="w-4 h-4 shrink-0 text-[#0F8B83]" />
              <span>
                Super Admin permissions (platform billing, global tenants, system security) are locked on the server and inaccessible to PG Admin accounts.
              </span>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Delete Staff Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Staff Member?"
        message={`Are you sure you want to remove ${deleteTarget?.name ?? "this member"} from your PG staff list? Their access will be revoked immediately.`}
        confirmLabel="Remove Staff"
        loading={submitting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
