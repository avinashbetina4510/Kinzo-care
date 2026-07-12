"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Modal } from "@/components/admin/ui/Modal";
import type { Connector } from "@/lib/admin-types";

export function ConnectorForm({ connector, onClose, onSaved }: {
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
