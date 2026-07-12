"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import {
  CalendarCheck, Loader2, LogOut, MapPin, Star, ChevronRight, ShieldCheck, Clock, User,
} from "lucide-react";

interface MyBooking {
  id: string; ref: string; patientName: string; hospital: string; location?: string | null;
  date: string; time: string; status: string; createdAt: string; completedAt?: string | null;
  connector?: { name: string } | null;
  feedback: { rating: number }[];
}

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  PENDING:     { label: "Pending",     cls: "bg-amber-50 text-amber-700 border-amber-200" },
  CONFIRMED:   { label: "Confirmed",   cls: "bg-blue-50 text-blue-700 border-blue-200" },
  IN_PROGRESS: { label: "In Progress", cls: "bg-violet-50 text-violet-700 border-violet-200" },
  COMPLETED:   { label: "Completed",   cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  CANCELLED:   { label: "Cancelled",   cls: "bg-red-50 text-red-600 border-red-200" },
};

export default function AccountPage() {
  const { data: session, status } = useSession();
  const [bookings, setBookings] = useState<MyBooking[]>([]);
  const [loading, setLoading]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/me/bookings");
      if (res.ok) {
        const data = await res.json();
        setBookings(Array.isArray(data) ? data : []);
      }
    } catch { /* network */ }
    setLoading(false);
  }, []);

  useEffect(() => { if (status === "authenticated") load(); }, [status, load]);

  // ── Loading session ──
  if (status === "loading") {
    return (
      <div className="min-h-[60vh] bg-[#F8F9FA] flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#2AB5A0]" />
      </div>
    );
  }

  // ── Signed out: Google sign-in ──
  if (status === "unauthenticated") {
    return (
      <section className="min-h-[70vh] bg-[#F8F9FA] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5E7EB] p-8 text-center"
          style={{ boxShadow: "0 4px 24px rgba(27,58,75,0.08)" }}>
          <div className="w-16 h-16 rounded-full bg-[#2AB5A0]/10 flex items-center justify-center mx-auto mb-5">
            <User size={28} className="text-[#2AB5A0]" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1B3A4B] mb-2">Your KinZo Care Account</h1>
          <p className="text-[#6B7280] text-sm mb-7">
            Sign in to see your booking history and unlock upcoming member features like care packages.
          </p>
          <button onClick={() => signIn("google", { callbackUrl: "/account" })}
            className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl border border-[#E5E7EB] bg-white text-[#374151] font-semibold text-sm hover:border-[#2AB5A0] hover:shadow-md transition-all">
            <GoogleIcon /> Continue with Google
          </button>
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[#F3F4F6]" />
            <span className="text-[11px] text-[#9CA3AF] uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-[#F3F4F6]" />
          </div>
          <Link href="/book"
            className="block w-full py-3.5 rounded-xl bg-[#E87722] text-white font-bold text-sm hover:bg-[#d06a1a] transition-colors">
            Book as guest, no account needed
          </Link>
          <p className="text-[11px] text-[#9CA3AF] mt-5 flex items-center justify-center gap-1.5">
            <ShieldCheck size={12} className="text-[#2AB5A0]" />
            We store only your name, email, and bookings. Nothing else.
          </p>
        </div>
      </section>
    );
  }

  // ── Signed in: profile + booking history ──
  const completed = bookings.filter((b) => b.status === "COMPLETED").length;
  const upcoming = bookings.filter((b) => ["PENDING", "CONFIRMED"].includes(b.status)).length;

  return (
    <section className="bg-[#F8F9FA] min-h-[70vh] px-5 py-12 sm:py-16">
      <div className="max-w-3xl mx-auto">
        {/* Profile header */}
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-7 mb-6 flex flex-wrap items-center gap-4"
          style={{ boxShadow: "0 4px 24px rgba(27,58,75,0.06)" }}>
          {session?.user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={session.user.image} alt="" className="w-14 h-14 rounded-full border-2 border-[#2AB5A0]/30" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#1B3A4B] text-white flex items-center justify-center font-bold text-lg">
              {(session?.user?.name ?? "K").charAt(0)}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-xl font-bold text-[#1B3A4B] truncate">{session?.user?.name}</h1>
            <p className="text-[#6B7280] text-[13px] truncate">{session?.user?.email}</p>
          </div>
          <div className="flex gap-2">
            <Link href="/book"
              className="px-4 py-2.5 rounded-xl bg-[#E87722] text-white text-[13px] font-bold hover:bg-[#d06a1a] transition-colors">
              New Booking
            </Link>
            <button onClick={() => signOut({ callbackUrl: "/" })}
              className="px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[#6B7280] hover:text-red-500 hover:border-red-200 transition-colors"
              aria-label="Sign out">
              <LogOut size={15} />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Total Visits", value: bookings.length,  icon: CalendarCheck, color: "#2AB5A0" },
            { label: "Completed",    value: completed,          icon: ShieldCheck,   color: "#059669" },
            { label: "Upcoming",     value: upcoming,           icon: Clock,         color: "#D97706" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-[#E5E7EB] p-4 text-center"
              style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
              <s.icon size={16} className="mx-auto mb-1.5" style={{ color: s.color }} />
              <p className="text-xl font-bold text-[#111827]">{s.value}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Bookings */}
        <div className="bg-white rounded-3xl border border-[#E5E7EB] overflow-hidden"
          style={{ boxShadow: "0 4px 24px rgba(27,58,75,0.06)" }}>
          <div className="px-6 py-4 border-b border-[#F3F4F6] flex items-center justify-between">
            <h2 className="font-bold text-[#111827] text-sm">My Bookings</h2>
            {loading && <Loader2 size={13} className="animate-spin text-[#2AB5A0]" />}
          </div>

          {bookings.length === 0 && !loading ? (
            <div className="py-14 text-center px-6">
              <CalendarCheck size={32} className="mx-auto text-[#E5E7EB] mb-3" />
              <p className="text-[#6B7280] text-sm mb-1">No bookings on this account yet</p>
              <p className="text-[#9CA3AF] text-[12px] mb-5">
                Bookings made while signed in appear here automatically.
              </p>
              <Link href="/book"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#E87722] text-white text-[13px] font-bold hover:bg-[#d06a1a] transition-colors">
                Book your first visit
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#F9FAFB]">
              {bookings.map((b) => {
                const st = STATUS_STYLE[b.status] ?? STATUS_STYLE.PENDING;
                const rating = b.feedback[0]?.rating;
                return (
                  <div key={b.id} className="px-6 py-4 hover:bg-[#F9FAFB] transition-colors">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-[12px] text-[#6B7280]">{b.ref}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                      {rating && (
                        <span className="flex items-center gap-0.5 text-[11px] text-amber-500 font-semibold">
                          <Star size={11} fill="currentColor" /> {rating}/5
                        </span>
                      )}
                      <span className="ml-auto text-[11px] text-[#9CA3AF]">
                        {new Date(b.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · {b.time}
                      </span>
                    </div>
                    <p className="text-[14px] font-semibold text-[#111827] mt-1.5">{b.patientName}</p>
                    <p className="text-[12px] text-[#6B7280] flex items-center gap-1">
                      <MapPin size={10} className="shrink-0" /> {b.hospital}
                      {b.connector?.name && <span className="text-[#2AB5A0]"> · with {b.connector.name}</span>}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-center text-[12px] text-[#9CA3AF] mt-6">
          Member packages and priority booking are coming soon.
          Questions? <a href="tel:+919492062113" className="text-[#2AB5A0] font-semibold">+91 94920 62113</a>
        </p>
      </div>
    </section>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.96 10.96 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
    </svg>
  );
}
