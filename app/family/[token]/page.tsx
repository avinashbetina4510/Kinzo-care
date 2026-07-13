"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  CheckCircle2, Clock, MapPin, Phone, Loader2, AlertTriangle, Star, Send, Flag,
  Navigation, UserRound, ShieldCheck,
} from "lucide-react";
import { fetchWithRetry } from "@/lib/fetch-retry";

interface Checkpoint { id: string; type: string; notes?: string | null; createdAt: string }

interface FamilyData {
  ref: string;
  patientName: string;
  hospital: string;
  date: string;
  time: string;
  status: string;
  connectorName: string | null;
  checkpoints: Checkpoint[];
  latestPing: { lat: number; lng: number; createdAt: string } | null;
  completedAt: string | null;
  feedbackSubmitted: boolean;
}

const ALL_TYPES = [
  "PICKED_UP", "EN_ROUTE_HOSPITAL", "ARRIVED_HOSPITAL",
  "VISIT_STARTED", "VISIT_ENDED", "HEADING_HOME", "PATIENT_HOME",
] as const;

const CP_LABELS: Record<string, string> = {
  PICKED_UP:         "Picked up from home",
  EN_ROUTE_HOSPITAL: "On the way to hospital",
  ARRIVED_HOSPITAL:  "Arrived at hospital",
  VISIT_STARTED:     "Doctor visit started",
  VISIT_ENDED:       "Doctor visit ended",
  HEADING_HOME:      "Heading back home",
  PATIENT_HOME:      "Safely home",
};

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} hr${h > 1 ? "s" : ""} ago`;
}

export default function FamilyPage({ params }: { params: { token: string } }) {
  const token = params.token;

  const [data,    setData]    = useState<FamilyData | null>(null);
  const [error,   setError]   = useState(false);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);

  // Feedback
  const [rating,  setRating]  = useState(0);
  const [hover,   setHover]   = useState(0);
  const [comment, setComment] = useState("");
  const [fbState, setFbState] = useState<"idle" | "saving" | "done" | "error">("idle");

  // Report a problem
  const [showReport,  setShowReport]  = useState(false);
  const [reportNote,  setReportNote]  = useState("");
  const [reportState, setReportState] = useState<"idle" | "saving" | "done">("idle");

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Tracks whether we already have data on screen, without adding `data`
  // itself to load()'s dependencies (that would reset the poll interval's
  // timer on every successful fetch instead of holding a steady 30s cadence).
  const hasDataRef = useRef(false);

  const load = useCallback(async () => {
    // Retries a transient failure on its own before giving up. If we
    // already have data on screen, a single failed poll keeps showing that
    // last-known-good state instead of yanking it away to an error screen —
    // the next poll 30s later, or an earlier retry here, recovers on its
    // own for exactly the kind of brief blip a mobile connection has.
    const res = await fetchWithRetry(`/api/booking-by-family-token?token=${token}`);
    if (!res) {
      if (!hasDataRef.current) setError(true);
      setLoading(false);
      return;
    }
    if (res.status === 410) {
      setExpired(true);
      setLoading(false);
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      return;
    }
    if (!res.ok) {
      // A genuinely invalid token (404) is permanent even with prior data.
      if (res.status === 404 || !hasDataRef.current) setError(true);
      setLoading(false);
      return;
    }
    try {
      const fresh: FamilyData = await res.json();
      setData(fresh);
      hasDataRef.current = true;
      setError(false);
      // Nothing more will change once the visit is complete — stop polling.
      if (fresh.status === "COMPLETED" && pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    } catch {
      if (!hasDataRef.current) setError(true);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load();
    pollRef.current = setInterval(load, 30000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [load]);

  async function submitFeedback() {
    if (rating < 1 || fbState === "saving") return;
    setFbState("saving");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, rating, comment: comment.trim() || undefined }),
      });
      setFbState(res.ok ? "done" : "error");
      if (res.ok) load();
    } catch {
      setFbState("error");
    }
  }

  async function submitReport() {
    if (!reportNote.trim() || reportState === "saving") return;
    setReportState("saving");
    try {
      await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ familyToken: token, type: "ISSUE", notes: reportNote.trim() }),
      });
      setReportState("done");
      setReportNote("");
    } catch {
      setReportState("idle");
    }
  }

  // ── Terminal screens ──
  if (loading) return (
    <Screen><Loader2 size={36} className="animate-spin text-[#2AB5A0] mb-4" /><p className="text-[#6B7280] text-sm">Loading…</p></Screen>
  );
  if (expired) return (
    <Screen>
      <div className="w-16 h-16 rounded-2xl bg-[#F3F4F6] flex items-center justify-center mb-4">
        <Clock size={26} className="text-[#9CA3AF]" />
      </div>
      <p className="font-bold text-[#111827] text-lg mb-2">This link has expired</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs">
        Tracking links stay active for 48 hours after the visit is complete.
        For anything about this visit, please contact us.
      </p>
      <a href="tel:+919492062113" className="mt-6 flex items-center gap-1.5 text-[#2AB5A0] text-sm font-semibold">
        <Phone size={13} /> +91 94920 62113
      </a>
    </Screen>
  );
  if (error || !data) return (
    <Screen>
      <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
        <AlertTriangle size={26} className="text-red-400" />
      </div>
      <p className="font-bold text-[#111827] text-lg mb-2">Link not found</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs">This tracking link is invalid or has expired.</p>
      <a href="tel:+919492062113" className="mt-6 flex items-center gap-1.5 text-[#2AB5A0] text-sm font-semibold">
        <Phone size={13} /> Call KinZo Care support
      </a>
    </Screen>
  );

  const doneCps = new Set(data.checkpoints.map((c) => c.type));
  const doneCount = ALL_TYPES.filter((t) => doneCps.has(t)).length;
  const progressPct = Math.round((doneCount / ALL_TYPES.length) * 100);
  const currentStep = ALL_TYPES.find((t) => !doneCps.has(t));
  const mapsHref = data.latestPing
    ? `https://www.google.com/maps?q=${data.latestPing.lat},${data.latestPing.lng}`
    : null;
  const isCompleted = data.status === "COMPLETED";
  const isLive = data.status === "IN_PROGRESS";

  return (
    <div className="min-h-screen bg-[#F3F5F7]" style={{ fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div className="bg-[#1B3A4B] text-white px-5 pt-9 pb-6 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#2AB5A0]/15" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <p className="text-white/50 text-[11px] font-semibold uppercase tracking-[0.14em]">KinZo Care · Family View</p>
            <span className="text-[10.5px] font-mono bg-white/10 border border-white/10 px-2 py-0.5 rounded-md">{data.ref}</span>
          </div>
          <p className="font-bold text-[21px] leading-snug mt-2">{data.patientName}</p>
          <p className="text-white/70 text-[13px] mt-0.5 flex items-center gap-1.5">
            <MapPin size={11} className="shrink-0" />{data.hospital}
          </p>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-white/45 text-[11px] flex items-center gap-1"><Clock size={10} />{data.time}</span>
            {isLive && (
              <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-300">
                <span className="relative flex w-2 h-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400" />
                </span>
                LIVE
              </span>
            )}
          </div>

          {/* Progress */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] text-white/55 font-semibold">
                {isCompleted ? "Visit complete" : currentStep ? `Next: ${CP_LABELS[currentStep]}` : "In progress"}
              </span>
              <span className="text-[10.5px] text-white/55 font-semibold">{doneCount}/{ALL_TYPES.length}</span>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-[#2AB5A0] rounded-full transition-all duration-700" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 max-w-md mx-auto">
        {/* ── Completed: celebration + feedback front and center ── */}
        {isCompleted ? (
          <>
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 text-center"
              style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 size={28} className="text-emerald-500" />
              </div>
              <p className="font-bold text-[#111827] text-lg">Visit Complete</p>
              <p className="text-[#6B7280] text-[12.5px] mt-1">
                {data.patientName} is safely home
                {data.completedAt && ` · ${new Date(data.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
              </p>
            </div>

            {data.feedbackSubmitted || fbState === "done" ? (
              <div className="bg-[#2AB5A0]/10 border border-[#2AB5A0]/25 rounded-2xl p-5 text-center">
                <p className="font-bold text-[#166E65] text-[14px] mb-0.5">Thank you for your feedback</p>
                <p className="text-[#1E9387] text-[12px]">It helps us take better care of every patient.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5"
                style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
                <p className="font-bold text-[#111827] text-[15px] mb-0.5">How was the visit?</p>
                <p className="text-[#6B7280] text-[12.5px] mb-4">
                  Rate your experience{data.connectorName ? ` with ${data.connectorName}` : ""}.
                </p>
                <div className="flex justify-center gap-1.5 mb-4" role="radiogroup" aria-label="Rating out of 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`}
                      onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)} className="p-1 active:scale-110 transition-transform">
                      <Star size={32}
                        className={(hover || rating) >= n ? "text-amber-400" : "text-[#E5E7EB]"}
                        fill={(hover || rating) >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
                  placeholder="Anything you want to share? (optional)"
                  className="w-full px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] resize-none mb-3" />
                {fbState === "error" && (
                  <p className="text-red-500 text-[12px] mb-3 text-center">Could not submit. Please try again.</p>
                )}
                <button onClick={submitFeedback} disabled={rating < 1 || fbState === "saving"}
                  className="w-full py-3.5 rounded-xl bg-[#2AB5A0] text-white font-bold text-[14px] disabled:opacity-45 flex items-center justify-center gap-2 shadow-[0_5px_18px_rgba(42,181,160,0.32)]">
                  {fbState === "saving" ? <Loader2 size={15} className="animate-spin" /> : <Send size={14} />}
                  Submit Feedback
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {/* ── Live location card ── */}
            {data.latestPing ? (
              <a href={mapsHref!} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3.5 p-4 bg-white rounded-2xl border border-emerald-200 active:bg-emerald-50 transition-colors"
                style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <span className="relative flex w-3 h-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex w-3 h-3 rounded-full bg-emerald-500" />
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-bold text-[#111827]">Live location available</p>
                  <p className="text-[11.5px] text-[#6B7280]">Updated {relTime(data.latestPing.createdAt)} · Tap to open in Maps</p>
                </div>
                <Navigation size={16} className="text-emerald-500 shrink-0" />
              </a>
            ) : (
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-2xl border border-amber-200"
                style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
                <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <Loader2 size={17} className="animate-spin text-amber-500" />
                </div>
                <div>
                  <p className="text-[13.5px] font-bold text-[#111827]">Waiting for location</p>
                  <p className="text-[11.5px] text-[#6B7280]">Live updates appear here once the visit starts.</p>
                </div>
              </div>
            )}

            {/* ── Connector card ── */}
            {data.connectorName && (
              <div className="flex items-center gap-3.5 p-4 bg-white rounded-2xl border border-[#E5E7EB]"
                style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
                <div className="w-11 h-11 rounded-xl bg-[#1B3A4B] text-white flex items-center justify-center shrink-0 font-bold">
                  {data.connectorName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-bold text-[#111827]">{data.connectorName}</p>
                  <p className="text-[11.5px] text-[#2AB5A0] flex items-center gap-1">
                    <ShieldCheck size={11} /> Verified Care Navigator
                  </p>
                </div>
                <UserRound size={16} className="text-[#C4CAD2] shrink-0" />
              </div>
            )}
          </>
        )}

        {/* ── Timeline ── */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
          style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
          <p className="px-4 py-3.5 font-bold text-[#111827] text-[14px] border-b border-[#F3F4F6]">Visit Progress</p>
          <div className="px-4 py-2" role="list" aria-live="polite" aria-label="Visit progress timeline">
            {ALL_TYPES.map((type, idx) => {
              const cp = data.checkpoints.find((c) => c.type === type);
              const done = doneCps.has(type);
              const isCurrent = !done && type === currentStep && isLive;
              const isLastRow = idx === ALL_TYPES.length - 1;
              return (
                <div key={type} className="flex gap-3.5" role="listitem">
                  {/* Rail */}
                  <div className="flex flex-col items-center">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 ${
                      done ? "bg-emerald-100" : isCurrent ? "bg-[#2AB5A0]/15 ring-4 ring-[#2AB5A0]/10" : "bg-[#F3F4F6]"
                    }`}>
                      {done
                        ? <CheckCircle2 size={14} className="text-emerald-600" />
                        : isCurrent
                        ? <span className="w-2 h-2 rounded-full bg-[#2AB5A0] animate-pulse" />
                        : <Clock size={13} className="text-[#D1D5DB]" />}
                    </div>
                    {!isLastRow && <div className={`w-px flex-1 ${done ? "bg-emerald-200" : "bg-[#F3F4F6]"}`} />}
                  </div>
                  {/* Content */}
                  <div className={`pb-4 pt-1 flex-1 min-w-0 ${isLastRow ? "pb-2" : ""}`}>
                    <p className={`text-[13px] font-semibold ${done ? "text-[#111827]" : isCurrent ? "text-[#2AB5A0]" : "text-[#B7BDC6]"}`}>
                      {CP_LABELS[type]}{isCurrent && <span className="font-normal"> · happening now</span>}
                    </p>
                    {cp && (
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                        {new Date(cp.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {cp.notes && ` · ${cp.notes}`}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Report a problem ── */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden"
          style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
          {reportState === "done" ? (
            <div className="p-4 text-center">
              <p className="text-[13px] font-bold text-emerald-700">Report received</p>
              <p className="text-[11.5px] text-[#9CA3AF] mt-0.5">Our team has been alerted and will act on it.</p>
            </div>
          ) : showReport ? (
            <div className="p-4">
              <p className="font-bold text-[#111827] text-[14px] mb-2">Report a problem</p>
              <textarea rows={3} value={reportNote} onChange={(e) => setReportNote(e.target.value)}
                placeholder="Describe the issue..."
                className="w-full px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] resize-none mb-3" />
              <div className="flex gap-2.5">
                <button onClick={() => setShowReport(false)}
                  className="flex-1 py-3 rounded-xl border border-[#E5E7EB] text-[12.5px] font-semibold text-[#374151]">Cancel</button>
                <button onClick={submitReport} disabled={!reportNote.trim() || reportState === "saving"}
                  className="flex-1 py-3 rounded-xl bg-[#1B3A4B] text-white text-[12.5px] font-bold disabled:opacity-50">
                  {reportState === "saving" ? "Sending…" : "Send Report"}
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowReport(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 text-[13px] font-semibold text-[#374151] active:bg-[#F8F9FA] transition-colors">
              <Flag size={14} className="text-[#E87722]" /> Report a problem with this visit
            </button>
          )}
        </div>

        {/* ── Emergency call ── */}
        <a href="tel:+919492062113"
          className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl bg-red-500 text-white font-bold text-[14px] shadow-[0_6px_22px_rgba(239,68,68,0.35)] active:scale-[0.99] transition-transform">
          <Phone size={15} />
          KinZo Care Emergency — +91 94920 62113
        </a>

        <p className="text-center text-[11px] text-[#9CA3AF] pb-6">
          {isCompleted
            ? "This link stays available for 48 hours after completion."
            : "This page refreshes automatically every 30 seconds."}
        </p>
      </div>
    </div>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12"
      style={{ fontFamily: "system-ui, sans-serif", background: "#F3F5F7" }}>
      {children}
    </div>
  );
}
