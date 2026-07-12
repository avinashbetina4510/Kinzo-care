"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Phone, Navigation, AlertTriangle, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import type { Booking, Connector, Checkpoint, ConnectorStatus } from "@/lib/admin-types";

const CP_LABELS: Record<string, string> = {
  PICKED_UP: "Picked up", EN_ROUTE_HOSPITAL: "En route hospital",
  ARRIVED_HOSPITAL: "Arrived hospital", VISIT_STARTED: "Visit started",
  VISIT_ENDED: "Visit ended", HEADING_HOME: "Heading home", PATIENT_HOME: "Patient home",
};

export function EmergencyVisitCard({ visit, connectors, location, checkpoints, onLog, onStatusChange }: {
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
    `🚨 EMERGENCY — KinZo ${visit.ref}\nPatient: ${visit.patientName}\nHospital: ${visit.hospital}\nPlease respond immediately!`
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
              {submitting ? "Logging…" : "🚨 Confirm Emergency"}
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}
