"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import Image from "next/image";
import {
  LayoutDashboard, Calendar, Users, MessageSquare, BarChart2, BookOpen,
  LogOut, Download, Plus, Search, Eye, EyeOff, Pencil, Trash2,
  CheckCircle2, Clock, XCircle, AlertCircle, TrendingUp, TrendingDown,
  Activity, RefreshCw, Phone, MapPin, X,
  ArrowUpRight, ArrowDownRight, Minus, AlertTriangle, Navigation, Shield, Star, Flag,
} from "lucide-react";
import { DATE_RANGE_PRESETS } from "@/lib/dates";

// ─── Types ────────────────────────────────────────────────────────────────────
type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
type ConnectorStatus = "AVAILABLE" | "ON_VISIT" | "OFF_DUTY";

interface Connector {
  id: string; name: string; phone: string; languages: string;
  city: string; location?: string; status: ConnectorStatus;
  createdAt: string; _count?: { bookings: number };
}
interface Booking {
  id: string; ref: string; patientName: string; patientPhone: string;
  hospital: string; location?: string; date: string; time: string;
  status: BookingStatus; connectorId?: string;
  connector?: { id: string; name: string; phone?: string } | null;
  notes?: string; source?: string; otp?: string | null; otpVerifiedAt?: string | null;
  connectorToken?: string | null; familyToken?: string | null; familyPhone?: string | null;
  createdAt: string;
}
interface Checkpoint {
  id: string; type: string; notes?: string | null; lat?: number | null; lng?: number | null;
  createdAt: string;
}
interface Contact {
  id: string; name: string; phone?: string; email?: string;
  message: string; location?: string; source?: string; createdAt: string;
}
interface ActivityEntry {
  id: string; action: string; entity: string; entityId?: string;
  details?: string; createdAt: string;
}
interface FeedbackEntry {
  id: string; rating: number; comment?: string | null; byRole: string; createdAt: string;
  booking: { ref: string; patientName: string; hospital: string; connector?: { name: string } | null };
}
interface IncidentEntry {
  id: string; reportedBy: string; type: string; notes: string;
  lat?: number | null; lng?: number | null;
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED"; resolutionNote?: string | null;
  resolvedAt?: string | null; createdAt: string;
  booking: { ref: string; patientName: string; hospital: string; connector?: { name: string } | null };
}
interface KPIs {
  total: number; completed: number; cancelled: number;
  pending: number; confirmed: number; inProgress: number;
  completionRate: number; cancellationRate: number; avgPerDay: number;
  connectorCount: number; activeConnectors: number; utilization: number;
}
interface KPIResponse {
  current: KPIs; previous: KPIs | null;
  today: { bookings: number; pendingAssignment: number };
  period: { from: string; to: string };
}

// ─── Constants ────────────────────────────────────────────────────────────────
const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings",  label: "Bookings",  icon: Calendar },
  { id: "connectors",label: "Connectors",icon: Users },
  { id: "contacts",  label: "Contacts",  icon: MessageSquare },
  { id: "feedback",  label: "Feedback",  icon: Star },
  { id: "emergency", label: "Emergency", icon: AlertTriangle },
  { id: "reports",   label: "Reports",   icon: BarChart2 },
  { id: "guide",     label: "Guide",     icon: BookOpen },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  PENDING:     { label: "Pending",     color: "#D97706", bg: "#FEF3C7", icon: Clock },
  CONFIRMED:   { label: "Confirmed",   color: "#2563EB", bg: "#DBEAFE", icon: CheckCircle2 },
  IN_PROGRESS: { label: "In Progress", color: "#7C3AED", bg: "#EDE9FE", icon: Activity },
  COMPLETED:   { label: "Completed",   color: "#059669", bg: "#D1FAE5", icon: CheckCircle2 },
  CANCELLED:   { label: "Cancelled",   color: "#DC2626", bg: "#FEE2E2", icon: XCircle },
};

const CONNECTOR_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  AVAILABLE: { label: "Available", color: "#059669", bg: "#D1FAE5" },
  ON_VISIT:  { label: "On Visit",  color: "#7C3AED", bg: "#EDE9FE" },
  OFF_DUTY:  { label: "Off Duty",  color: "#6B7280", bg: "#F3F4F6" },
};

const RANGE_PRESETS = DATE_RANGE_PRESETS;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function activityStyle(action: string): { Icon: typeof Activity; bg: string; color: string } {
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

function relativeTime(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
function fmtDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// ─── Micro-components ─────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "#6B7280", bg: "#F3F4F6", icon: Minus };
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      {status === "IN_PROGRESS" ? (
        <span className="relative flex w-1.5 h-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ backgroundColor: cfg.color }} />
          <span className="relative inline-flex rounded-full w-1.5 h-1.5" style={{ backgroundColor: cfg.color }} />
        </span>
      ) : <Icon size={10} />}
      {cfg.label}
    </span>
  );
}

function ConnectorBadge({ status }: { status: string }) {
  const cfg = CONNECTOR_STATUS[status] ?? { label: status, color: "#6B7280", bg: "#F3F4F6" };
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.color }} />
      {cfg.label}
    </span>
  );
}

function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const motionVal = useMotionValue(0);
  const spring = useSpring(motionVal, { stiffness: 80, damping: 20 });
  const [display, setDisplay] = useState(0);
  useEffect(() => { motionVal.set(value); }, [value, motionVal]);
  useEffect(() => spring.on("change", (v) => setDisplay(Math.round(v))), [spring]);
  return <>{display}{suffix}</>;
}

function KpiCard({ title, value, suffix = "", icon: Icon, accent, prev, desc }: {
  title: string; value: number; suffix?: string;
  icon: typeof TrendingUp; accent: string; prev?: number | null; desc?: string;
}) {
  const delta = prev !== undefined && prev !== null && prev > 0
    ? Math.round(((value - prev) / prev) * 100) : null;
  return (
    <motion.div whileHover={{ y: -2, boxShadow: "0 8px 24px rgba(0,0,0,0.10)" }}
      transition={{ duration: 0.15 }}
      className="bg-white rounded-2xl border border-[#E5E7EB] p-5 relative overflow-hidden"
      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
      <div className="absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl" style={{ background: accent }} />
      <div className="flex items-start justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">{title}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: accent + "18" }}>
          <Icon size={14} style={{ color: accent }} />
        </div>
      </div>
      <p className="text-3xl font-bold text-[#111827] tracking-tight leading-none mb-1">
        <AnimatedNumber value={value} suffix={suffix} />
      </p>
      {desc && <p className="text-[11px] text-[#9CA3AF] mt-1">{desc}</p>}
      {delta !== null && (
        <div className={`mt-2 inline-flex items-center gap-0.5 text-[11px] font-semibold ${delta >= 0 ? "text-emerald-600" : "text-red-500"}`}>
          {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(delta)}% vs prev
        </div>
      )}
    </motion.div>
  );
}

