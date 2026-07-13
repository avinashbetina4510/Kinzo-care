"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  LayoutDashboard, Calendar, Users, MessageSquare, BarChart2, BookOpen,
  LogOut, Download, Plus, Search, Eye, EyeOff, Pencil, Trash2,
  CheckCircle2, Clock, XCircle, AlertCircle, TrendingUp, TrendingDown,
  Activity, RefreshCw, Phone, MapPin, X, Copy,
  ArrowUpRight, ArrowDownRight, Minus, AlertTriangle, Navigation, Shield, Star, Flag,
} from "lucide-react";
import { ADMIN_TABS, STATUS_CONFIG, CONNECTOR_STATUS_CONFIG, activityStyle } from "@/lib/constants";
import { relativeTime, fmtDate } from "@/lib/format";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { ConnectorBadge } from "@/components/admin/ui/ConnectorBadge";
import { KpiCard } from "@/components/admin/ui/KpiCard";
import { AnimatedNumber } from "@/components/admin/ui/AnimatedNumber";
import { Modal } from "@/components/admin/ui/Modal";
import { DateRangeBar } from "@/components/admin/DateRangeBar";
import { BookingForm } from "@/components/admin/BookingForm";
import { ConnectorForm } from "@/components/admin/ConnectorForm";
import { EmergencyVisitCard } from "@/components/admin/EmergencyVisitCard";
import { CustomerModal } from "@/components/admin/CustomerModal";

// ─── Types ────────────────────────────────────────────────────────────────────
import type {
  BookingStatus, ConnectorStatus, Connector, Booking, Checkpoint, Contact,
  ActivityEntry, FeedbackEntry, IncidentEntry, KPIs, KPIResponse,
} from "@/lib/admin-types";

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
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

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
              aria-label="Password" aria-invalid={pwError} autoComplete="current-password"
              className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none transition-colors pr-10
                ${pwError ? "border-red-400 bg-red-50" : "border-[#E5E7EB] focus:border-[#2AB5A0]"}`} />
            <button type="button" onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? "Hide password" : "Show password"}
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
          {ADMIN_TABS.map(({ id, label, icon: Icon }) => {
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
            {ADMIN_TABS.map(({ id, icon: Icon }) => (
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
                                {b.otp && !b.otpVerifiedAt && (b.status === "CONFIRMED" || b.status === "IN_PROGRESS") ? (
                                  <div className="flex flex-col gap-1">
                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono bg-amber-100 text-amber-700 w-fit">
                                      OTP: {b.otp}
                                    </div>
                                    <a
                                      href={`https://wa.me/${b.patientPhone.replace(/\D/g,"")}?text=${encodeURIComponent(`Hi, your KinZo Care booking ${b.ref} is confirmed!\n\nYour OTP: *${b.otp}*\n\nShare this with your connector when they arrive.\n\nTrack your visit: ${typeof window !== "undefined" ? window.location.origin : ""}/track/${b.ref}`)}`}
                                      target="_blank" rel="noopener noreferrer"
                                      className="text-[10px] text-[#25D366] hover:underline">Share via WA</a>
                                  </div>
                                ) : b.otpVerifiedAt && b.familyToken ? (
                                  // Visit has started (OTP verified) — the connector token is
                                  // internal only, but the family tracking link is exactly what
                                  // staff need on hand to relay to a customer over a call.
                                  <div className="flex flex-col gap-1">
                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold text-emerald-700 bg-emerald-100 w-fit">
                                      ✓ Visit started
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <a
                                        href={`${typeof window !== "undefined" ? window.location.origin : ""}/family/${b.familyToken}`}
                                        target="_blank" rel="noopener noreferrer"
                                        className="text-[10px] text-[#2AB5A0] hover:underline">Tracking link</a>
                                      <button
                                        type="button"
                                        title="Copy tracking link"
                                        onClick={() => {
                                          const link = `${window.location.origin}/family/${b.familyToken}`;
                                          navigator.clipboard.writeText(link);
                                          setCopiedToken(b.familyToken!);
                                          setTimeout(() => setCopiedToken(null), 1500);
                                        }}
                                        className="text-[#9CA3AF] hover:text-[#2AB5A0] transition-colors">
                                        {copiedToken === b.familyToken ? <CheckCircle2 size={11} /> : <Copy size={11} />}
                                      </button>
                                    </div>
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
                              {CONNECTOR_STATUS_CONFIG[s].label}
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
                        <h3 className="font-bold text-[#111827] text-sm">Today&apos;s Confirmed — Upcoming</h3>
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
