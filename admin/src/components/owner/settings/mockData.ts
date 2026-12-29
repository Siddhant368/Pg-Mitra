import {
  ActiveSessionItem,
  AllSettingsState,
  LoginActivityItem,
  PermissionKey,
  StaffMember,
  StaffRole,
} from "./types";

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const AVAILABLE_FACILITIES = [
  "High-Speed WiFi",
  "Air Conditioning",
  "Home-Style Meals",
  "Laundry Service",
  "24/7 CCTV Security",
  "Power Backup",
  "Two-Wheeler Parking",
  "Daily Housekeeping",
  "RO Drinking Water",
  "Geyser / Hot Water",
  "Study Desk & Chair",
  "Fitness / Gym Area",
  "Biometric Entry",
  "Common Lounge",
];

export const PERMISSION_DEFINITIONS: {
  key: PermissionKey;
  label: string;
  description: string;
  category: "Students" | "Finance" | "Operations";
}[] = [
  {
    key: "view_students",
    label: "View Students",
    description: "Browse resident directory, room allocations, and contact details.",
    category: "Students",
  },
  {
    key: "manage_students",
    label: "Manage Students",
    description: "Add new residents, update profiles, and process check-ins or exits.",
    category: "Students",
  },
  {
    key: "view_payments",
    label: "View Payments",
    description: "Access rent bills, collection summaries, and payment history.",
    category: "Finance",
  },
  {
    key: "update_payment_status",
    label: "Update Payment Status",
    description: "Record cash/UPI rent collections and mark monthly dues as paid.",
    category: "Finance",
  },
  {
    key: "manage_rooms",
    label: "Manage Rooms",
    description: "Add or edit rooms, adjust bed sharing, and update occupancy.",
    category: "Operations",
  },
  {
    key: "manage_notifications",
    label: "Manage Notifications",
    description: "Send rent reminders, leave updates, and resident announcements.",
    category: "Operations",
  },
];

export const ROLE_DEFAULT_PERMISSIONS: Record<
  StaffRole,
  Record<PermissionKey, boolean>
> = {
  "Property Manager": {
    view_students: true,
    manage_students: true,
    view_payments: true,
    update_payment_status: true,
    manage_rooms: true,
    manage_notifications: true,
  },
  Warden: {
    view_students: true,
    manage_students: true,
    view_payments: false,
    update_payment_status: false,
    manage_rooms: true,
    manage_notifications: true,
  },
  Accountant: {
    view_students: true,
    manage_students: false,
    view_payments: true,
    update_payment_status: true,
    manage_rooms: false,
    manage_notifications: false,
  },
  "Front Desk": {
    view_students: true,
    manage_students: false,
    view_payments: true,
    update_payment_status: false,
    manage_rooms: false,
    manage_notifications: true,
  },
};

export const INITIAL_SETTINGS_STATE: AllSettingsState = {
  general: {
    pgName: "PG Mitra Residency",
    pgType: "Co-living",
    contactNumber: "9876543210",
    emailAddress: "desk@pgmitraresidency.in",
    address: "42, Heritage Enclave, Koregaon Park Annexe",
    city: "Pune",
    state: "Maharashtra",
    pinCode: "411036",
    description:
      "Modern, secure paying guest accommodation designed for university students and working professionals with nutritious meals, high-speed WiFi, and calm study spaces.",
    logoUrl: null,
  },
  pgInfo: {
    propertyName: "PG Mitra Residency — Main Block",
    totalFloors: 4,
    totalRooms: 32,
    totalBeds: 76,
    facilities: [
      "High-Speed WiFi",
      "Home-Style Meals",
      "24/7 CCTV Security",
      "Power Backup",
      "Daily Housekeeping",
      "RO Drinking Water",
      "Geyser / Hot Water",
      "Study Desk & Chair",
    ],
    rules: [
      {
        id: "r1",
        text: "Main gate closes at 10:30 PM; prior intimation is required for late entry.",
        mandatory: true,
      },
      {
        id: "r2",
        text: "Visitors are permitted only in the ground-floor common lounge between 9:00 AM and 7:00 PM.",
        mandatory: true,
      },
      {
        id: "r3",
        text: "Maintain quiet hours across all residential floors from 11:00 PM to 6:30 AM.",
        mandatory: true,
      },
      {
        id: "r4",
        text: "One month prior written notice is mandatory before vacating the room.",
        mandatory: true,
      },
      {
        id: "r5",
        text: "Switch off lights, fans, and AC units when leaving the room.",
        mandatory: false,
      },
    ],
    checkInTime: "10:00",
    checkOutTime: "11:00",
    images: [
      {
        id: "img-1",
        url: "/images/pg-exterior-1.jpg",
        label: "Front Exterior",
        isCover: true,
      },
      {
        id: "img-2",
        url: "/images/room-single.jpg",
        label: "Single Occupancy Room",
      },
      {
        id: "img-3",
        url: "/images/room-double.jpg",
        label: "Double Sharing Suite",
      },
      {
        id: "img-4",
        url: "/images/room-triple.jpg",
        label: "Triple Sharing Room",
      },
    ],
  },
  profile: {
    fullName: "Aarav Deshmukh",
    email: "aarav.deshmukh@pgmitra.in",
    mobileNumber: "9822011223",
    designation: "PG Owner & Administrator",
    avatarUrl: null,
  },
  payments: {
    defaultMonthlyRent: 8500,
    paymentDueDate: 5,
    latePaymentFee: 250,
    gracePeriodDays: 3,
    enableOnlinePayments: true,
    enableCashPayments: true,
    enableUpiPayments: true,
    autoInvoiceGeneration: true,
    autoPaymentReminder: true,
  },
  notifications: {
    paymentDueReminders: true,
    overduePaymentAlerts: true,
    successfulPaymentNotifications: true,
    newStudentRegistrationAlerts: true,
    studentLeaveRequestNotifications: true,
    generalAnnouncements: true,
    emailNotifications: true,
    whatsappNotifications: true,
    inAppNotifications: true,
  },
  appearance: {
    theme: "light",
    language: "English (India)",
    density: "comfortable",
    showQuickStatsBanner: true,
    reducedMotion: false,
    showSidebarLabels: true,
    highContrastBorders: false,
  },
};