function Modal({ open, onClose, title, children }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }} transition={{ duration: 0.18 }}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-[#111827] text-lg">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F3F4F6] transition-colors">
            <X size={16} className="text-[#6B7280]" />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

function DateRangeBar({ range, setRange, customFrom, setCustomFrom, customTo, setCustomTo, compare, setCompare, onRefresh }: {
  range: string; setRange: (v: string) => void;
  customFrom: string; setCustomFrom: (v: string) => void;
  customTo: string; setCustomTo: (v: string) => void;
  compare: boolean; setCompare: (v: boolean) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 mb-6">
      <div className="flex gap-1 flex-wrap">
        {RANGE_PRESETS.map((p) => (
          <button key={p.value} onClick={() => setRange(p.value)}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150
              ${range === p.value
                ? "bg-[#1B3A4B] text-white shadow-sm"
                : "bg-white border border-[#E5E7EB] text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0]"}`}>
            {p.label}
          </button>
        ))}
      </div>
      {range === "custom" && (
        <div className="flex items-center gap-2">
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[12px] focus:outline-none focus:border-[#2AB5A0]" />
          <span className="text-[#9CA3AF] text-xs">to</span>
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[12px] focus:outline-none focus:border-[#2AB5A0]" />
        </div>
      )}
      <div className="ml-auto flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <div onClick={() => setCompare(!compare)}
            className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${compare ? "bg-[#2AB5A0]" : "bg-[#E5E7EB]"}`}>
            <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${compare ? "translate-x-4" : ""}`} />
          </div>
          <span className="text-[12px] text-[#6B7280] font-medium">Compare</span>
        </label>
        <button onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[12px] text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0] transition-colors">
          <RefreshCw size={12} />Refresh
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [range, setRange] = useState("this_month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [compare, setCompare] = useState(false);

  const [kpis, setKpis] = useState<KPIResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [connectorSearch, setConnectorSearch] = useState("");

  const [bookingModal, setBookingModal] = useState<Booking | null | "new">(null);
  const [connectorModal, setConnectorModal] = useState<Connector | null | "new">(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: string; id: string; name: string } | null>(null);
  const [customerQuery, setCustomerQuery] = useState<{ phone?: string; email?: string } | null>(null);

  // ── Connector availability checker ──
  const [availabilityDate, setAvailabilityDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bookedOnDate, setBookedOnDate] = useState<Set<string>>(new Set());

  // ── Emergency tab ──
  const [activeVisits, setActiveVisits] = useState<Booking[]>([]);
  const [todayConfirmed, setTodayConfirmed] = useState<Booking[]>([]);
  const [incidents, setIncidents] = useState<IncidentEntry[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [liveLocations, setLiveLocations] = useState<Record<string, { lat: number; lng: number; at: string; suspicious?: boolean } | null>>({});
  const [checkpointsMap, setCheckpointsMap] = useState<Record<string, Checkpoint[]>>({});

  // On mount: ask the server if we have a valid session (HttpOnly cookie)
  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => { if (r.ok) setAuthed(true); })
      .catch(() => {});
  }, []);

  async function login() {
    const res = await fetch("/api/admin/session", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ password: pwInput }),
    });
    if (res.ok) {
      setAuthed(true);
    } else {
      setPwError(true);
      setTimeout(() => setPwError(false), 1500);
    }
  }

  function kpiQuery() {
    const p = new URLSearchParams();
    if (compare) p.set("compare", "true");
    if (range === "custom" && customFrom && customTo) { p.set("from", customFrom); p.set("to", customTo); }
    else p.set("range", range);
    return p.toString();
  }

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kpiRes, actRes, incRes] = await Promise.all([
        fetch(`/api/kpis?${kpiQuery()}`).then(r => r.json()),
        fetch("/api/activity?limit=30").then(r => r.json()),
        fetch("/api/incidents?status=OPEN").then(r => r.ok ? r.json() : []),
      ]);
      setKpis(kpiRes);
      setActivity(Array.isArray(actRes) ? actRes : []);
      setIncidents(prev => {
        const open: IncidentEntry[] = Array.isArray(incRes) ? incRes : [];
        // Merge: keep any non-open incidents we already have from the emergency tab
        const others = prev.filter(i => i.status !== "OPEN");
        return [...open, ...others];
      });
    } catch (e) { /* silently handle */ }
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, customFrom, customTo, compare]);

  const fetchBookings = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (bookingStatus) p.set("status", bookingStatus);
      if (bookingSearch) p.set("q", bookingSearch);
      const res = await fetch(`/api/bookings?${p}`);
      if (!res.ok) return;
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch { /* silently handle */ }
  }, [bookingSearch, bookingStatus]);

  const fetchConnectors = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (connectorSearch) p.set("q", connectorSearch);
      const res = await fetch(`/api/connectors?${p}`);
      if (!res.ok) return;
      const data = await res.json();
      setConnectors(Array.isArray(data) ? data : []);
    } catch { /* silently handle */ }
  }, [connectorSearch]);

  const fetchContacts = useCallback(async () => {
    try {
      const res = await fetch("/api/contact");
      if (!res.ok) return;
      const data = await res.json();
      setContacts(Array.isArray(data) ? data : []);
    } catch { /* silently handle */ }
  }, []);

  // ── Availability for a specific date ──
  const fetchAvailability = useCallback(async (date: string) => {
    if (!date) return;
    try {
      const res = await fetch(`/api/bookings?from=${date}&to=${date}`);
      if (!res.ok) return;
      const data: Booking[] = await res.json();
      const ids = new Set(
        data
          .filter((b) => ["CONFIRMED", "IN_PROGRESS", "PENDING"].includes(b.status) && b.connectorId)
          .map((b) => b.connectorId!)
      );
      setBookedOnDate(ids);
    } catch { /* silently handle */ }
  }, []);

  // ── Emergency data ──
  const fetchEmergencyData = useCallback(async () => {
    try {
      const [visitRes, confirmedRes, incRes] = await Promise.all([
        fetch("/api/bookings?status=IN_PROGRESS"),
        fetch(`/api/bookings?status=CONFIRMED&from=${new Date().toISOString().split("T")[0]}&to=${new Date().toISOString().split("T")[0]}`),
        fetch("/api/incidents"),
      ]);
      if (visitRes.ok) {
        const visits: Booking[] = await visitRes.json();
        setActiveVisits(Array.isArray(visits) ? visits : []);
        // Latest location + checkpoints for all active visits in one request
        // (previously one round-trip pair per visit — see git history for
        // the N+1 version this replaced).
        const refs = (Array.isArray(visits) ? visits : []).map((v) => v.ref);
        const locationMap: Record<string, { lat: number; lng: number; at: string; suspicious?: boolean } | null> = {};
        const cpMap: Record<string, Checkpoint[]> = {};
        if (refs.length > 0) {
          try {
            const batchRes = await fetch(`/api/tracking/batch?refs=${refs.map(encodeURIComponent).join(",")}`);
            if (batchRes.ok) {
              const batch: Record<string, { ping: { lat: number; lng: number; createdAt: string; suspicious?: boolean } | null; checkpoints: Checkpoint[] }> = await batchRes.json();
              for (const ref of refs) {
                const entry = batch[ref];
                locationMap[ref] = entry?.ping
                  ? { lat: entry.ping.lat, lng: entry.ping.lng, at: entry.ping.createdAt, suspicious: entry.ping.suspicious }
                  : null;
                cpMap[ref] = entry?.checkpoints ?? [];
              }
            }
          } catch { /* ignore */ }
        }
        setLiveLocations(locationMap);
        setCheckpointsMap(cpMap);
      }
      if (confirmedRes.ok) {
        const confirmed: Booking[] = await confirmedRes.json();
        setTodayConfirmed(Array.isArray(confirmed) ? confirmed : []);
      }
      if (incRes.ok) {
        const inc: IncidentEntry[] = await incRes.json();
        setIncidents(Array.isArray(inc) ? inc : []);
      }
    } catch { /* silently handle */ }
  }, []);

  // ── Quick connector status change ──
  const changeConnectorStatus = useCallback(async (id: string, status: ConnectorStatus) => {
    try {
      await fetch(`/api/connectors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      fetchConnectors();
    } catch { /* silently handle */ }
  }, [fetchConnectors]);

  // ── Log emergency event ──
  const logEmergency = useCallback(async (booking: Booking, details: string) => {
    try {
      await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          type:      "EMERGENCY",
          notes:     details || "Emergency flagged from admin panel",
        }),
      });
      fetchEmergencyData();
      fetchAll();
    } catch { /* silently handle */ }
  }, [fetchEmergencyData, fetchAll]);

  const resolveIncident = useCallback(async (id: string, status: "ACKNOWLEDGED" | "RESOLVED") => {
    try {
      await fetch("/api/incidents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      fetchEmergencyData();
    } catch { /* silently handle */ }
  }, [fetchEmergencyData]);

  const fetchFeedback = useCallback(async () => {
    try {
      const res = await fetch("/api/feedback");
      if (!res.ok) return;
      const data = await res.json();
      setFeedbackList(Array.isArray(data) ? data : []);
    } catch { /* silently handle */ }
  }, []);

  useEffect(() => { if (authed) fetchAll(); }, [authed, fetchAll]);
  useEffect(() => { if (authed && activeTab === "bookings") fetchBookings(); }, [authed, activeTab, fetchBookings]);
  useEffect(() => {
    if (authed && activeTab === "connectors") {
      fetchConnectors();
      fetchAvailability(availabilityDate);
    }
  }, [authed, activeTab, fetchConnectors, fetchAvailability, availabilityDate]);
  useEffect(() => { if (authed && activeTab === "contacts") fetchContacts(); }, [authed, activeTab, fetchContacts]);
  useEffect(() => { if (authed && activeTab === "feedback") fetchFeedback(); }, [authed, activeTab, fetchFeedback]);
  useEffect(() => {
    if (authed && activeTab === "emergency") {
      fetchEmergencyData();
      fetchConnectors();
    }
  }, [authed, activeTab, fetchEmergencyData, fetchConnectors]);
  // Also load connectors when booking modal opens
  useEffect(() => { if (authed && bookingModal) fetchConnectors(); }, [authed, bookingModal, fetchConnectors]);

  async function handleDelete() {
    if (!deleteConfirm) return;
    const ep = deleteConfirm.type === "booking"
      ? `/api/bookings/${deleteConfirm.id}`
      : `/api/connectors/${deleteConfirm.id}`;
    await fetch(ep, { method: "DELETE" });
    setDeleteConfirm(null);
    if (deleteConfirm.type === "booking") fetchBookings(); else fetchConnectors();
    fetchAll();
  }

  function exportCSV(endpoint: string, filename: string) {
    const p = new URLSearchParams();
    if (range === "custom" && customFrom && customTo) { p.set("from", customFrom); p.set("to", customTo); }
    const a = document.createElement("a");
    a.href = `/api/${endpoint}/export?${p}`;
    a.download = filename;
    a.click();
  }

  const cur = kpis?.current;
  const prev = kpis?.previous;
  const today = kpis?.today;

  // ── LOGIN ───────────────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-[#E5E7EB] p-8 w-full max-w-sm">
          <Image src="/kinzo_logo.png" alt="KinZo Care"
            width={140} height={52} className="h-10 w-auto object-contain mx-auto mb-8 brightness-0" />
          <h2 className="text-lg font-bold text-[#111827] text-center mb-1">Admin Access</h2>
          <p className="text-[13px] text-[#9CA3AF] text-center mb-6">Authorised personnel only</p>
          <div className="relative mb-4">
            <input type={showPw ? "text" : "password"} value={pwInput}
              onChange={(e) => setPwInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()} placeholder="Password"
              className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none transition-colors pr-10
                ${pwError ? "border-red-400 bg-red-50" : "border-[#E5E7EB] focus:border-[#2AB5A0]"}`} />
            <button onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#374151]">
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {pwError && <p className="text-red-500 text-[12px] mb-3 text-center">Incorrect password</p>}
          <motion.button whileTap={{ scale: 0.97 }} onClick={login}
            className="w-full py-3 rounded-xl bg-[#1B3A4B] text-white font-semibold text-sm hover:bg-[#142D3A] transition-colors">
            Sign In
          </motion.button>
        </motion.div>
      </div>
    );
  }

  // ── DASHBOARD LAYOUT ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 bg-[#1B3A4B] fixed inset-y-0 left-0 z-30">
        <div className="p-5 pb-4 border-b border-white/10">
          <Image src="/kinzo_logo.png" alt="KinZo Care"
            width={120} height={44} className="h-8 w-auto object-contain brightness-0 invert mb-1" />
          <p className="text-white/40 text-[10px] font-medium uppercase tracking-wider">Operations Console</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <motion.button key={id} onClick={() => setActiveTab(id)} whileTap={{ scale: 0.97 }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150
                  ${active ? "bg-white/12 text-white" : "text-white/50 hover:text-white/80 hover:bg-white/5"}`}>
                <Icon size={15} className={active ? "text-[#2AB5A0]" : ""} />
                {label}
              </motion.button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <motion.button whileTap={{ scale: 0.97 }}
            onClick={() => {
              fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
              setAuthed(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-white/40 hover:text-white/70 hover:bg-white/5 transition-colors">
            <LogOut size={14} />Log out
          </motion.button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 lg:ml-56 min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-[#E5E7EB] px-6 py-3 flex items-center gap-4">
          <div className="flex-1">
            <h1 className="font-bold text-[#111827] text-base capitalize">{activeTab}</h1>
            {kpis?.period && (
              <p className="text-[11px] text-[#9CA3AF]">
                {new Date(kpis.period.from).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} –{" "}
                {new Date(kpis.period.to).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
              </p>
            )}
          </div>
          {/* Mobile tabs */}
          <div className="flex lg:hidden gap-1 overflow-x-auto">
            {TABS.map(({ id, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`p-2 rounded-lg transition-colors ${activeTab === id ? "bg-[#1B3A4B] text-white" : "text-[#9CA3AF]"}`}>
                <Icon size={16} />
              </button>
            ))}
          </div>
          {loading && <RefreshCw size={14} className="animate-spin text-[#2AB5A0] shrink-0" />}
        </header>

        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>

              {/* ── DASHBOARD ─────────────────────────────────────────────── */}
              {activeTab === "dashboard" && (
                <div>
                  <DateRangeBar range={range} setRange={setRange} customFrom={customFrom}
                    setCustomFrom={setCustomFrom} customTo={customTo} setCustomTo={setCustomTo}
                    compare={compare} setCompare={setCompare} onRefresh={fetchAll} />

                  {/* Open incident alert */}
                  {incidents.filter(i => i.status === "OPEN").length > 0 && (
                    <button onClick={() => setActiveTab("emergency")}
                      className="w-full flex items-center gap-3 mb-6 px-4 py-3.5 rounded-2xl bg-red-50 border border-red-200 text-left hover:bg-red-100 transition-colors">
                      <div className="relative w-3 h-3 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                        <span className="relative inline-flex w-3 h-3 rounded-full bg-red-500" />
                      </div>
                      <span className="text-[13px] font-bold text-red-700">
                        {incidents.filter(i => i.status === "OPEN").length} open incident{incidents.filter(i => i.status === "OPEN").length !== 1 ? "s" : ""} need attention
                      </span>
                      <span className="ml-auto text-[11px] font-semibold text-red-600">Open Emergency tab →</span>
                    </button>
                  )}

                  {/* Today strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {[
                      { label: "Today's Bookings",   value: today?.bookings ?? 0,          color: "#2AB5A0" },
                      { label: "In Progress",         value: cur?.inProgress ?? 0,          color: "#7C3AED" },
                      { label: "Pending Assignment",  value: today?.pendingAssignment ?? 0, color: "#D97706" },
                      { label: "Active Connectors",   value: cur?.activeConnectors ?? 0,    color: "#059669" },
                    ].map((item) => (
                      <div key={item.label} className="bg-white rounded-xl border border-[#E5E7EB] px-4 py-3"
                        style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">{item.label}</p>
                        <p className="text-2xl font-bold" style={{ color: item.color }}>
                          <AnimatedNumber value={item.value} />
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* KPI grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
                    <KpiCard title="Total Bookings"    value={cur?.total ?? 0}           icon={Calendar}    accent="#2AB5A0" prev={prev?.total} />
                    <KpiCard title="Completed"         value={cur?.completed ?? 0}        icon={CheckCircle2} accent="#059669" prev={prev?.completed} />
                    <KpiCard title="Pending"           value={cur?.pending ?? 0}          icon={Clock}       accent="#D97706" prev={prev?.pending} />
                    <KpiCard title="Confirmed"         value={cur?.confirmed ?? 0}        icon={CheckCircle2} accent="#2563EB" prev={prev?.confirmed} />
                    <KpiCard title="Completion Rate"   value={cur?.completionRate ?? 0}   icon={TrendingUp}  accent="#2AB5A0" suffix="%" prev={prev?.completionRate} />
                    <KpiCard title="Cancellation Rate" value={cur?.cancellationRate ?? 0} icon={TrendingDown} accent="#DC2626" suffix="%" prev={prev?.cancellationRate} />
                    <KpiCard title="Avg / Day"         value={cur?.avgPerDay ?? 0}        icon={BarChart2}   accent="#7C3AED" prev={prev?.avgPerDay} desc="bookings per day" />
                    <KpiCard title="Cancelled"         value={cur?.cancelled ?? 0}        icon={XCircle}     accent="#DC2626" prev={prev?.cancelled} />
                    <KpiCard title="All Connectors"    value={cur?.connectorCount ?? 0}   icon={Users}       accent="#1B3A4B" />
                    <KpiCard title="Available Now"     value={cur?.activeConnectors ?? 0} icon={Users}       accent="#059669" />
                    <KpiCard title="Utilization"       value={cur?.utilization ?? 0}      icon={Activity}    accent="#E87722" suffix="%" desc="on duty" />
                    <KpiCard title="In Progress"       value={cur?.inProgress ?? 0}       icon={Activity}    accent="#7C3AED" prev={prev?.inProgress} />
                  </div>

                  {/* Activity feed */}
                  <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
                    style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3F4F6]">
                      <h3 className="font-bold text-[#111827] text-sm">Live Activity</h3>
                      <button onClick={fetchAll} className="text-[11px] text-[#2AB5A0] font-medium hover:underline flex items-center gap-1">
                        <RefreshCw size={11} />Refresh
                      </button>
                    </div>
                    <div className="divide-y divide-[#F9FAFB]">
                      {activity.slice(0, 15).map((a) => {
                        const s = activityStyle(a.action);
                        return (
                        <div key={a.id} className="flex items-start gap-3 px-5 py-3 hover:bg-[#F9FAFB] transition-colors">
                          <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: s.bg }}>
                            <s.Icon size={11} style={{ color: s.color }} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[12px] text-[#374151] leading-snug">{a.details ?? a.action}</p>
                            <p className="text-[10px] text-[#9CA3AF] mt-0.5">{relativeTime(a.createdAt)}</p>
                          </div>
                        </div>
                        );
                      })}
                      {activity.length === 0 && <p className="text-center text-[#9CA3AF] text-sm py-8">No activity yet</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* ── BOOKINGS ──────────────────────────────────────────────── */}
              {activeTab === "bookings" && (
                <div>
                  <div className="flex flex-wrap gap-3 mb-4">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                      <input value={bookingSearch} onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Search patient, hospital, ref…"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] bg-white" />
                    </div>
                    <select value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] text-[#374151] focus:outline-none focus:border-[#2AB5A0] bg-white">
                      <option value="">All Statuses</option>
                      {Object.entries(STATUS_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
                    </select>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={fetchBookings}
                      className="px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[#374151] hover:border-[#2AB5A0] transition-colors">
                      <Search size={14} />
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => setBookingModal("new")}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E87722] text-white text-[13px] font-medium hover:bg-[#d06a1a] transition-colors">
                      <Plus size={14} />New Booking
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => exportCSV("bookings", "kinzo-bookings.csv")}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[13px] text-[#374151] hover:border-[#2AB5A0] transition-colors">
                      <Download size={13} />Export
                    </motion.button>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
                    style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-[#F3F4F6]">
                            {["Ref", "Patient", "Hospital", "Date / Time", "Status", "Connector", "OTP / Source", ""].map(h => (
                              <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F9FAFB]">
                          {bookings.map((b) => (
                            <tr key={b.id} className="hover:bg-[#F9FAFB] transition-colors duration-100 group">
                              <td className="px-4 py-3 text-[12px] font-mono text-[#6B7280]">{b.ref}</td>
                              <td className="px-4 py-3">
                                <p className="text-[13px] font-medium text-[#111827]">{b.patientName}</p>
                                <button onClick={() => setCustomerQuery({ phone: b.patientPhone })}
                                  title="View customer 360"
                                  className="text-[11px] text-[#2AB5A0] hover:underline">
                                  {b.patientPhone}
                                </button>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-[12px] text-[#374151]">{b.hospital}</p>
                                {b.location && <p className="text-[10px] text-[#9CA3AF] flex items-center gap-0.5 mt-0.5"><MapPin size={9} />{b.location}</p>}
                              </td>
                              <td className="px-4 py-3 text-[12px] text-[#374151] whitespace-nowrap">
                                {fmtDate(b.date)}<br /><span className="text-[11px] text-[#9CA3AF]">{b.time}</span>
                              </td>
                              <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                              <td className="px-4 py-3 text-[12px] text-[#374151]">
                                {b.connector?.name ?? <span className="text-[#D97706] text-[11px]">Unassigned</span>}
                              </td>
                              <td className="px-4 py-3">
                                {b.otp && (b.status === "CONFIRMED" || b.status === "IN_PROGRESS") ? (
                                  <div className="flex flex-col gap-1">
                                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono ${b.otpVerifiedAt ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                                      {b.otpVerifiedAt ? "✓" : "OTP:"} {b.otp}
                                    </div>
                                    {!b.otpVerifiedAt && (
                                      <a
                                        href={`https://wa.me/${b.patientPhone.replace(/\D/g,"")}?text=${encodeURIComponent(`Hi, your KinZo Care booking ${b.ref} is confirmed!\n\nYour OTP: *${b.otp}*\n\nShare this with your connector when they arrive.\n\nTrack your visit: ${typeof window !== "undefined" ? window.location.origin : ""}/track/${b.ref}`)}`}
                                        target="_blank" rel="noopener noreferrer"
                                        className="text-[10px] text-[#25D366] hover:underline">Share via WA</a>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-[#9CA3AF] capitalize">{b.source ?? "—"}</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => setBookingModal(b)}
                                    className="p-1.5 rounded-lg hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#2AB5A0] transition-colors">
                                    <Pencil size={13} />
                                  </button>
                                  <button onClick={() => setDeleteConfirm({ type: "booking", id: b.id, name: b.ref })}
                                    className="p-1.5 rounded-lg hover:bg-red-50 text-[#6B7280] hover:text-red-500 transition-colors">
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {bookings.length === 0 && (
                            <tr><td colSpan={8} className="text-center text-[#9CA3AF] text-sm py-12">No bookings found</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── CONNECTORS ────────────────────────────────────────────── */}
              {activeTab === "connectors" && (
                <div>
                  {/* ── Availability date checker ── */}
                  <div className="flex flex-wrap items-center gap-3 mb-4 px-4 py-3 bg-white rounded-xl border border-[#E5E7EB]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                    <Calendar size={14} className="text-[#2AB5A0] shrink-0" />
                    <span className="text-[12px] font-semibold text-[#374151]">Check availability:</span>
                    <input type="date" value={availabilityDate}
                      onChange={(e) => { setAvailabilityDate(e.target.value); fetchAvailability(e.target.value); }}
                      className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[12px] focus:outline-none focus:border-[#2AB5A0]" />
                    <div className="ml-auto flex items-center gap-3 text-[12px] font-semibold">
                      <span className="text-emerald-600">{connectors.filter(c => !bookedOnDate.has(c.id)).length} free</span>
                      <span className="text-[#9CA3AF]">·</span>
                      <span className="text-orange-600">{bookedOnDate.size} booked</span>
                      <span className="text-[#9CA3AF] font-normal">of {connectors.length}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 mb-4">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                      <input value={connectorSearch} onChange={(e) => setConnectorSearch(e.target.value)}
                        placeholder="Search by name or city…"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] bg-white" />
                    </div>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConnectorModal("new")}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E87722] text-white text-[13px] font-medium hover:bg-[#d06a1a] transition-colors">
                      <Plus size={14} />Add Connector
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => exportCSV("connectors", "kinzo-connectors.csv")}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[13px] text-[#374151] hover:border-[#2AB5A0] transition-colors">
                      <Download size={13} />Export
                    </motion.button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {connectors.map((c) => (
                      <motion.div key={c.id} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
                        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 group"
                        style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-semibold text-[#111827] text-[14px]">{c.name}</p>
                            <p className="text-[11px] text-[#9CA3AF] flex items-center gap-1 mt-0.5">
                              <MapPin size={9} />{c.city}{c.location ? ` — ${c.location}` : ""}
                            </p>
                          </div>
                          <ConnectorBadge status={c.status} />
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {c.languages.split(",").map(l => (
                            <span key={l} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F3F4F6] text-[#6B7280]">{l.trim()}</span>
                          ))}
                        </div>
                        <div className="flex items-center justify-between">
                          <a href={`tel:${c.phone}`} className="text-[12px] text-[#2AB5A0] flex items-center gap-1 hover:underline">
                            <Phone size={11} />{c.phone}
                          </a>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setConnectorModal(c)}
                              className="p-1.5 rounded-lg hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#2AB5A0] transition-colors">
                              <Pencil size={13} />
                            </button>
                            <button onClick={() => setDeleteConfirm({ type: "connector", id: c.id, name: c.name })}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-[#6B7280] hover:text-red-500 transition-colors">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        {/* Quick status change */}
                        <div className="flex gap-1 mt-3 pt-3 border-t border-[#F3F4F6]">
                          {(["AVAILABLE", "ON_VISIT", "OFF_DUTY"] as ConnectorStatus[]).map((s) => (
                            <button key={s} onClick={() => changeConnectorStatus(c.id, s)}
                              className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold transition-all ${
                                c.status === s
                                  ? s === "AVAILABLE" ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
                                    : s === "ON_VISIT" ? "bg-violet-100 text-violet-700 ring-1 ring-violet-300"
                                    : "bg-gray-100 text-gray-600 ring-1 ring-gray-300"
                                  : "bg-[#F9FAFB] text-[#9CA3AF] hover:bg-[#F3F4F6]"
                              }`}>
                              {CONNECTOR_STATUS[s].label}
                            </button>
                          ))}
                        </div>
                        {/* Availability for selected date */}
                        {availabilityDate && (
                          <div className={`mt-2 text-[11px] font-medium flex items-center gap-1.5 ${
                            bookedOnDate.has(c.id) ? "text-orange-600" : "text-emerald-600"
                          }`}>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${bookedOnDate.has(c.id) ? "bg-orange-400" : "bg-emerald-400"}`} />
                            {bookedOnDate.has(c.id) ? `Has booking on ${availabilityDate}` : `Free on ${availabilityDate}`}
                          </div>
                        )}
                      </motion.div>
                    ))}
                    {connectors.length === 0 && <p className="col-span-3 text-center text-[#9CA3AF] text-sm py-12">No connectors found</p>}
                  </div>
                </div>
              )}

              {/* ── CONTACTS ──────────────────────────────────────────────── */}
              {activeTab === "contacts" && (
                <div>
                  <div className="flex justify-end mb-4">
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => exportCSV("contact", "kinzo-contacts.csv")}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[13px] text-[#374151] hover:border-[#2AB5A0] transition-colors">
                      <Download size={13} />Export
                    </motion.button>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
                    style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-[#F3F4F6]">
                            {["Name", "Phone", "Email", "Message", "Location", "Received"].map(h => (
                              <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F9FAFB]">
                          {contacts.map((c) => (
                            <tr key={c.id} className="hover:bg-[#F9FAFB] transition-colors duration-100">
                              <td className="px-4 py-3 text-[13px] font-medium text-[#111827]">{c.name}</td>
                              <td className="px-4 py-3 text-[12px]">
                                {c.phone ? (
                                  <button onClick={() => setCustomerQuery({ phone: c.phone! })}
                                    title="View customer 360"
                                    className="text-[#2AB5A0] hover:underline">{c.phone}</button>
                                ) : "—"}
                              </td>
                              <td className="px-4 py-3 text-[12px]">
                                {c.email ? (
                                  <button onClick={() => setCustomerQuery({ email: c.email! })}
                                    title="View customer 360"
                                    className="text-[#2AB5A0] hover:underline">{c.email}</button>
                                ) : "—"}
                              </td>
                              <td className="px-4 py-3 text-[12px] text-[#374151] max-w-[260px]">
                                <p className="line-clamp-2">{c.message}</p>
                              </td>
                              <td className="px-4 py-3 text-[11px] text-[#9CA3AF]">{c.location ?? "—"}</td>
                              <td className="px-4 py-3 text-[11px] text-[#9CA3AF] whitespace-nowrap">{relativeTime(c.createdAt)}</td>
                            </tr>
                          ))}
                          {contacts.length === 0 && <tr><td colSpan={6} className="text-center text-[#9CA3AF] text-sm py-12">No contacts yet</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── FEEDBACK ──────────────────────────────────────────────── */}
              {activeTab === "feedback" && (
                <div>
                  {/* Summary strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                    {(() => {
                      const total = feedbackList.length;
                      const avg = total ? feedbackList.reduce((s, f) => s + f.rating, 0) / total : 0;
                      const fiveStar = feedbackList.filter(f => f.rating === 5).length;
                      const low = feedbackList.filter(f => f.rating <= 2).length;
                      return [
                        { label: "Avg Rating",   value: total ? avg.toFixed(1) : "—", accent: "#F59E0B", icon: Star },
                        { label: "Total Reviews", value: String(total),               accent: "#2AB5A0", icon: MessageSquare },
                        { label: "5-Star",        value: String(fiveStar),            accent: "#059669", icon: CheckCircle2 },
                        { label: "Needs Attention (≤2)", value: String(low),          accent: "#DC2626", icon: AlertTriangle },
                      ].map((c) => (
                        <div key={c.label} className="bg-white rounded-2xl border border-[#E5E7EB] p-4"
                          style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                          <div className="flex items-center gap-2 mb-1.5">
                            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: c.accent + "18" }}>
                              <c.icon size={13} style={{ color: c.accent }} />
                            </div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">{c.label}</span>
                          </div>
                          <p className="text-2xl font-bold text-[#111827]">{c.value}</p>
                        </div>
                      ));
                    })()}
                  </div>

                  {/* Feedback list */}
                  <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
                    style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3F4F6]">
                      <h3 className="font-bold text-[#111827] text-sm">Family Feedback</h3>
                      <span className="text-[11px] text-[#9CA3AF]">Collected via the family tracking link after each visit</span>
                    </div>
                    <div className="divide-y divide-[#F9FAFB]">
                      {feedbackList.map((f) => (
                        <div key={f.id} className="px-5 py-4 hover:bg-[#F9FAFB] transition-colors">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star key={n} size={13}
                                  className={f.rating >= n ? "text-amber-400" : "text-[#E5E7EB]"}
                                  fill={f.rating >= n ? "currentColor" : "none"} />
                              ))}
                            </div>
                            <span className="text-[12px] font-mono text-[#6B7280]">{f.booking.ref}</span>
                            <span className="text-[12px] font-semibold text-[#111827]">{f.booking.patientName}</span>
                            {f.booking.connector?.name && (
                              <span className="px-1.5 py-0.5 rounded bg-[#2AB5A0]/10 text-[#1E9387] text-[9px] font-bold uppercase tracking-wide">
                                {f.booking.connector.name}
                              </span>
                            )}
                          </div>
                          {f.comment && <p className="text-[12px] text-[#374151] break-words mb-1">&ldquo;{f.comment}&rdquo;</p>}
                          <p className="text-[10px] text-[#9CA3AF]">{f.booking.hospital} · {relativeTime(f.createdAt)}</p>
                        </div>
                      ))}
                      {feedbackList.length === 0 && (
                        <p className="text-center text-[#9CA3AF] text-sm py-12">No feedback yet — families are invited to rate after each completed visit</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── EMERGENCY ─────────────────────────────────────────────── */}
              {activeTab === "emergency" && (
                <div>
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse shrink-0" />
                      <div>
                        <p className="font-bold text-[#111827] text-base">Emergency Operations</p>
                        <p className="text-[11px] text-[#9CA3AF]">Live visits · Contact connectors instantly · Log incidents</p>
                      </div>
                    </div>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={fetchEmergencyData}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-600 text-[12px] font-medium hover:bg-red-100 transition-colors">
                      <RefreshCw size={12} />Refresh
                    </motion.button>
                  </div>

                  {/* Active visits */}
                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Shield size={14} className="text-[#374151]" />
                      <h3 className="font-bold text-[#111827] text-sm">Active Visits Right Now</h3>
                      <span className={`ml-auto px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        activeVisits.length > 0 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                      }`}>{activeVisits.length}</span>
                    </div>
                    {activeVisits.length === 0 ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
                        <CheckCircle2 size={28} className="text-emerald-500 mx-auto mb-2" />
                        <p className="font-semibold text-emerald-700 text-sm">All clear — no active visits</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {activeVisits.map((v) => (
                          <EmergencyVisitCard key={v.id} visit={v} connectors={connectors}
                            location={liveLocations[v.ref] ?? null}
                            checkpoints={checkpointsMap[v.ref] ?? []}
                            onLog={logEmergency} onStatusChange={changeConnectorStatus} />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Today confirmed (upcoming) */}
                  {todayConfirmed.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-3">
                        <Clock size={14} className="text-[#374151]" />
                        <h3 className="font-bold text-[#111827] text-sm">Today's Confirmed — Upcoming</h3>
                        <span className="ml-auto bg-blue-100 text-blue-700 text-[11px] font-bold px-2 py-0.5 rounded-full">{todayConfirmed.length}</span>
                      </div>
                      <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden" style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                        <div className="divide-y divide-[#F9FAFB]">
                          {todayConfirmed.map((b) => {
                            const conn = connectors.find((c) => c.id === b.connectorId);
                            return (
                              <div key={b.id} className="flex items-center gap-4 px-5 py-3 hover:bg-[#F9FAFB] transition-colors">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <span className="text-[10px] font-mono text-[#9CA3AF]">{b.ref}</span>
                                    <span className="text-[11px] font-semibold text-[#1B3A4B]">{b.time}</span>
                                    {b.otp && <span className="text-[10px] font-mono bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">OTP {b.otp}</span>}
                                  </div>
                                  <p className="text-[13px] font-medium text-[#111827] truncate">{b.patientName}</p>
                                  <p className="text-[11px] text-[#6B7280] truncate">{b.hospital}</p>
                                </div>
                                {conn ? (
                                  <div className="text-right shrink-0">
                                    <p className="text-[12px] font-medium text-[#374151]">{conn.name}</p>
                                    <a href={`tel:${conn.phone}`} className="text-[11px] text-[#2AB5A0] hover:underline">{conn.phone}</a>
                                  </div>
                                ) : (
                                  <span className="text-[11px] font-semibold text-orange-600 shrink-0">Unassigned!</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Incident reports — from connectors, families, and admin */}
                  <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden" style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3F4F6]">
                      <h3 className="font-bold text-[#111827] text-sm">Incident Reports</h3>
                      <span className="text-[11px] text-[#9CA3AF]">
                        {incidents.filter(i => i.status === "OPEN").length} open · {incidents.length} total
                      </span>
                    </div>
                    <div className="divide-y divide-[#F9FAFB]">
                      {incidents.map((inc) => (
                        <div key={inc.id} className={`px-5 py-4 transition-colors ${inc.status === "OPEN" ? "bg-red-50/40" : ""}`}>
                          <div className="flex items-start gap-3">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              inc.type === "EMERGENCY" ? "bg-red-100" : "bg-amber-100"
                            }`}>
                              {inc.type === "EMERGENCY"
                                ? <AlertTriangle size={11} className="text-red-600" />
                                : <Flag size={11} className="text-amber-600" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-[12px] font-mono text-[#6B7280]">{inc.booking.ref}</span>
                                <span className="text-[12px] font-semibold text-[#111827]">{inc.booking.patientName}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                  inc.reportedBy === "CONNECTOR" ? "bg-violet-100 text-violet-700" :
                                  inc.reportedBy === "FAMILY"    ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                                }`}>{inc.reportedBy}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                  inc.status === "OPEN"         ? "bg-red-100 text-red-700" :
                                  inc.status === "ACKNOWLEDGED" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                }`}>{inc.status}</span>
                              </div>
                              <p className="text-[12px] text-[#374151] break-words">{inc.notes}</p>
                              <div className="flex flex-wrap items-center gap-3 mt-1">
                                <span className="text-[10px] text-[#9CA3AF]">{relativeTime(inc.createdAt)} · {inc.booking.hospital}</span>
                                {inc.lat != null && inc.lng != null && (
                                  <a href={`https://www.google.com/maps?q=${inc.lat},${inc.lng}`} target="_blank" rel="noopener noreferrer"
                                    className="text-[10px] text-[#2AB5A0] font-medium hover:underline flex items-center gap-0.5">
                                    <MapPin size={9} /> Location
                                  </a>
                                )}
                              </div>
                            </div>
                            {inc.status !== "RESOLVED" && (
                              <div className="flex flex-col gap-1.5 shrink-0">
                                {inc.status === "OPEN" && (
                                  <button onClick={() => resolveIncident(inc.id, "ACKNOWLEDGED")}
                                    className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 text-[10px] font-semibold hover:bg-amber-100 transition-colors">
                                    Acknowledge
                                  </button>
                                )}
                                <button onClick={() => resolveIncident(inc.id, "RESOLVED")}
                                  className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 text-[10px] font-semibold hover:bg-emerald-100 transition-colors">
                                  Resolve
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                      {incidents.length === 0 && (
                        <p className="text-center text-[#9CA3AF] text-sm py-10">No incidents reported yet</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── REPORTS ───────────────────────────────────────────────── */}
              {activeTab === "reports" && (
                <div>
                  <DateRangeBar range={range} setRange={setRange} customFrom={customFrom}
                    setCustomFrom={setCustomFrom} customTo={customTo} setCustomTo={setCustomTo}
                    compare={compare} setCompare={setCompare} onRefresh={fetchAll} />
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
                    <KpiCard title="Total Bookings"    value={cur?.total ?? 0}           icon={Calendar}    accent="#2AB5A0" prev={prev?.total} />
                    <KpiCard title="Completed"         value={cur?.completed ?? 0}        icon={CheckCircle2} accent="#059669" prev={prev?.completed} />
                    <KpiCard title="Cancelled"         value={cur?.cancelled ?? 0}        icon={XCircle}     accent="#DC2626" prev={prev?.cancelled} />
                    <KpiCard title="Pending"           value={cur?.pending ?? 0}          icon={Clock}       accent="#D97706" prev={prev?.pending} />
                    <KpiCard title="Completion Rate"   value={cur?.completionRate ?? 0}   icon={TrendingUp}  accent="#059669" suffix="%" prev={prev?.completionRate} />
                    <KpiCard title="Cancellation Rate" value={cur?.cancellationRate ?? 0} icon={TrendingDown} accent="#DC2626" suffix="%" prev={prev?.cancellationRate} />
                    <KpiCard title="Avg / Day"         value={cur?.avgPerDay ?? 0}        icon={BarChart2}   accent="#7C3AED" prev={prev?.avgPerDay} />
                    <KpiCard title="Utilization"       value={cur?.utilization ?? 0}      icon={Activity}    accent="#E87722" suffix="%" />
                  </div>

                  {cur && cur.total > 0 && (
                    <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 mb-6"
                      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                      <h3 className="font-bold text-[#111827] text-sm mb-4">Status Breakdown</h3>
                      <div className="space-y-3">
                        {[
                          { label: "Completed",   value: cur.completed,  color: "#059669" },
                          { label: "Confirmed",   value: cur.confirmed,  color: "#2563EB" },
                          { label: "In Progress", value: cur.inProgress, color: "#7C3AED" },
                          { label: "Pending",     value: cur.pending,    color: "#D97706" },
                          { label: "Cancelled",   value: cur.cancelled,  color: "#DC2626" },
                        ].map((item) => (
                          <div key={item.label} className="flex items-center gap-3">
                            <span className="w-24 text-[12px] text-[#6B7280]">{item.label}</span>
                            <div className="flex-1 h-2 bg-[#F3F4F6] rounded-full overflow-hidden">
                              <motion.div initial={{ width: 0 }}
                                animate={{ width: `${Math.round((item.value / cur.total) * 100)}%` }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                                className="h-full rounded-full" style={{ backgroundColor: item.color }} />
                            </div>
                            <span className="w-8 text-right text-[12px] font-semibold text-[#374151]">{item.value}</span>
                            <span className="w-10 text-right text-[11px] text-[#9CA3AF]">
                              {Math.round((item.value / cur.total) * 100)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { label: "Bookings CSV",   desc: "All bookings in selected period", endpoint: "bookings", file: "kinzo-bookings.csv",   accent: "#2AB5A0" },
                      { label: "Connectors CSV", desc: "All connector profiles",          endpoint: "connectors",file: "kinzo-connectors.csv", accent: "#E87722" },
                      { label: "Contacts CSV",   desc: "All enquiries & submissions",     endpoint: "contact",  file: "kinzo-contacts.csv",   accent: "#7C3AED" },
                    ].map((item) => (
                      <motion.button key={item.label} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
                        onClick={() => exportCSV(item.endpoint, item.file)}
                        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 text-left hover:shadow-md transition-shadow"
                        style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                          style={{ background: item.accent + "18" }}>
                          <Download size={16} style={{ color: item.accent }} />
                        </div>
                        <p className="font-semibold text-[#111827] text-sm">{item.label}</p>
                        <p className="text-[12px] text-[#9CA3AF] mt-0.5">{item.desc}</p>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── GUIDE ─────────────────────────────────────────────────── */}
              {activeTab === "guide" && (
                <div className="max-w-3xl space-y-5">
                  {[
                    { title: "Daily Operations", items: ["Check morning bookings and assign connectors by 8 AM", "Confirm all appointments via WhatsApp the evening before", "Send live updates at each milestone: arrival, hospital, appointment done, home", "Log any issues in the booking record"] },
                    { title: "Booking Intake Process", items: ["Collect: patient name, phone, hospital, date, time, location", "Confirm connector availability for that slot", "Generate booking ref (KZ-YYYY-NNN)", "Send WhatsApp confirmation to family", "Assign connector and notify them", "Collect payment (if applicable)", "Set reminder for day before"] },
                    { title: "Visit Day Protocol", items: ["Connector picks up patient from home", "Update: 'Connector has arrived'", "Update: 'Reached hospital'", "Update: 'Registration done, waiting'", "Update: 'With doctor now'", "Update: 'Appointment complete'", "Update: 'Heading home'", "Final: '[Name] is safely home and comfortable'"] },
                    { title: "What Connectors Must NOT Do", items: ["Give medical advice or instructions", "Handle money or medications", "Make decisions on behalf of the patient", "Share patient information with third parties", "Leave patient unattended at hospital"] },
                  ].map((section) => (
                    <div key={section.title} className="bg-white rounded-2xl border border-[#E5E7EB] p-6"
                      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
                      <h3 className="font-bold text-[#111827] mb-4 text-sm">{section.title}</h3>
                      <ol className="space-y-2">
                        {section.items.map((item, i) => (
                          <li key={i} className="flex gap-3 text-[13px] text-[#374151]">
                            <span className="w-5 h-5 rounded-full bg-[#F3F4F6] text-[#9CA3AF] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            {item}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Booking modal */}
      <AnimatePresence>
        {bookingModal && (
          <BookingForm booking={bookingModal === "new" ? null : bookingModal} connectors={connectors}
            onClose={() => setBookingModal(null)}
            onSaved={() => { setBookingModal(null); fetchBookings(); fetchAll(); }} />
        )}
      </AnimatePresence>

      {/* Connector modal */}
      <AnimatePresence>
        {connectorModal && (
          <ConnectorForm connector={connectorModal === "new" ? null : connectorModal}
            onClose={() => setConnectorModal(null)}
            onSaved={() => { setConnectorModal(null); fetchConnectors(); fetchAll(); }} />
        )}
      </AnimatePresence>

      {/* Customer 360 */}
      <AnimatePresence>
        {customerQuery && (
          <CustomerModal query={customerQuery} onClose={() => setCustomerQuery(null)} />
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteConfirm && (
          <Modal open title="Confirm Delete" onClose={() => setDeleteConfirm(null)}>
            <p className="text-[14px] text-[#374151] mb-6">
              Delete <strong>{deleteConfirm.name}</strong>? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors">
                Cancel
              </button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleDelete}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 transition-colors">
                Delete
              </motion.button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Booking Form ─────────────────────────────────────────────────────────────
function BookingForm({ booking, connectors, onClose, onSaved }: {
  booking: Booking | null; connectors: Connector[];
  onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    patientName:  booking?.patientName  ?? "",
    patientPhone: booking?.patientPhone ?? "",
    hospital:     booking?.hospital     ?? "",
    location:     booking?.location     ?? "",
    date: booking?.date ? new Date(booking.date).toISOString().split("T")[0] : "",
    time:         booking?.time         ?? "",
    status:       booking?.status       ?? "PENDING",
    connectorId:  booking?.connectorId  ?? "",
    notes:        booking?.notes        ?? "",
    source:       booking?.source       ?? "phone",
    familyPhone:  booking?.familyPhone  ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<"connector"|"family"|null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function resendNotifications() {
    if (!booking || resendState === "sending") return;
    setResendState("sending");
    try {
      const res = await fetch(`/api/bookings/${booking.id}/notify`, { method: "POST" });
      setResendState(res.ok ? "sent" : "error");
      setTimeout(() => setResendState("idle"), 2500);
      if (res.ok) onSaved();
    } catch {
      setResendState("error");
      setTimeout(() => setResendState("idle"), 2500);
    }
  }
  function set(k: string, v: string) { setForm(f => ({ ...f, [k]: v })); }
  function copy(text: string, which: "connector"|"family") {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(which);
      setTimeout(() => setCopied(null), 1500);
    });
  }
  async function save() {
    setSaving(true);
    const res = await fetch(booking ? `/api/bookings/${booking.id}` : "/api/bookings", {
      method: booking ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      onSaved();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.error ?? "Failed to save booking");
    }
  }
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";
  const connLink   = booking?.connectorToken ? `${appUrl}/track/${booking.ref}?verify=${booking.connectorToken}` : null;
  const familyLink = booking?.familyToken    ? `${appUrl}/family/${booking.familyToken}` : null;
  const connPhone  = connectors.find(c => c.id === booking?.connectorId)?.phone ?? booking?.connector?.phone ?? "";
  const connWa     = connLink && connPhone
    ? `https://wa.me/${connPhone.replace(/\D/g,"")}?text=${encodeURIComponent(`Hi ${booking?.connector?.name ?? ""},\n\nYou have a KinZo Care visit:\n*${booking?.ref}* — ${booking?.hospital} at ${booking?.time}\n\nYour visit link:\n${connLink}\n\nOpen this when you are with the patient.`)}`
    : null;
  const famPhone   = booking?.familyPhone ?? "";
  const famWa      = familyLink && famPhone
    ? `https://wa.me/${famPhone.replace(/\D/g,"")}?text=${encodeURIComponent(`Hi,\n\nTrack your patient's KinZo Care visit live:\n${familyLink}\n\nThis link updates every 30 seconds.`)}`
    : null;
  const fields = [
    { key: "patientName",  label: "Patient Name",     type: "text", ph: "Full name" },
    { key: "patientPhone", label: "Phone",            type: "tel",  ph: "+91 98765 43210" },
    { key: "familyPhone",  label: "Family Phone (required to confirm)", type: "tel", ph: "+91 98765 43210" },
    { key: "hospital",     label: "Hospital",         type: "text", ph: "Hospital name & area" },
    { key: "location",     label: "Patient Location", type: "text", ph: "Area / locality" },
    { key: "date",         label: "Date",             type: "date", ph: "" },
    { key: "time",         label: "Time",             type: "text", ph: "10:00 AM" },
  ];
  return (
    <Modal open title={booking ? `Edit ${booking.ref}` : "New Booking"} onClose={onClose}>
      <div className="space-y-3">
        {fields.map(f => (
          <div key={f.key}>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">{f.label}</label>
            <input type={f.type} value={(form as Record<string,string>)[f.key]} placeholder={f.ph}
              onChange={e => set(f.key, e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]" />
          </div>
        ))}
        {/* OTP — shown to admin so they can relay it to patient by phone */}
        {booking?.otp && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">Patient OTP</span>
            <span className="font-mono font-bold text-amber-700 text-lg tracking-widest">{booking.otp}</span>
            <span className="text-[10px] text-amber-500 ml-auto">Tell this to the patient by phone</span>
          </div>
        )}
        {/* Resend OTP + links (WhatsApp) for confirmed bookings */}
        {booking && booking.status === "CONFIRMED" && (
          <button onClick={resendNotifications} disabled={resendState === "sending"}
            className={`w-full py-2.5 rounded-xl border text-[12px] font-semibold transition-colors ${
              resendState === "sent"  ? "border-emerald-300 bg-emerald-50 text-emerald-700" :
              resendState === "error" ? "border-red-300 bg-red-50 text-red-600" :
              "border-[#25D366]/40 bg-[#25D366]/10 text-[#128C4B] hover:bg-[#25D366]/20"
            } disabled:opacity-60`}>
            {resendState === "sending" ? "Resending…" :
             resendState === "sent"    ? "OTP and links resent ✓" :
             resendState === "error"   ? "Resend failed — check WhatsApp config" :
             "Resend OTP + links via WhatsApp"}
          </button>
        )}
        {/* Connector link — copy + WhatsApp send */}
        {connLink && (
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Connector Link</label>
            <div className="flex gap-2">
              <input readOnly value={connLink}
                className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] text-[11px] text-[#6B7280] bg-[#F9FAFB] font-mono truncate" />
              <button onClick={() => copy(connLink, "connector")}
                className="px-3 py-2 rounded-xl border border-[#E5E7EB] text-[11px] font-medium text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0] shrink-0 transition-colors">
                {copied === "connector" ? "Copied!" : "Copy"}
              </button>
              {connWa && (
                <a href={connWa} target="_blank" rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-[#25D366] text-white text-[11px] font-medium shrink-0 hover:bg-[#1ebe5d] transition-colors">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
        {/* Family tracking link — copy + WhatsApp send */}
        {familyLink && (
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Family Tracking Link</label>
            <div className="flex gap-2">
              <input readOnly value={familyLink}
                className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] text-[11px] text-[#6B7280] bg-[#F9FAFB] font-mono truncate" />
              <button onClick={() => copy(familyLink, "family")}
                className="px-3 py-2 rounded-xl border border-[#E5E7EB] text-[11px] font-medium text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0] shrink-0 transition-colors">
                {copied === "family" ? "Copied!" : "Copy"}
              </button>
              {famWa && (
                <a href={famWa} target="_blank" rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-[#25D366] text-white text-[11px] font-medium shrink-0 hover:bg-[#1ebe5d] transition-colors">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Status</label>
          <select value={form.status} onChange={e => set("status", e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]">
            {Object.entries(STATUS_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Connector</label>
          <select value={form.connectorId} onChange={e => set("connectorId", e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]">
            <option value="">— Unassigned —</option>
            {connectors.map(c => <option key={c.id} value={c.id}>{c.name} ({c.status})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Source</label>
          <select value={form.source} onChange={e => set("source", e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]">
            <option value="phone">Phone</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="website">Website</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={3}
            placeholder="Special requirements, mobility notes, etc."
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] resize-none" />
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors">
            Cancel
          </button>
          <motion.button whileTap={{ scale: 0.97 }} onClick={save} disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-[#1B3A4B] text-white text-[13px] font-medium hover:bg-[#142D3A] transition-colors disabled:opacity-60">
            {saving ? "Saving…" : "Save Booking"}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Connector Form ───────────────────────────────────────────────────────────
function ConnectorForm({ connector, onClose, onSaved }: {
  connector: Connector | null; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name:      connector?.name      ?? "",
    phone:     connector?.phone     ?? "",
    languages: connector?.languages ?? "English",
    city:      connector?.city      ?? "",
    location:  connector?.location  ?? "",
    status:    connector?.status    ?? "AVAILABLE",
  });
  const [saving, setSaving] = useState(false);
  function set(k: string, v: string) { setForm(f => ({ ...f, [k]: v })); }
  async function save() {
    setSaving(true);
    await fetch(connector ? `/api/connectors/${connector.id}` : "/api/connectors", {
      method: connector ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    onSaved();
  }
  const fields = [
    { key: "name",      label: "Full Name",              type: "text", ph: "Connector's full name" },
    { key: "phone",     label: "Phone",                  type: "tel",  ph: "+91 98765 43210" },
    { key: "city",      label: "City",                   type: "text", ph: "Hyderabad" },
    { key: "location",  label: "Area / Locality",        type: "text", ph: "Banjara Hills, Hyderabad" },
    { key: "languages", label: "Languages (comma-sep.)", type: "text", ph: "English,Telugu,Hindi" },
  ];
  return (
    <Modal open title={connector ? `Edit ${connector.name}` : "Add Connector"} onClose={onClose}>
      <div className="space-y-3">
        {fields.map(f => (
          <div key={f.key}>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">{f.label}</label>
            <input type={f.type} value={(form as Record<string,string>)[f.key]} placeholder={f.ph}
              onChange={e => set(f.key, e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]" />
          </div>
        ))}
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1">Status</label>
          <select value={form.status} onChange={e => set("status", e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0]">
            <option value="AVAILABLE">Available</option>
            <option value="ON_VISIT">On Visit</option>
            <option value="OFF_DUTY">Off Duty</option>
          </select>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors">
            Cancel
          </button>
          <motion.button whileTap={{ scale: 0.97 }} onClick={save} disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-[#1B3A4B] text-white text-[13px] font-medium hover:bg-[#142D3A] transition-colors disabled:opacity-60">
            {saving ? "Saving…" : "Save Connector"}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}

const CP_LABELS: Record<string, string> = {
  PICKED_UP: "Picked up", EN_ROUTE_HOSPITAL: "En route hospital",
  ARRIVED_HOSPITAL: "Arrived hospital", VISIT_STARTED: "Visit started",
  VISIT_ENDED: "Visit ended", HEADING_HOME: "Heading home", PATIENT_HOME: "Patient home",
};

// ─── Emergency Visit Card ─────────────────────────────────────────────────────
function EmergencyVisitCard({ visit, connectors, location, checkpoints, onLog, onStatusChange }: {
  visit: Booking;
  connectors: Connector[];
  location: { lat: number; lng: number; at: string; suspicious?: boolean } | null;
  checkpoints: Checkpoint[];
  onLog: (booking: Booking, details: string) => Promise<void>;
  onStatusChange: (id: string, status: ConnectorStatus) => Promise<void>;
}) {
  const [showFlag, setShowFlag] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [locNote, setLocNote] = useState("");
  const [showLoc, setShowLoc] = useState(false);
  const [locSaving, setLocSaving] = useState(false);

  const connector = connectors.find((c) => c.id === visit.connectorId);

  const waMsg = encodeURIComponent(
    `\uD83D\uDEA8 EMERGENCY — KinZo ${visit.ref}\nPatient: ${visit.patientName}\nHospital: ${visit.hospital}\nPlease respond immediately!`
  );
  const waHref = connector ? `https://wa.me/${connector.phone.replace(/\D/g, "")}?text=${waMsg}` : "#";
  const mapsHref = location ? `https://www.google.com/maps?q=${location.lat},${location.lng}` : null;

  return (
    <div className="bg-white rounded-2xl border-2 border-red-200 p-5" style={{ boxShadow: "0 2px 16px rgba(220,38,38,0.08)" }}>
      {/* Visit header */}
      <div className="flex items-start gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[10px] text-[#9CA3AF]">{visit.ref}</span>
            <StatusBadge status={visit.status} />
            <span className="text-[10px] text-[#9CA3AF]">{visit.time}</span>
            {visit.otpVerifiedAt && (
              <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-semibold">OTP ✓</span>
            )}
          </div>
          <p className="font-bold text-[#111827] text-[15px] mb-0.5">{visit.patientName}</p>
          <p className="text-[12px] text-[#6B7280]">{visit.hospital}</p>
          {visit.location && (
            <p className="text-[11px] text-[#9CA3AF] flex items-center gap-0.5 mt-0.5"><MapPin size={9} />{visit.location}</p>
          )}
        </div>
        <a href={`tel:${visit.patientPhone}`}
          className="flex flex-col items-center gap-0.5 p-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 transition-colors shrink-0">
          <Phone size={14} className="text-[#2AB5A0]" />
          <span className="text-[9px] text-[#2AB5A0] font-medium">Patient</span>
        </a>
      </div>

      {/* Live location */}
      {location ? (
        <div className="mb-4 space-y-1.5">
          <a href={mapsHref!} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors">
            <div className="relative w-2.5 h-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
            <Navigation size={12} className="text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-emerald-700">Live location available</p>
              <p className="text-[10px] text-emerald-600 font-mono">{location.lat.toFixed(5)}, {location.lng.toFixed(5)}</p>
            </div>
            <span className="ml-auto text-[10px] text-emerald-600 font-medium shrink-0">Open Maps →</span>
          </a>
          {location.suspicious && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200">
              <AlertTriangle size={11} className="text-orange-500 shrink-0" />
              <p className="text-[11px] text-orange-700 font-medium">Location may be inaccurate (speed or accuracy flag)</p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
          <MapPin size={12} className="text-[#9CA3AF] shrink-0" />
          <p className="text-[11px] text-[#9CA3AF]">Location not yet shared — connector must open their tracking link</p>
        </div>
      )}

      {/* Connector block */}
      {connector ? (
        <div className="bg-[#F9FAFB] rounded-xl p-3 mb-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-[10px] text-[#9CA3AF] font-semibold uppercase tracking-wider mb-0.5">Connector</p>
              <p className="font-semibold text-[#111827] text-[13px]">{connector.name}</p>
              <p className="text-[11px] text-[#6B7280]">{connector.phone}</p>
              <p className="text-[11px] text-[#9CA3AF] flex items-center gap-0.5 mt-0.5">
                <MapPin size={9} />{connector.city}{connector.location ? ` · ${connector.location}` : ""}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <a href={`tel:${connector.phone}`}
                className="flex flex-col items-center gap-0.5 p-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#2AB5A0] hover:bg-teal-50 transition-colors">
                <Phone size={13} className="text-[#2AB5A0]" />
                <span className="text-[9px] text-[#9CA3AF]">Call</span>
              </a>
              <a href={waHref} target="_blank" rel="noopener noreferrer"
                className="flex flex-col items-center gap-0.5 p-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#25D366] hover:bg-green-50 transition-colors">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-[#25D366]">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
                </svg>
                <span className="text-[9px] text-[#9CA3AF]">WA</span>
              </a>
            </div>
          </div>

          {/* Manual location log */}
          <div className="pt-2.5 border-t border-[#E5E7EB] mt-2.5">
            {!showLoc ? (
              <button onClick={() => setShowLoc(true)}
                className="text-[11px] text-[#2AB5A0] hover:underline flex items-center gap-1">
                <MapPin size={10} />Log reported location
              </button>
            ) : (
              <div className="flex gap-2">
                <input value={locNote} onChange={(e) => setLocNote(e.target.value)} autoFocus
                  placeholder="e.g. Ward 3, Reception, Car park…"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] text-[11px] focus:outline-none focus:border-[#2AB5A0]" />
                <button disabled={locSaving} onClick={async () => {
                  if (!locNote.trim()) return;
                  setLocSaving(true);
                  await onLog(visit, `Location reported: ${connector.name} at "${locNote}"`);
                  setLocNote(""); setShowLoc(false); setLocSaving(false);
                }} className="px-3 rounded-lg bg-[#2AB5A0] text-white text-[11px] font-medium disabled:opacity-60">
                  {locSaving ? "…" : "Save"}
                </button>
                <button onClick={() => setShowLoc(false)} className="px-2 rounded-lg border border-[#E5E7EB] text-[11px] text-[#9CA3AF]">✕</button>
              </div>
            )}
          </div>

          {/* Quick status */}
          <div className="flex gap-1.5 mt-3 pt-3 border-t border-[#E5E7EB]">
            <p className="text-[10px] text-[#9CA3AF] self-center shrink-0 mr-1">Status:</p>
            {(["AVAILABLE", "ON_VISIT", "OFF_DUTY"] as ConnectorStatus[]).map((s) => (
              <button key={s} onClick={() => onStatusChange(connector.id, s)}
                className={`flex-1 py-1 rounded-full text-[10px] font-semibold transition-all ${
                  connector.status === s
                    ? s === "AVAILABLE" ? "bg-emerald-500 text-white"
                      : s === "ON_VISIT" ? "bg-violet-500 text-white"
                      : "bg-gray-400 text-white"
                    : "bg-[#F3F4F6] text-[#9CA3AF] hover:bg-[#E5E7EB]"
                }`}>
                {s === "AVAILABLE" ? "Free" : s === "ON_VISIT" ? "On Visit" : "Off"}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4 text-[12px] text-orange-700 font-medium">
          No connector assigned to this visit!
        </div>
      )}

      {/* Checkpoint timeline */}
      {checkpoints.length > 0 && (
        <div className="mb-4 bg-[#F9FAFB] rounded-xl p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2">Checkpoints</p>
          <div className="space-y-1.5">
            {checkpoints.map((cp) => (
              <div key={cp.id} className="flex items-center gap-2">
                <CheckCircle2 size={11} className="text-emerald-500 shrink-0" />
                <span className="text-[11px] text-[#374151] font-medium">{CP_LABELS[cp.type] ?? cp.type}</span>
                <span className="ml-auto text-[10px] text-[#9CA3AF]">
                  {new Date(cp.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Flag emergency */}
      {!showFlag ? (
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowFlag(true)}
          className="w-full py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-[13px] font-bold transition-colors flex items-center justify-center gap-2">
          <AlertTriangle size={14} />Flag Emergency
        </motion.button>
      ) : (
        <div className="space-y-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} autoFocus
            placeholder="Describe the situation, what happened, what support is needed…"
            className="w-full px-3 py-2.5 rounded-xl border-2 border-red-300 bg-red-50 text-[12px] focus:outline-none focus:border-red-500 resize-none" />
          <div className="flex gap-2">
            <button onClick={() => { setShowFlag(false); setNote(""); }}
              className="flex-1 py-2 rounded-xl border border-[#E5E7EB] text-[12px] text-[#374151] hover:bg-[#F9FAFB]">
              Cancel
            </button>
            <motion.button whileTap={{ scale: 0.97 }} disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await onLog(visit, note || "Emergency flagged (no details)");
                setNote(""); setShowFlag(false); setSubmitting(false);
              }}
              className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-[12px] font-bold transition-colors disabled:opacity-60">
              {submitting ? "Logging…" : "\uD83D\uDEA8 Confirm Emergency"}
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Customer 360 Modal ───────────────────────────────────────────────────────
interface Customer360 {
  user: { id: string; name?: string | null; email?: string | null; image?: string | null; phone?: string | null; createdAt: string } | null;
  stats: { totalBookings: number; completed: number; avgRating: number | null; openIncidents: number; enquiries: number };
  bookings: {
    id: string; ref: string; patientName: string; patientPhone: string; familyPhone?: string | null;
    hospital: string; date: string; time: string; status: string; source?: string | null;
    connector?: { name: string } | null;
    feedback: { rating: number; comment?: string | null; createdAt: string }[];
    incidents: { id: string; type: string; status: string; reportedBy: string; notes: string; createdAt: string }[];
  }[];
  contacts: { id: string; name: string; phone?: string | null; email?: string | null; message: string; createdAt: string }[];
}

function CustomerModal({ query, onClose }: {
  query: { phone?: string; email?: string }; onClose: () => void;
}) {
  const [data, setData]       = useState<Customer360 | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed]   = useState(false);

  useEffect(() => {
    const p = new URLSearchParams();
    if (query.phone) p.set("phone", query.phone);
    if (query.email) p.set("email", query.email);
    fetch(`/api/customers?${p}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData(d))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [query]);

  const title = query.phone ?? query.email ?? "Customer";

  return (
    <Modal open title={`Customer — ${title}`} onClose={onClose}>
      {loading && (
        <div className="py-12 flex justify-center"><RefreshCw size={20} className="animate-spin text-[#2AB5A0]" /></div>
      )}
      {failed && <p className="text-center text-red-500 text-sm py-10">Could not load customer details</p>}

      {data && (
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          {/* Account */}
          {data.user ? (
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#2AB5A0]/10 border border-[#2AB5A0]/25">
              {data.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.user.image} alt="" className="w-10 h-10 rounded-full" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#1B3A4B] text-white flex items-center justify-center font-bold">
                  {(data.user.name ?? "?").charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#111827] truncate">{data.user.name ?? "Account holder"}</p>
                <p className="text-[11px] text-[#6B7280] truncate">{data.user.email}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#2AB5A0] text-white text-[9px] font-bold uppercase tracking-wide shrink-0">
                Google Account
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]">
              <p className="text-[12px] text-[#6B7280]">Guest customer — no account. Bookings matched by phone number.</p>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-5 gap-2">
            {[
              { label: "Bookings",  value: data.stats.totalBookings,                          color: "#2AB5A0" },
              { label: "Completed", value: data.stats.completed,                              color: "#059669" },
              { label: "Avg ★",     value: data.stats.avgRating ?? "—",                       color: "#F59E0B" },
              { label: "Open Inc.", value: data.stats.openIncidents,                          color: data.stats.openIncidents > 0 ? "#DC2626" : "#9CA3AF" },
              { label: "Enquiries", value: data.stats.enquiries,                              color: "#7C3AED" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-[#E5E7EB] bg-white p-2 text-center">
                <p className="text-[15px] font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-[8.5px] font-semibold uppercase tracking-wider text-[#9CA3AF]">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Bookings */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2">Bookings</p>
            <div className="space-y-2">
              {data.bookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-[#6B7280]">{b.ref}</span>
                    <StatusBadge status={b.status} />
                    {b.source && <span className="text-[9px] uppercase tracking-wide font-bold text-[#9CA3AF]">{b.source}</span>}
                    {b.feedback[0] && (
                      <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                        <Star size={10} fill="currentColor" /> {b.feedback[0].rating}/5
                      </span>
                    )}
                    <span className="ml-auto text-[10px] text-[#9CA3AF]">{fmtDate(b.date)} · {b.time}</span>
                  </div>
                  <p className="text-[12px] font-semibold text-[#111827] mt-1">{b.patientName} <span className="font-normal text-[#6B7280]">— {b.hospital}</span></p>
                  {b.connector?.name && <p className="text-[10px] text-[#2AB5A0] mt-0.5">Connector: {b.connector.name}</p>}
                  {b.feedback[0]?.comment && (
                    <p className="text-[11px] text-[#374151] italic mt-1">&ldquo;{b.feedback[0].comment}&rdquo;</p>
                  )}
                  {b.incidents.length > 0 && (
                    <p className="text-[10px] text-red-600 font-semibold mt-1">
                      {b.incidents.length} incident{b.incidents.length !== 1 ? "s" : ""} on this visit
                    </p>
                  )}
                </div>
              ))}
              {data.bookings.length === 0 && (
                <p className="text-center text-[#9CA3AF] text-[12px] py-4">No bookings found for this customer</p>
              )}
            </div>
          </div>

          {/* Enquiries */}
          {data.contacts.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2">Contact Enquiries</p>
              <div className="space-y-2">
                {data.contacts.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                    <p className="text-[11px] text-[#374151] line-clamp-2">{c.message}</p>
                    <p className="text-[9px] text-[#9CA3AF] mt-1">{relativeTime(c.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-[#9CA3AF] text-center pt-1">
            Shows only first-party data collected by KinZo Care, in line with the DPDP Act.
          </p>
        </div>
      )}
    </Modal>
  );
}

