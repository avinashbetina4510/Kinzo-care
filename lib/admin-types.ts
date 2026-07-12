// Shared shape of the admin panel's API responses — used by the admin page
// itself and by the tab/form/card components under components/admin/.
export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type ConnectorStatus = "AVAILABLE" | "ON_VISIT" | "OFF_DUTY";

export interface Connector {
  id: string; name: string; phone: string; languages: string;
  city: string; location?: string; status: ConnectorStatus;
  createdAt: string; _count?: { bookings: number };
}
export interface Booking {
  id: string; ref: string; patientName: string; patientPhone: string;
  hospital: string; location?: string; date: string; time: string;
  status: BookingStatus; connectorId?: string;
  connector?: { id: string; name: string; phone?: string } | null;
  notes?: string; source?: string; otp?: string | null; otpVerifiedAt?: string | null;
  connectorToken?: string | null; familyToken?: string | null; familyPhone?: string | null;
  createdAt: string;
}
export interface Checkpoint {
  id: string; type: string; notes?: string | null; lat?: number | null; lng?: number | null;
  createdAt: string;
}
export interface Contact {
  id: string; name: string; phone?: string; email?: string;
  message: string; location?: string; source?: string; createdAt: string;
}
export interface ActivityEntry {
  id: string; action: string; entity: string; entityId?: string;
  details?: string; createdAt: string;
}
export interface FeedbackEntry {
  id: string; rating: number; comment?: string | null; byRole: string; createdAt: string;
  booking: { ref: string; patientName: string; hospital: string; connector?: { name: string } | null };
}
export interface IncidentEntry {
  id: string; reportedBy: string; type: string; notes: string;
  lat?: number | null; lng?: number | null;
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED"; resolutionNote?: string | null;
  resolvedAt?: string | null; createdAt: string;
  booking: { ref: string; patientName: string; hospital: string; connector?: { name: string } | null };
}
export interface KPIs {
  total: number; completed: number; cancelled: number;
  pending: number; confirmed: number; inProgress: number;
  completionRate: number; cancellationRate: number; avgPerDay: number;
  connectorCount: number; activeConnectors: number; utilization: number;
}
export interface KPIResponse {
  current: KPIs; previous: KPIs | null;
  today: { bookings: number; pendingAssignment: number };
  period: { from: string; to: string };
}