export const INITIAL_STAFF_LIST: StaffMember[] = [
  {
    id: "st-1",
    name: "Rohan Kulkarni",
    email: "rohan.k@pgmitraresidency.in",
    phone: "9811223344",
    role: "Property Manager",
    status: "Active",
    permissions: { ...ROLE_DEFAULT_PERMISSIONS["Property Manager"] },
    joinedAt: "Jan 2025",
  },
  {
    id: "st-2",
    name: "Meera Nair",
    email: "meera.nair@pgmitraresidency.in",
    phone: "9870012345",
    role: "Warden",
    status: "Active",
    permissions: { ...ROLE_DEFAULT_PERMISSIONS["Warden"] },
    joinedAt: "Mar 2025",
  },
  {
    id: "st-3",
    name: "Vikram Joshi",
    email: "vikram.accounts@pgmitraresidency.in",
    phone: "9765432109",
    role: "Accountant",
    status: "Active",
    permissions: { ...ROLE_DEFAULT_PERMISSIONS["Accountant"] },
    joinedAt: "Jun 2025",
  },
  {
    id: "st-4",
    name: "Sneha Patil",
    email: "sneha.desk@pgmitraresidency.in",
    phone: "9922887766",
    role: "Front Desk",
    status: "Invited",
    permissions: { ...ROLE_DEFAULT_PERMISSIONS["Front Desk"] },
    joinedAt: "Dec 2026",
  },
];

export const INITIAL_LOGIN_ACTIVITY: LoginActivityItem[] = [
  {
    id: "la-1",
    device: "Windows 11 Desktop",
    browser: "Chrome 131",
    location: "Pune, Maharashtra",
    ip: "103.21.124.82",
    time: "Today, 11:42 AM",
    status: "Success",
  },
  {
    id: "la-2",
    device: "iPhone 15 Pro",
    browser: "Safari Mobile",
    location: "Pune, Maharashtra",
    ip: "103.21.124.82",
    time: "Yesterday, 8:15 PM",
    status: "Success",
  },
  {
    id: "la-3",
    device: "MacBook Air M2",
    browser: "Chrome 131",
    location: "Mumbai, Maharashtra",
    ip: "49.36.91.14",
    time: "24 Dec 2026, 2:08 PM",
    status: "New Device",
  },
  {
    id: "la-4",
    device: "Unknown Android Device",
    browser: "Firefox Mobile",
    location: "Hyderabad, Telangana",
    ip: "182.72.14.203",
    time: "19 Dec 2026, 11:51 PM",
    status: "Blocked",
  },
];

