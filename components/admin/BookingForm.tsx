"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { STATUS_CONFIG } from "@/lib/constants";
import { Modal } from "@/components/admin/ui/Modal";
import type { Booking, Connector } from "@/lib/admin-types";

export function BookingForm({ booking, connectors, onClose, onSaved }: {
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
