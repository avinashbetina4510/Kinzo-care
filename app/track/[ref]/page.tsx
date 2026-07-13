"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2, MapPin, Navigation, Phone, AlertTriangle, Loader2, Clock,
  ShieldCheck, Satellite, WifiOff, ChevronRight,
} from "lucide-react";
import { fetchWithRetry } from "@/lib/fetch-retry";

interface BookingInfo {
  ref: string;
  patientName: string;
  hospital: string;
  location?: string;
  time: string;
  status: string;
  connector?: { name: string } | null;
  otpVerifiedAt?: string | null;
  notes?: string;
  checkpoints?: { type: string; createdAt: string }[];
}

type Stage =
  | "loading"
  | "invalid_link"
  | "not_found"
  | "wrong_status"
  | "booking_details"
  | "otp"
  | "location"   // GPS permission gate — the ride cannot start without live location
  | "tracking"
  | "done";

const CHECKPOINTS = [
  { type: "PICKED_UP",         label: "Picked up patient" },
  { type: "EN_ROUTE_HOSPITAL", label: "Heading to hospital" },
  { type: "ARRIVED_HOSPITAL",  label: "Arrived at hospital" },
  { type: "VISIT_STARTED",     label: "Doctor visit started" },
  { type: "VISIT_ENDED",       label: "Doctor visit ended" },
  { type: "HEADING_HOME",      label: "Heading home" },
  { type: "PATIENT_HOME",      label: "Patient safely home" },
] as const;

const PING_EVERY_MS = 20_000;

