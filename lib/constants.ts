import {
  LayoutDashboard, Calendar, Users, MessageSquare, BarChart2, BookOpen,
  Clock, CheckCircle2, Activity, XCircle, AlertTriangle, Flag, Star,
  Navigation, Shield, type LucideIcon,
} from "lucide-react";

// ─── Admin tab navigation ──────────────────────────────────────────────────────
export const ADMIN_TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings",  label: "Bookings",  icon: Calendar },
  { id: "connectors",label: "Connectors",icon: Users },
  { id: "contacts",  label: "Contacts",  icon: MessageSquare },
  { id: "feedback",  label: "Feedback",  icon: Star },
  { id: "emergency", label: "Emergency", icon: AlertTriangle },
  { id: "reports",   label: "Reports",   icon: BarChart2 },
  { id: "guide",     label: "Guide",     icon: BookOpen },
];

// ─── Booking status display config ─────────────────────────────────────────────
export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: LucideIcon }> = {
  PENDING:     { label: "Pending",     color: "#D97706", bg: "#FEF3C7", icon: Clock },
  CONFIRMED:   { label: "Confirmed",   color: "#2563EB", bg: "#DBEAFE", icon: CheckCircle2 },
  IN_PROGRESS: { label: "In Progress", color: "#7C3AED", bg: "#EDE9FE", icon: Activity },
  COMPLETED:   { label: "Completed",   color: "#059669", bg: "#D1FAE5", icon: CheckCircle2 },
  CANCELLED:   { label: "Cancelled",   color: "#DC2626", bg: "#FEE2E2", icon: XCircle },
};

// ─── Connector status display config ───────────────────────────────────────────
export const CONNECTOR_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  AVAILABLE: { label: "Available", color: "#059669", bg: "#D1FAE5" },
  ON_VISIT:  { label: "On Visit",  color: "#7C3AED", bg: "#EDE9FE" },
  OFF_DUTY:  { label: "Off Duty",  color: "#6B7280", bg: "#F3F4F6" },
};

// ─── Activity feed icon/color by action prefix ─────────────────────────────────
export function activityStyle(action: string): { Icon: LucideIcon; bg: string; color: string } {
  if (action.startsWith("EMERGENCY") || action.startsWith("INCIDENT")) return { Icon: AlertTriangle, bg: "#FEE2E2", color: "#DC2626" };
  if (action.startsWith("ISSUE"))                                       return { Icon: Flag,          bg: "#FEF3C7", color: "#D97706" };
  if (action.startsWith("FEEDBACK"))                                    return { Icon: Star,          bg: "#FEF3C7", color: "#F59E0B" };
  if (action.startsWith("BOOKING_CREATED"))                             return { Icon: Calendar,      bg: "#E8F8F6", color: "#2AB5A0" };
  if (action.startsWith("BOOKING_IN_PROGRESS"))                         return { Icon: Navigation,    bg: "#EDE9FE", color: "#7C3AED" };
  if (action.startsWith("BOOKING_COMPLETED") || action.startsWith("CHECKPOINT")) return { Icon: CheckCircle2, bg: "#D1FAE5", color: "#059669" };
  if (action.startsWith("CONNECTOR"))                                   return { Icon: Users,         bg: "#FEF3E8", color: "#E87722" };
  if (action === "ADMIN_LOGIN_FAILED")                                  return { Icon: Shield,        bg: "#FEE2E2", color: "#DC2626" };
  if (action.startsWith("ADMIN_LOGIN") || action === "ADMIN_LOGOUT")    return { Icon: Shield,        bg: "#E0E7FF", color: "#4F46E5" };
  return { Icon: Activity, bg: "#F3F4F6", color: "#6B7280" };
}
