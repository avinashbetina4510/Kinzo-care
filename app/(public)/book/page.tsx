"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signIn } from "next-auth/react";
import {
  CalendarCheck, CheckCircle2, Loader2, AlertCircle, Phone, ShieldCheck, MessageCircle,
} from "lucide-react";

const TIME_SLOTS = [
  "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM",
];

const COUNTRY_CODES = [
  { code: "+91",  label: "+91 India" },
  { code: "+1",   label: "+1 US/Canada" },
  { code: "+44",  label: "+44 UK" },
  { code: "+61",  label: "+61 Australia" },
  { code: "+971", label: "+971 UAE" },
  { code: "+65",  label: "+65 Singapore" },
  { code: "+60",  label: "+60 Malaysia" },
];

const CITY_LIST = ["Hyderabad", "Bengaluru", "Chennai", "Mumbai", "Delhi / NCR", "Pune"];

const HOSPITALS_BY_CITY: Record<string, string[]> = {
  "Hyderabad": [
    "AIG Hospitals, Gachibowli",
    "Apollo Hospitals, Jubilee Hills",
    "Apollo Hospitals, Secunderabad",
    "Aware Global Hospital, LB Nagar",
    "Basavatarakam Indo-American Cancer Hospital, Banjara Hills",
    "Care Hospitals, Banjara Hills",
    "Care Hospitals, Hitech City",
    "Care Hospitals, Malakpet",
    "Care Hospitals, Nampally",
    "Citizens Hospital, Srinagar Colony",
    "Continental Hospitals, Gachibowli",
    "Gandhi Hospital, Musheerabad",
    "Gleneagles Global Hospitals, Lakdi Ka Pul",
    "KIMS Hospital, Secunderabad",
    "LVPEI (L V Prasad Eye Institute), Banjara Hills",
    "MaxCure Hospitals, Madhapur",
    "Medicover Hospitals, Hitech City",
    "Medicover Hospitals, Madhapur",
    "MNJ Institute of Oncology, Red Hills",
    "Narayana Health, Hyderabad",
    "NIMS (Nizam's Institute of Medical Sciences), Punjagutta",
    "Osmania General Hospital, Afzalgunj",
    "Rainbow Children's Hospital, Banjara Hills",
    "Rainbow Children's Hospital, Secunderabad",
    "Star Hospitals, Banjara Hills",
    "Star Hospitals, Himayatnagar",
    "Sunshine Hospitals, Begumpet",
    "Sunshine Hospitals, Raj Bhavan Road",
    "Yashoda Hospitals, Malakpet",
    "Yashoda Hospitals, Secunderabad",
    "Yashoda Hospitals, Somajiguda",
  ],
  "Bengaluru": [
    "Apollo Hospitals, Bannerghatta Road",
    "Bowring and Lady Curzon Hospital",
    "Columbia Asia Hospital, Whitefield",
    "Columbia Asia Hospital, Yeshwanthpur",
    "Fortis Hospital, Bannerghatta Road",
    "Fortis Hospital, Cunningham Road",
    "Manipal Hospital, Hebbal",
    "Manipal Hospital, Old Airport Road",
    "Manipal Hospital, Whitefield",
    "Mazumdar Shaw Medical Center, Bommasandra",
    "Narayana Health City, Bommasandra",
    "NIMHANS, Hosur Road",
    "Sakra World Hospital, Devarabeesanahalli",
    "St. John's Medical College Hospital, Koramangala",
    "Victoria Hospital, Kalasipalya",
  ],
  "Chennai": [
    "Apollo Hospitals, Greams Road",
    "Apollo Hospitals, Teynampet",
    "Fortis Malar Hospital, Adyar",
    "Global Hospitals, Perumbakkam",
    "Government General Hospital, Park Town",
    "Kauvery Hospital, Alwarpet",
    "Kauvery Hospital, Anna Nagar",
    "Madras Medical College Hospital, Park Town",
    "MGM Healthcare, Nelson Manickam Road",
    "MIOT International, Manapakkam",
    "Sri Ramachandra Medical Centre, Porur",
    "Vijaya Hospital, Vadapalani",
  ],
  "Mumbai": [
    "Bombay Hospital, Marine Lines",
    "Breach Candy Hospital, Breach Candy",
    "Fortis Hospital, Mulund",
    "Hinduja Hospital, Mahim",
    "Jaslok Hospital, Pedder Road",
    "KEM Hospital, Parel",
    "Kokilaben Dhirubhai Ambani Hospital, Andheri",
    "Lilavati Hospital, Bandra",
    "Nanavati Hospital, Vile Parle",
    "Tata Memorial Hospital, Parel",
    "Wockhardt Hospital, Mumbai Central",
  ],
  "Delhi / NCR": [
    "AIIMS, Ansari Nagar",
    "Apollo Hospitals, Sarita Vihar",
    "BLK Super Speciality Hospital, Pusa Road",
    "Fortis Hospital, Vasant Kunj",
    "Fortis Memorial Research Institute, Gurugram",
    "Indraprastha Apollo Hospitals, Sarita Vihar",
    "Max Super Speciality Hospital, Saket",
    "Medanta - The Medicity, Gurugram",
    "RML Hospital, Connaught Place",
    "Safdarjung Hospital, Aiims Area",
    "Sir Ganga Ram Hospital, Rajinder Nagar",
  ],
  "Pune": [
    "Aditya Birla Memorial Hospital, Chinchwad",
    "Deenanath Mangeshkar Hospital, Erandwane",
    "Jehangir Hospital, Sassoon Road",
    "KEM Hospital, Rasta Peth",
    "Ruby Hall Clinic, Sassoon Road",
    "Sahyadri Hospital, Deccan Gymkhana",
    "Sahyadri Hospital, Kothrud",
  ],
};