export default function TrackPage({ params }: { params: { ref: string } }) {
  const ref          = params.ref.toUpperCase();
  const searchParams = useSearchParams();
  // Captured once on mount (lazy initializer), not re-read from the live URL —
  // see the scrub effect below, which removes ?verify= from the address bar
  // right after this so the secret token doesn't linger in browser history.
  const [connectorToken] = useState(() => searchParams.get("verify") ?? "");

  useEffect(() => {
    if (!connectorToken) return;
    window.history.replaceState(null, "", window.location.pathname);
  }, [connectorToken]);

  const [stage,      setStage]      = useState<Stage>("loading");
  const [booking,    setBooking]    = useState<BookingInfo | null>(null);
  const [otp,        setOtp]        = useState(["", "", "", "", "", ""]);
  const [otpError,   setOtpError]   = useState("");
  const [verifying,  setVerifying]  = useState(false);

  const [gpsStatus,  setGpsStatus]  = useState<"idle" | "requesting" | "active" | "denied">("idle");
  const [lastPing,   setLastPing]   = useState<{ lat: number; lng: number; at: Date } | null>(null);
  const [pingCount,  setPingCount]  = useState(0);
  const [nowTick,    setNowTick]    = useState(Date.now()); // re-render for signal age

  const [doneChecks, setDoneChecks] = useState<Record<string, { at: Date }>>({});
  const [pendingType, setPendingType] = useState<string | null>(null);
  const [cpNote,     setCpNote]     = useState("");
  const [cpSaving,   setCpSaving]   = useState(false);
  const [cpError,    setCpError]    = useState("");

  const [showEmergency, setShowEmergency] = useState(false);
  const [emergNote,   setEmergNote]   = useState("");
  const [emergSaving, setEmergSaving] = useState(false);
  const [emergSent,   setEmergSent]   = useState(false);

  const watchIdRef  = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const posRef      = useRef<GeolocationPosition | null>(null);

  // ── Load booking via connectorToken (the secret credential) ──────────────
  useEffect(() => {
    if (!connectorToken) { setStage("invalid_link"); return; }

    async function load() {
      try {
        // Retries on its own for a transient network blip or server hiccup —
        // this used to fetch exactly once, so any brief failure permanently
        // stranded the connector on an error screen with no way to recover
        // short of manually reloading, right when they need this page most.
        const res = await fetchWithRetry(`/api/booking-by-token?token=${connectorToken}`);
        if (!res) { setStage("not_found"); return; }
        if (res.status === 404 || res.status === 401) { setStage("invalid_link"); return; }
        if (!res.ok) { setStage("not_found"); return; }
        const b: BookingInfo = await res.json();
        if (b.ref !== ref) { setStage("invalid_link"); return; }

        setBooking(b);
        if (b.status === "IN_PROGRESS" && b.otpVerifiedAt) {
          if (b.checkpoints?.length) {
            const map: Record<string, { at: Date }> = {};
            for (const cp of b.checkpoints) map[cp.type] = { at: new Date(cp.createdAt) };
            setDoneChecks(map);
          }
          // Ride already started — GPS must be re-enabled before it can continue
          setStage("location");
        } else if (b.status === "CONFIRMED") {
          setStage("booking_details");
        } else if (b.status === "COMPLETED") {
          setStage("done");
        } else {
          setStage("wrong_status");
        }
      } catch {
        setStage("not_found");
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, connectorToken]);

  // Clock for the "last update Xs ago" indicator
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  // ── Live location streaming (auth: connectorToken, never the ref) ────────
  const sendPing = useCallback(async (): Promise<boolean> => {
    if (!posRef.current) return false;
    const { latitude: lat, longitude: lng, accuracy, heading, speed } = posRef.current.coords;
    try {
      const res = await fetch("/api/tracking", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: connectorToken, lat, lng, accuracy, heading, speed }),
      });
      if (res.ok) {
        setLastPing({ lat, lng, at: new Date() });
        setPingCount((n) => n + 1);
        return true;
      }
    } catch { /* offline — watchdog on the server covers prolonged loss */ }
    return false;
  }, [connectorToken]);

  const startStreaming = useCallback(() => {
    if (intervalRef.current) return; // already streaming
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => { posRef.current = pos; setGpsStatus("active"); },
      () => setGpsStatus("denied"),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 }
    );
    intervalRef.current = setInterval(sendPing, PING_EVERY_MS);
  }, [sendPing]);

  // The gate: ride unlocks only after the first real position + successful ping
  const enableLocation = useCallback(() => {
    if (!navigator.geolocation) { setGpsStatus("denied"); return; }
    setGpsStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        posRef.current = pos;
        setGpsStatus("active");
        await sendPing();
        startStreaming();
        setStage("tracking");
      },
      () => setGpsStatus("denied"),
      { enableHighAccuracy: true, timeout: 30000 }
    );
  }, [sendPing, startStreaming]);

  useEffect(() => () => {
    if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  // ── OTP ────────────────────────────────────────────────────────────────────
  async function verifyOtp() {
    const code = otp.join("");
    if (code.length < 6) { setOtpError("Enter the 6-digit OTP"); return; }
    setVerifying(true);
    setOtpError("");
    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: connectorToken, otp: code }),
      });
      if (res.ok) {
        setStage("location"); // next gate: live location before the ride starts
      } else {
        const err = await res.json();
        setOtpError(err.error ?? "Invalid OTP. Please try again.");
        setOtp(["", "", "", "", "", ""]);
        (document.getElementById("otp-0") as HTMLInputElement)?.focus();
      }
    } catch {
      setOtpError("Network error. Please try again.");
    }
    setVerifying(false);
  }

  function handleOtpKey(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    if (val.length > 1) {
      // Paste support: distribute digits
      const digits = val.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      digits.forEach((d, j) => { next[j] = d; });
      setOtp(next);
      (document.getElementById(`otp-${Math.min(digits.length, 5)}`) as HTMLInputElement)?.focus();
      return;
    }
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) (document.getElementById(`otp-${i + 1}`) as HTMLInputElement)?.focus();
  }

  // ── Checkpoints ────────────────────────────────────────────────────────────
  const signalAgeSec = lastPing ? Math.floor((nowTick - lastPing.at.getTime()) / 1000) : null;
  const signalStale  = gpsStatus !== "active" || signalAgeSec === null || signalAgeSec > 90;

  async function submitCheckpoint() {
    if (!pendingType || cpSaving) return;
    setCpSaving(true);
    setCpError("");
    await sendPing(); // freshen the location just before the checkpoint
    const pos = posRef.current?.coords;
    try {
      const res = await fetch("/api/checkpoints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: connectorToken,
          type:  pendingType,
          notes: cpNote || undefined,
          lat:   pos?.latitude,
          lng:   pos?.longitude,
        }),
      });
      if (res.ok) {
        setDoneChecks((prev) => ({ ...prev, [pendingType]: { at: new Date() } }));
        if (pendingType === "PATIENT_HOME") setStage("done");
        setPendingType(null);
        setCpNote("");
      } else if (res.status === 428) {
        setCpError("Live location is required. Keep GPS on to continue the ride.");
      } else {
        const err = await res.json().catch(() => ({}));
        setCpError(err.error ?? "Could not save. Try again.");
      }
    } catch {
      setCpError("Network error. Try again.");
    }
    setCpSaving(false);
  }

  // ── Emergency ──────────────────────────────────────────────────────────────
  async function submitEmergency() {
    if (!emergNote.trim() || emergSaving) return;
    setEmergSaving(true);
    const pos = posRef.current?.coords;
    try {
      await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: connectorToken,
          type:  "EMERGENCY",
          notes: emergNote.trim(),
          lat:   pos?.latitude,
          lng:   pos?.longitude,
        }),
      });
      setEmergSent(true);
      setEmergNote("");
      setTimeout(() => { setShowEmergency(false); setEmergSent(false); }, 2200);
    } catch { /* ignore */ }
    setEmergSaving(false);
  }

  const doneCount = Object.keys(doneChecks).length;
  const progressPct = Math.round((doneCount / CHECKPOINTS.length) * 100);
  const stepIndex = stage === "booking_details" || stage === "otp" ? 0 : stage === "location" ? 1 : 2;

  // ── Terminal screens ───────────────────────────────────────────────────────
  if (stage === "loading") return (
    <Screen><Loader2 size={36} className="animate-spin text-[#2AB5A0] mb-4" /><p className="text-[#6B7280] text-sm">Loading booking…</p></Screen>
  );
  if (stage === "invalid_link") return (
    <Screen>
      <IconBubble tone="red"><AlertTriangle size={26} className="text-red-500" /></IconBubble>
      <p className="font-bold text-[#111827] text-lg mb-2">Invalid link</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs">This link is invalid or has expired. Use the link sent to your WhatsApp.</p>
      <SupportLink />
    </Screen>
  );
  if (stage === "not_found") return (
    <Screen>
      <IconBubble tone="red"><AlertTriangle size={26} className="text-red-500" /></IconBubble>
      <p className="font-bold text-[#111827] text-lg mb-2">Booking not found</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs">Check the link sent to you by KinZo Care.</p>
      <SupportLink />
    </Screen>
  );
  if (stage === "wrong_status") return (
    <Screen>
      <IconBubble tone="amber"><Clock size={26} className="text-amber-500" /></IconBubble>
      <p className="font-bold text-[#111827] text-lg mb-2">Not ready yet</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs">This booking is not yet confirmed. Please wait for confirmation or contact KinZo Care.</p>
      <SupportLink />
    </Screen>
  );
  if (stage === "done") return (
    <Screen>
      <IconBubble tone="green"><CheckCircle2 size={30} className="text-emerald-500" /></IconBubble>
      <p className="font-bold text-[#111827] text-xl mb-1">Visit Completed</p>
      <p className="text-[#6B7280] text-sm text-center max-w-xs mb-6">
        Patient is safely home. Thank you, {booking?.connector?.name ?? "Care Navigator"}. Great work today.
      </p>
      <div className="w-full max-w-xs bg-white rounded-2xl border border-[#E5E7EB] p-4 text-left" style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.06)" }}>
        <Row k="Booking" v={ref} mono />
        <Row k="Patient" v={booking?.patientName ?? "—"} />
        <Row k="Hospital" v={booking?.hospital ?? "—"} last />
      </div>
    </Screen>
  );

  // ── Main flow ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#F3F5F7] flex flex-col" style={{ fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div className="bg-[#1B3A4B] text-white px-5 pt-9 pb-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#2AB5A0]/15" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <p className="text-white/50 text-[11px] font-semibold uppercase tracking-[0.14em]">KinZo Care · Connector</p>
            <span className="text-[10.5px] font-mono bg-white/10 border border-white/10 px-2 py-0.5 rounded-md">{ref}</span>
          </div>
          <p className="font-bold text-[21px] leading-snug mt-2">{booking?.patientName}</p>
          <p className="text-white/70 text-[13px] mt-0.5 flex items-center gap-1.5">
            <MapPin size={11} className="shrink-0" />{booking?.hospital}
          </p>
          <div className="flex items-center gap-3 mt-1">
            {booking?.location && <span className="text-white/45 text-[11px]">{booking.location}</span>}
            <span className="text-white/45 text-[11px] flex items-center gap-1"><Clock size={10} />{booking?.time}</span>
          </div>
        </div>

        {/* Stepper */}
        <div className="relative flex items-center gap-2 mt-5">
          {["Verify OTP", "Live Location", "Ride"].map((label, i) => (
            <div key={label} className="flex items-center gap-2 flex-1 min-w-0">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                i < stepIndex ? "bg-[#2AB5A0] text-white" :
                i === stepIndex ? "bg-white text-[#1B3A4B]" : "bg-white/15 text-white/50"
              }`}>
                {i < stepIndex ? <CheckCircle2 size={12} /> : i + 1}
              </div>
              <span className={`text-[10.5px] font-semibold truncate ${i === stepIndex ? "text-white" : "text-white/45"}`}>{label}</span>
              {i < 2 && <div className={`h-px flex-1 ${i < stepIndex ? "bg-[#2AB5A0]" : "bg-white/15"}`} />}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 px-4 py-5 pb-28">
        {/* ── STEP: booking details ── */}
        {stage === "booking_details" && (
          <div className="space-y-4">
            <Card>
              <p className="font-bold text-[#111827] text-[15px] mb-4">Visit Details</p>
              <Row k="Patient"  v={booking?.patientName ?? "—"} />
              <Row k="Hospital" v={booking?.hospital ?? "—"} />
              <Row k="Time"     v={booking?.time ?? "—"} last={!booking?.notes} />
              {booking?.notes && (
                <div className="pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-1.5">Notes</p>
                  <p className="text-[12.5px] text-[#374151] bg-[#F8F9FA] rounded-xl p-3">{booking.notes}</p>
                </div>
              )}
            </Card>
            <Card tone="teal">
              <div className="flex gap-3">
                <ShieldCheck size={18} className="text-[#2AB5A0] shrink-0 mt-0.5" />
                <p className="text-[12px] text-[#166E65] leading-relaxed">
                  When you are with the patient, verify their OTP to start the ride.
                  Live location stays on for the family during the entire visit.
                </p>
              </div>
            </Card>
            <button onClick={() => setStage("otp")}
              className="w-full py-4 rounded-2xl bg-[#2AB5A0] text-white font-bold text-[15px] flex items-center justify-center gap-2 active:scale-[0.99] transition-transform shadow-[0_6px_20px_rgba(42,181,160,0.35)]">
              Start Verification <ChevronRight size={17} />
            </button>
          </div>
        )}

        {/* ── STEP 1: OTP ── */}
        {stage === "otp" && (
          <div className="space-y-4">
            <Card center>
              <div className="w-14 h-14 rounded-2xl bg-[#2AB5A0]/10 flex items-center justify-center mx-auto mb-4">
                <ShieldCheck size={26} className="text-[#2AB5A0]" />
              </div>
              <h2 className="font-bold text-[#111827] text-lg mb-1">Enter Patient OTP</h2>
              <p className="text-[#6B7280] text-[13px] mb-6">
                Ask the patient for the <span className="font-semibold text-[#374151]">6-digit code</span> they received on WhatsApp.
              </p>
              <div className="flex gap-2 justify-center mb-4">
                {otp.map((d, i) => (
                  <input key={i} id={`otp-${i}`} type="tel" inputMode="numeric" autoComplete="one-time-code"
                    value={d}
                    onChange={(e) => handleOtpKey(i, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Backspace" && !otp[i] && i > 0)
                        (document.getElementById(`otp-${i - 1}`) as HTMLInputElement)?.focus();
                    }}
                    className="w-11 h-[54px] text-center text-xl font-bold rounded-xl border-2 border-[#E5E7EB] focus:border-[#2AB5A0] focus:outline-none transition-colors bg-[#F8F9FA]" />
                ))}
              </div>
              {otpError && (
                <div className="flex items-center justify-center gap-1.5 mb-4">
                  <AlertTriangle size={12} className="text-red-500" />
                  <p className="text-red-500 text-[12.5px]">{otpError}</p>
                </div>
              )}
              <button onClick={verifyOtp} disabled={verifying || otp.join("").length < 6}
                className="w-full py-3.5 rounded-xl bg-[#2AB5A0] text-white font-bold text-[15px] disabled:opacity-40 transition-opacity flex items-center justify-center gap-2">
                {verifying ? <><Loader2 size={16} className="animate-spin" /> Verifying…</> : "Verify & Continue"}
              </button>
            </Card>
            <p className="text-center text-[12px] text-[#9CA3AF]">
              OTP not matching? <a href="tel:+919492062113" className="text-[#2AB5A0] font-semibold">Call KinZo Care</a>
            </p>
          </div>
        )}

        {/* ── STEP 2: live location gate ── */}
        {stage === "location" && (
          <div className="space-y-4">
            <Card center>
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                gpsStatus === "denied" ? "bg-red-50" : "bg-[#2AB5A0]/10"
              }`}>
                {gpsStatus === "denied"
                  ? <WifiOff size={26} className="text-red-500" />
                  : <Satellite size={26} className="text-[#2AB5A0]" />}
              </div>
              <h2 className="font-bold text-[#111827] text-lg mb-1">
                {gpsStatus === "denied" ? "Location access needed" : "Turn on live location"}
              </h2>
              <p className="text-[#6B7280] text-[13px] leading-relaxed mb-6">
                {gpsStatus === "denied"
                  ? "The ride cannot start without live location. Open your browser settings, allow location for this site, then try again."
                  : "The ride starts only with live location on. The family follows the journey in real time, and our team is auto-alerted if the signal drops."}
              </p>
              <button onClick={enableLocation} disabled={gpsStatus === "requesting"}
                className="w-full py-4 rounded-2xl bg-[#2AB5A0] text-white font-bold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60 shadow-[0_6px_20px_rgba(42,181,160,0.35)]">
                {gpsStatus === "requesting"
                  ? <><Loader2 size={16} className="animate-spin" /> Getting your location…</>
                  : <><Navigation size={16} /> {gpsStatus === "denied" ? "Try Again" : "Enable Live Location"}</>}
              </button>
            </Card>
            <Card tone="plain">
              <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                <span className="font-semibold text-[#6B7280]">Safety rule:</span> checkpoints stay locked
                unless a live location was received in the last 5 minutes. If the signal is lost mid-ride,
                KinZo Care and the family are notified automatically.
              </p>
            </Card>
          </div>
        )}

        {/* ── STEP 3: ride ── */}
        {stage === "tracking" && (
          <div className="space-y-4">
            {/* Signal card */}
            <div className={`rounded-2xl border p-4 transition-colors ${
              !signalStale ? "bg-emerald-50 border-emerald-200" :
              gpsStatus === "denied" ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"
            }`}>
              <div className="flex items-center gap-3">
                {!signalStale ? (
                  <>
                    <span className="relative flex w-3 h-3 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex w-3 h-3 rounded-full bg-emerald-500" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-emerald-700 text-[13.5px]">Live Location Active</p>
                      {lastPing && (
                        <p className="text-emerald-600 text-[11px]">
                          {lastPing.lat.toFixed(5)}, {lastPing.lng.toFixed(5)} · {pingCount} update{pingCount !== 1 ? "s" : ""} · {signalAgeSec}s ago
                        </p>
                      )}
                    </div>
                    <Satellite size={16} className="text-emerald-500 shrink-0" />
                  </>
                ) : gpsStatus === "denied" ? (
                  <>
                    <WifiOff size={16} className="text-red-500 shrink-0" />
                    <div className="flex-1">
                      <p className="font-bold text-red-700 text-[13.5px]">Location Access Lost</p>
                      <p className="text-red-600 text-[11.5px]">Re-enable location to continue. The team has been alerted.</p>
                    </div>
                    <button onClick={enableLocation} className="text-[11px] font-bold text-red-600 underline shrink-0">Retry</button>
                  </>
                ) : (
                  <>
                    <Loader2 size={15} className="animate-spin text-amber-600 shrink-0" />
                    <div className="flex-1">
                      <p className="font-bold text-amber-700 text-[13.5px]">Reconnecting GPS…</p>
                      <p className="text-amber-600 text-[11.5px]">Keep this page open. Signal will resume automatically.</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Ride progress */}
            <Card noPad>
              <div className="px-4 pt-4 pb-3 border-b border-[#F3F4F6]">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-[#111827] text-[14px]">Ride Checkpoints</p>
                  <span className="text-[11px] font-semibold text-[#2AB5A0]">{doneCount}/{CHECKPOINTS.length}</span>
                </div>
                <div className="h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                  <div className="h-full bg-[#2AB5A0] rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
              <div className="divide-y divide-[#F9FAFB]">
                {CHECKPOINTS.map(({ type, label }, idx) => {
                  const done = !!doneChecks[type];
                  const isNext = !done && CHECKPOINTS.slice(0, idx).every((c) => !!doneChecks[c.type]);
                  const isLast = type === "PATIENT_HOME";
                  return (
                    <button key={type} onClick={() => { if (!done && isNext) { setPendingType(type); setCpNote(""); setCpError(""); } }}
                      disabled={done || !isNext}
                      className={`w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition-colors ${
                        done ? "bg-emerald-50/60" :
                        isNext ? (isLast ? "active:bg-red-50" : "active:bg-[#F3F4F6]") : "opacity-45"
                      }`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${
                        done ? "bg-emerald-100 text-emerald-600" :
                        isNext ? (isLast ? "bg-red-100 text-red-500" : "bg-[#2AB5A0]/10 text-[#2AB5A0]") : "bg-[#F3F4F6] text-[#C4CAD2]"
                      }`}>
                        {done ? <CheckCircle2 size={15} /> : idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-[13.5px] font-semibold ${done ? "text-[#111827]" : isNext ? "text-[#111827]" : "text-[#9CA3AF]"}`}>{label}</p>
                        {done && (
                          <p className="text-[10.5px] text-emerald-600">
                            {doneChecks[type].at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        )}
                        {isNext && !done && <p className="text-[10.5px] text-[#9CA3AF]">Tap when done</p>}
                      </div>
                      {isNext && !done && <ChevronRight size={15} className="text-[#C4CAD2] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </Card>

            <p className="text-center text-[11px] text-[#9CA3AF] px-4">
              Keep this page open during the ride. The family sees each checkpoint live.
            </p>
          </div>
        )}
      </div>

      {/* Bottom emergency bar (ride only) */}
      {stage === "tracking" && (
        <div className="fixed bottom-0 inset-x-0 p-4 bg-gradient-to-t from-[#F3F5F7] via-[#F3F5F7]/95 to-transparent">
          <button onClick={() => { setShowEmergency(true); setEmergSent(false); }}
            className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-red-500 text-white font-bold text-[14px] shadow-[0_6px_22px_rgba(239,68,68,0.4)] active:scale-[0.99] transition-transform">
            <AlertTriangle size={16} /> Emergency
          </button>
        </div>
      )}

      {/* Checkpoint confirm sheet */}
      {pendingType && (
        <Sheet onClose={() => setPendingType(null)}>
          <p className="font-bold text-[#111827] text-[15px] mb-1">
            {CHECKPOINTS.find((c) => c.type === pendingType)?.label}
          </p>
          <p className="text-[#6B7280] text-[12.5px] mb-4">
            {pendingType === "PATIENT_HOME"
              ? "This completes the ride and notifies the family. Confirm only when the patient is safely home."
              : "The family is notified instantly."}
          </p>
          <textarea rows={2} value={cpNote} onChange={(e) => setCpNote(e.target.value)}
            placeholder="Add a note (optional)"
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[13px] focus:outline-none focus:border-[#2AB5A0] resize-none mb-3" />
          {cpError && <p className="text-red-500 text-[12px] mb-3 flex items-center gap-1.5"><AlertTriangle size={12} />{cpError}</p>}
          <div className="flex gap-2.5">
            <button onClick={() => setPendingType(null)}
              className="flex-1 py-3 rounded-xl border border-[#E5E7EB] text-[13px] font-semibold text-[#374151]">Cancel</button>
            <button onClick={submitCheckpoint} disabled={cpSaving}
              className={`flex-1 py-3 rounded-xl text-white text-[13px] font-bold disabled:opacity-60 ${
                pendingType === "PATIENT_HOME" ? "bg-red-500" : "bg-[#2AB5A0]"
              }`}>
              {cpSaving ? "Saving…" : "Confirm"}
            </button>
          </div>
        </Sheet>
      )}

      {/* Emergency sheet */}
      {showEmergency && (
        <Sheet onClose={() => !emergSaving && setShowEmergency(false)}>
          {emergSent ? (
            <div className="text-center py-4">
              <CheckCircle2 size={34} className="text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-[#111827] text-[15px]">Alert sent</p>
              <p className="text-[#6B7280] text-[12.5px] mt-1">KinZo Care has been notified with your location.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle size={16} className="text-red-500" />
                <p className="font-bold text-[#111827] text-[15px]">Report Emergency</p>
              </div>
              <p className="text-[#6B7280] text-[12.5px] mb-4">
                Your current location is attached automatically. For life-threatening situations, call 108 first.
              </p>
              <textarea rows={3} value={emergNote} onChange={(e) => setEmergNote(e.target.value)}
                placeholder="What is happening?"
                className="w-full px-3 py-2.5 rounded-xl border border-red-200 text-[13px] focus:outline-none focus:border-red-400 resize-none mb-3" />
              <div className="flex gap-2.5">
                <button onClick={() => setShowEmergency(false)}
                  className="flex-1 py-3 rounded-xl border border-[#E5E7EB] text-[13px] font-semibold text-[#374151]">Cancel</button>
                <button onClick={submitEmergency} disabled={!emergNote.trim() || emergSaving}
                  className="flex-1 py-3 rounded-xl bg-red-500 text-white text-[13px] font-bold disabled:opacity-50">
                  {emergSaving ? "Sending…" : "Send Alert"}
                </button>
              </div>
              <a href="tel:+919492062113" className="flex items-center justify-center gap-1.5 mt-3 text-[12.5px] font-semibold text-red-500">
                <Phone size={12} /> Or call KinZo Care now
              </a>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

// ─── Small building blocks ────────────────────────────────────────────────────
function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12"
      style={{ fontFamily: "system-ui, sans-serif", background: "#F3F5F7" }}>
      {children}
    </div>
  );
}

function IconBubble({ tone, children }: { tone: "red" | "amber" | "green"; children: React.ReactNode }) {
  const bg = tone === "red" ? "bg-red-50" : tone === "amber" ? "bg-amber-50" : "bg-emerald-50";
  return <div className={`w-16 h-16 rounded-2xl ${bg} flex items-center justify-center mb-4`}>{children}</div>;
}

function SupportLink() {
  return (
    <a href="tel:+919492062113" className="mt-6 flex items-center gap-1.5 text-[#2AB5A0] text-sm font-semibold">
      <Phone size={13} /> Call KinZo Care support
    </a>
  );
}

function Card({ children, center, tone, noPad }: {
  children: React.ReactNode; center?: boolean; tone?: "teal" | "plain"; noPad?: boolean;
}) {
  const base = tone === "teal"
    ? "bg-[#2AB5A0]/10 border-[#2AB5A0]/25"
    : "bg-white border-[#E5E7EB]";
  return (
    <div className={`rounded-2xl border ${base} ${noPad ? "" : "p-5"} ${center ? "text-center" : ""}`}
      style={tone ? undefined : { boxShadow: "0 1px 8px rgba(0,0,0,0.05)" }}>
      {children}
    </div>
  );
}

function Row({ k, v, mono, last }: { k: string; v: string; mono?: boolean; last?: boolean }) {
  return (
    <div className={`flex justify-between items-baseline py-2 ${last ? "" : "border-b border-[#F3F4F6]"}`}>
      <span className="text-[11.5px] text-[#9CA3AF]">{k}</span>
      <span className={`text-[13px] font-semibold text-[#111827] text-right max-w-[62%] ${mono ? "font-mono" : ""}`}>{v}</span>
    </div>
  );
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-md bg-white rounded-t-3xl p-5 pb-7"
        style={{ boxShadow: "0 -8px 40px rgba(0,0,0,0.18)" }}>
        <div className="w-10 h-1 rounded-full bg-[#E5E7EB] mx-auto mb-4" />
        {children}
      </div>
    </div>
  );
}
