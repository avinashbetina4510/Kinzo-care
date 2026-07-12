"use client";

import { useState, useEffect } from "react";
import { RefreshCw, Star } from "lucide-react";
import { Modal } from "@/components/admin/ui/Modal";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { fmtDate, relativeTime } from "@/lib/format";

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

export function CustomerModal({ query, onClose }: {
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