type FormState = "idle" | "loading" | "success" | "error";

export default function BookPage() {
  const [form, setForm] = useState({
    patientName: "",
    patientPhone: "", patientPhoneCode: "+91",
    familyPhone: "",  familyPhoneCode: "+91",
    city: "", hospital: "", hospitalOther: "",
    location: "", date: "", time: "", notes: "",
  });
  const [state, setState]   = useState<FormState>("idle");
  const [error, setError]   = useState("");
  const [bookedRef, setRef] = useState("");

  const { data: session, status: authStatus } = useSession();
  const today = new Date().toISOString().split("T")[0];
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (session?.user?.name) {
      setForm((f) => (f.patientName ? f : { ...f, patientName: session.user!.name! }));
    }
  }, [session]);

  function phoneValue(code: string, digits: string) {
    // Indian numbers sent without prefix — server schema handles bare 10-digit
    return code === "+91" ? digits : `${code}${digits}`;
  }

  function validate(): string | null {
    if (form.patientName.trim().length < 2) return "Please enter the patient's name";

    const pDigits = form.patientPhone.replace(/\D/g, "");
    if (form.patientPhoneCode === "+91") {
      if (!/^[6-9]\d{9}$/.test(pDigits)) return "Patient phone: enter a valid 10-digit Indian mobile";
    } else {
      if (pDigits.length < 7) return "Patient phone: enter a valid phone number";
    }

    const fDigits = form.familyPhone.replace(/\D/g, "");
    if (form.familyPhoneCode === "+91") {
      if (!/^[6-9]\d{9}$/.test(fDigits))
        return "Family phone is required. Enter a valid 10-digit Indian mobile number.";
    } else {
      if (fDigits.length < 7)
        return "Family phone is required. It receives live tracking and safety alerts.";
    }

    if (!form.city) return "Please select a city";
    const hospital = form.hospital === "Others" ? form.hospitalOther.trim() : form.hospital;
    if (hospital.length < 2)
      return form.hospital === "Others" ? "Please enter the hospital name" : "Please select a hospital";
    if (!form.date) return "Please pick a date";
    if (!form.time) return "Please pick a time";
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate();
    if (problem) { setState("error"); setError(problem); return; }

    setState("loading");
    setError("");
    const hospitalFinal = form.hospital === "Others" ? form.hospitalOther.trim() : form.hospital;
    try {
      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName:  form.patientName.trim(),
          patientPhone: phoneValue(form.patientPhoneCode, form.patientPhone),
          familyPhone:  phoneValue(form.familyPhoneCode, form.familyPhone),
          hospital:     hospitalFinal,
          location:     form.location.trim() || undefined,
          date:         form.date,
          time:         form.time,
          notes:        form.notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setRef(data.ref);
      setState("success");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  const hospitals = form.city ? (HOSPITALS_BY_CITY[form.city] ?? []) : [];

  if (state === "success") {
    return (
      <section className="min-h-[70vh] bg-[#F8F9FA] flex items-center justify-center px-5 py-20">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5E7EB] p-8 text-center"
          style={{ boxShadow: "0 4px 24px rgba(27,58,75,0.08)" }}>
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} className="text-emerald-500" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1B3A4B] mb-2">Booking Received</h1>
          <p className="text-[#6B7280] text-sm mb-5">Your booking reference is</p>
          <p className="font-mono text-xl font-bold text-[#E87722] bg-[#FFF4EA] rounded-xl py-3 mb-5 tracking-wide">
            {bookedRef}
          </p>
          <p className="text-[#374151] text-sm mb-6">
            Our team will confirm your visit on WhatsApp or by phone shortly.
            Save this reference for any questions.
          </p>
          <div className="space-y-3">
            <a
              href={`https://wa.me/919492062113?text=${encodeURIComponent(`Hi KinZo Care, I just booked a visit. My reference is ${bookedRef}.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#25D366] text-white font-semibold text-sm hover:bg-[#1ebe5d] transition-colors">
              <MessageCircle size={16} /> Message us on WhatsApp
            </a>
            <Link href="/" className="block w-full py-3 rounded-xl border border-[#E5E7EB] text-[#374151] font-medium text-sm hover:bg-[#F9FAFB] transition-colors">
              Back to home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-[#F8F9FA] px-5 py-14 sm:py-20">
      <div className="max-w-2xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-[#2AB5A0]/10 text-[#2AB5A0] text-[12px] font-semibold px-3 py-1.5 rounded-full mb-4">
            <CalendarCheck size={13} /> Book a Hospital Visit
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B3A4B] mb-3">
            A trusted companion, booked in a minute
          </h1>
          <p className="text-[#6B7280] text-sm sm:text-base max-w-lg mx-auto">
            Tell us about the visit. We confirm on WhatsApp, assign a verified Care Navigator,
            and keep your family updated at every step.
          </p>
        </div>

        {/* Account hint */}
        {authStatus === "unauthenticated" && (
          <div className="flex flex-wrap items-center gap-3 bg-white border border-[#E5E7EB] rounded-2xl px-4 py-3 mb-5"
            style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
            <p className="text-[12px] text-[#6B7280] flex-1 min-w-[200px]">
              <span className="font-semibold text-[#374151]">Optional:</span> sign in to keep this booking
              in your account history. Guest booking works exactly the same.
            </p>
            <button type="button" onClick={() => signIn("google", { callbackUrl: "/book" })}
              className="text-[12px] font-bold text-[#2AB5A0] hover:underline shrink-0">
              Sign in with Google
            </button>
          </div>
        )}
        {authStatus === "authenticated" && (
          <div className="flex items-center gap-2 bg-[#2AB5A0]/10 border border-[#2AB5A0]/25 rounded-2xl px-4 py-3 mb-5">
            <CheckCircle2 size={14} className="text-[#2AB5A0] shrink-0" />
            <p className="text-[12px] text-[#166E65]">
              Booking as <span className="font-semibold">{session?.user?.email}</span>. This visit will appear in{" "}
              <Link href="/account" className="font-semibold underline">your account</Link>.
            </p>
          </div>
        )}

        {/* Form card */}
        <form onSubmit={submit} noValidate
          aria-describedby={state === "error" ? "booking-form-error" : undefined}
          className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 space-y-5"
          style={{ boxShadow: "0 4px 24px rgba(27,58,75,0.08)" }}>

          {/* Patient name + phone */}
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Patient Name" required>
              <input type="text" value={form.patientName} onChange={(e) => set("patientName", e.target.value)}
                placeholder="Full name" autoComplete="name" className={inputCls} />
            </Field>
            <Field label="Patient Phone" required>
              <PhoneInput
                code={form.patientPhoneCode}
                digits={form.patientPhone}
                onCodeChange={(v) => set("patientPhoneCode", v)}
                onDigitsChange={(v) => set("patientPhone", v)}
              />
            </Field>
          </div>

          {/* Family phone */}
          <Field label="Family Phone" required hint="Gets live tracking and automatic safety alerts">
            <PhoneInput
              code={form.familyPhoneCode}
              digits={form.familyPhone}
              onCodeChange={(v) => set("familyPhoneCode", v)}
              onDigitsChange={(v) => set("familyPhone", v)}
            />
          </Field>

          {/* City + Pickup Area */}
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="City" required>
              <select
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value, hospital: "", hospitalOther: "" }))}
                className={inputCls}
              >
                <option value="">Select city</option>
                {CITY_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Pickup Area" hint="Optional">
              <input type="text" value={form.location} onChange={(e) => set("location", e.target.value)}
                placeholder="Area / locality" className={inputCls} />
            </Field>
          </div>

          {/* Hospital dropdown */}
          <Field label="Hospital" required>
            <select
              value={form.hospital}
              onChange={(e) => { set("hospital", e.target.value); if (e.target.value !== "Others") set("hospitalOther", ""); }}
              disabled={!form.city}
              className={`${inputCls} ${!form.city ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <option value="">{form.city ? "Select hospital" : "Select city first"}</option>
              {hospitals.map((h) => <option key={h} value={h}>{h}</option>)}
              {form.city && <option value="Others">Others (not listed above)</option>}
            </select>
          </Field>

          {/* Custom hospital name — only when Others is selected */}
          {form.hospital === "Others" && (
            <Field label="Hospital Name" required>
              <input
                type="text"
                value={form.hospitalOther}
                onChange={(e) => set("hospitalOther", e.target.value)}
                placeholder="Enter the hospital name"
                className={inputCls}
                autoFocus
              />
            </Field>
          )}

          {/* Date + Time */}
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Visit Date" required>
              <input type="date" min={today} value={form.date} onChange={(e) => set("date", e.target.value)}
                className={inputCls} />
            </Field>
            <Field label="Preferred Time" required>
              <select value={form.time} onChange={(e) => set("time", e.target.value)} className={inputCls}>
                <option value="">Select a time</option>
                {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Anything we should know?" hint="Optional">
            <textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)}
              placeholder="Wheelchair needed, language preference, appointment details..."
              className={`${inputCls} resize-none`} />
          </Field>

          {state === "error" && (
            <div id="booking-form-error" role="alert"
              className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-red-600 text-[13px]">{error}</p>
            </div>
          )}

          <button type="submit" disabled={state === "loading"}
            className="w-full py-3.5 rounded-xl bg-[#E87722] text-white font-bold text-base hover:bg-[#d06a1a] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {state === "loading" ? (<><Loader2 size={17} className="animate-spin" /> Sending…</>) : "Request Booking"}
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-[11px] text-[#9CA3AF]">
            <span className="flex items-center gap-1"><ShieldCheck size={12} className="text-[#2AB5A0]" /> Verified Care Navigators</span>
            <span className="flex items-center gap-1"><MessageCircle size={12} className="text-[#2AB5A0]" /> WhatsApp confirmation</span>
            <span className="flex items-center gap-1"><Phone size={12} className="text-[#2AB5A0]" /> No advance payment</span>
          </div>
        </form>

        <p className="text-center text-[13px] text-[#6B7280] mt-6">
          Prefer WhatsApp?{" "}
          <a href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20book%20a%20visit."
            target="_blank" rel="noopener noreferrer" className="text-[#2AB5A0] font-semibold hover:underline">
            Book directly on WhatsApp
          </a>{" "}
          or call <a href="tel:+919492062113" className="text-[#2AB5A0] font-semibold hover:underline">+91 94920 62113</a>
        </p>
      </div>
    </section>
  );
}

const inputCls =
  "w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[14px] text-[#1A1A2E] bg-white focus:outline-none focus:border-[#2AB5A0] focus:ring-2 focus:ring-[#2AB5A0]/15 transition-shadow placeholder:text-[#B7BDC6]";

function PhoneInput({ code, digits, onCodeChange, onDigitsChange }: {
  code: string; digits: string;
  onCodeChange: (v: string) => void;
  onDigitsChange: (v: string) => void;
}) {
  const isIndia = code === "+91";
  return (
    <div className="flex rounded-xl border border-[#E5E7EB] overflow-hidden focus-within:border-[#2AB5A0] focus-within:ring-2 focus-within:ring-[#2AB5A0]/15 transition-shadow">
      <select
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        className="px-2 py-3 text-[13px] text-[#1A1A2E] bg-[#F8F9FA] border-r border-[#E5E7EB] focus:outline-none shrink-0"
      >
        {COUNTRY_CODES.map((c) => (
          <option key={c.code} value={c.code}>{c.label}</option>
        ))}
      </select>
      <input
        type="tel"
        inputMode="numeric"
        value={digits}
        onChange={(e) => onDigitsChange(e.target.value.replace(/\D/g, ""))}
        placeholder={isIndia ? "10-digit mobile" : "Phone number"}
        maxLength={isIndia ? 10 : 15}
        className="flex-1 px-3 py-3 text-[14px] text-[#1A1A2E] bg-white focus:outline-none placeholder:text-[#B7BDC6] min-w-0"
      />
    </div>
  );
}

function Field({ label, required, hint, children }: {
  label: string; required?: boolean; hint?: string; children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline gap-2 mb-1.5">
        <span className="text-[12px] font-semibold text-[#374151]">
          {label}{required && <span className="text-[#E87722]"> *</span>}
        </span>
        {hint && <span className="text-[10px] text-[#9CA3AF]">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