export const INITIAL_ACTIVE_SESSIONS: ActiveSessionItem[] = [
  {
    id: "ses-1",
    device: "Windows 11 Desktop",
    deviceType: "desktop",
    browser: "Chrome 131 · Pune, India",
    location: "Pune, Maharashtra",
    lastActive: "Active now",
    isCurrent: true,
  },
  {
    id: "ses-2",
    device: "iPhone 15 Pro",
    deviceType: "mobile",
    browser: "Safari Mobile · Pune, India",
    location: "Pune, Maharashtra",
    lastActive: "2 hours ago",
    isCurrent: false,
  },
  {
    id: "ses-3",
    device: "iPad Air",
    deviceType: "tablet",
    browser: "Safari · Mumbai, India",
    location: "Mumbai, Maharashtra",
    lastActive: "3 days ago",
    isCurrent: false,
  },
];

export const LANGUAGE_OPTIONS = [
  { value: "English (India)", label: "English (India)", greeting: "Good afternoon" },
  { value: "Hindi (हिन्दी)", label: "Hindi (हिन्दी)", greeting: "नमस्ते" },
  { value: "Marathi (मराठी)", label: "Marathi (मराठी)", greeting: "नमस्कार" },
  { value: "Tamil (தமிழ்)", label: "Tamil (தமிழ்)", greeting: "வணக்கம்" },
  { value: "Telugu (తెలుగు)", label: "Telugu (తెలుగు)", greeting: "నమస్కారం" },
  { value: "Kannada (ಕನ್ನಡ)", label: "Kannada (ಕನ್ನಡ)", greeting: "ನಮಸ್ಕಾರ" },
  { value: "Gujarati (ગુજરાતી)", label: "Gujarati (ગુજરાતી)", greeting: "નમસ્તે" },
];

export const FAQ_ITEMS = [
  {
    id: "faq-1",
    category: "Payments",
    question: "How does automatic monthly rent invoice generation work?",
    answer:
      "When enabled under Payment Settings, PG Mitra prepares monthly rent drafts for active residents based on your default monthly rent and due date. Residents only receive alerts when reminders are turned on.",
  },
  {
    id: "faq-2",
    category: "Staff",
    question: "Why can't I assign Super Admin permissions to my staff?",
    answer:
      "Super Admin access is reserved strictly for platform-level governance. As a PG Admin, you can assign property-level roles such as Property Manager, Warden, Accountant, or Front Desk with tailored permissions.",
  },
  {
    id: "faq-3",
    category: "Property",
    question: "Can I update facilities and house rules after adding residents?",
    answer:
      "Yes. Any updates made in PG Information reflect immediately in your property configuration. We recommend sending a General Announcement whenever mandatory house rules change.",
  },
  {
    id: "faq-4",
    category: "Security",
    question: "What happens when I click Logout From All Devices?",
    answer:
      "All secondary active sessions on phones, tablets, and other desktops will be signed out immediately, keeping your account protected. Your current browser session remains available until you sign out manually.",
  },
  {
    id: "faq-5",
    category: "Notifications",
    question: "Can I receive alerts on WhatsApp and Email at the same time?",
    answer:
      "Absolutely. Under Notification Settings → Delivery Channels, you can toggle Email, WhatsApp, and In-App notifications independently to fit your daily routine.",
  },
];

export const HELP_GUIDES = [
  {
    id: "guide-1",
    title: "Getting Started with PG Mitra",
    description: "Set up your PG identity, logo, address, and contact details in under 5 minutes.",
    duration: "3 min read",
    steps: [
      "Open General Settings and verify your PG Name, Type, and full street address.",
      "Upload a high-resolution PG logo so receipts and headers look cohesive.",
      "Confirm your primary contact number and official desk email address.",
    ],
  },
  {
    id: "guide-2",
    title: "Configuring Rooms, Capacity & Rules",
    description: "Document floor counts, facilities, check-in schedules, and resident house rules.",
    duration: "4 min read",
    steps: [
      "Enter total floors, rooms, and bed capacity under PG Information.",
      "Select all available amenities or add custom facilities unique to your property.",
      "Add mandatory house rules and upload exterior and room photography.",
    ],
  },
  {
    id: "guide-3",
    title: "Student Rent & Reminders",
    description: "Set default monthly rent, grace periods, late fees, and accepted payment modes.",
    duration: "3 min read",
    steps: [
      "Choose your standard monthly rent and due date (between day 1 and 28).",
      "Configure grace period days and optional late fee amounts.",
      "Enable UPI, Online, or Cash collection modes and toggle automatic reminders.",
    ],
  },
  {
    id: "guide-4",
    title: "Delegating with Staff Roles",
    description: "Safely give wardens, accountants, and managers the right level of access.",
    duration: "2 min read",
    steps: [
      "Open Staff & Permissions and click Add New Staff.",
      "Select the closest PG-level role (Manager, Warden, Accountant, or Front Desk).",
      "Fine-tune individual permissions for students, payments, rooms, and notifications.",
    ],
  },
];

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "PM";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
