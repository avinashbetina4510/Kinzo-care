"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, Mail, Clock, Send, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const whatsappSvg = (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
  </svg>
);

type FormState = "idle" | "loading" | "success" | "error";

export default function ContactSection() {
  const { t } = useLanguage();

  const [name, setName]       = useState("");
  const [phone, setPhone]     = useState("");
  const [email, setEmail]     = useState("");
  const [message, setMessage] = useState("");
  const [formState, setFormState] = useState<FormState>("idle");
  const [errorMsg, setErrorMsg]   = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    setFormState("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:    name.trim(),
          phone:   phone.trim() || undefined,
          email:   email.trim() || undefined,
          message: message.trim(),
          source:  "website",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }

      setFormState("success");
      setName(""); setPhone(""); setEmail(""); setMessage("");
    } catch (err: unknown) {
      setFormState("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  function resetForm() {
    setFormState("idle");
    setErrorMsg("");
  }

  const inputClass =
    "w-full rounded-[12px] border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-[14px] text-[#1B3A4B] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#2AB5A0]/50 focus:border-[#2AB5A0] transition-all duration-150";

  return (
    <section id="contact" className="bg-[#F8F9FA] py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-6"
        >
          <div className="label-flanked mb-4">{t("contact.label")}</div>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1B3A4B] leading-tight tracking-tight">
            {t("contact.heading")}
          </h2>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center text-[#6B7280] text-base sm:text-lg max-w-xl mx-auto mb-14 leading-relaxed"
        >
          {t("contact.sub")}
        </motion.p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-5xl mx-auto">

          {/* Left: Contact method cards */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-4"
          >
            {/* Phone */}
            <a
              href="tel:+919492062113"
              className="bg-white rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[#E5E7EB] flex items-center gap-5 hover:shadow-[0_8px_32px_rgba(0,0,0,0.14)] hover:border-[#E87722]/30 hover:scale-[1.02] transition-all duration-300 group"
            >
              <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                <Phone size={20} className="text-[#E87722]" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-bold text-[#1B3A4B] text-base group-hover:text-[#E87722] transition-colors">
                  +91 94920 62113
                </p>
                <p className="text-[#6B7280] text-sm">Call us. A real person answers.</p>
              </div>
            </a>

            {/* Hours */}
            <div className="bg-white rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[#E5E7EB] flex items-center gap-5">
              <div className="w-12 h-12 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
                <Clock size={20} className="text-[#2AB5A0]" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-bold text-[#1B3A4B] text-base">Mon to Sat, 9 AM to 6 PM</p>
                <p className="text-[#6B7280] text-sm">We are available when you need us most.</p>
              </div>
            </div>

            {/* Email */}
            <a
              href="mailto:care@healthconnectors.in"
              className="bg-white rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[#E5E7EB] flex items-center gap-5 hover:shadow-[0_8px_32px_rgba(0,0,0,0.14)] hover:border-[#2AB5A0]/30 hover:scale-[1.02] transition-all duration-300 group"
            >
              <div className="w-12 h-12 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                <Mail size={20} className="text-[#1B3A4B]" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-bold text-[#1B3A4B] text-base group-hover:text-[#E87722] transition-colors break-all">
                  care@healthconnectors.in
                </p>
                <p className="text-[#6B7280] text-sm">Write to us. We respond within the day.</p>
              </div>
            </a>

            {/* WhatsApp */}
            <a
              href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20book%20a%20Health%20Connector."
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border-2 border-[#25D366]/20 flex items-center gap-5 hover:shadow-[0_8px_32px_rgba(0,0,0,0.14)] hover:border-[#25D366]/50 hover:scale-[1.02] transition-all duration-300 group"
            >
              <div className="w-12 h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-6 h-6 fill-[#25D366]" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
                </svg>
              </div>
              <div>
                <p className="font-bold text-[#1B3A4B] text-base group-hover:text-[#25D366] transition-colors">
                  WhatsApp Us
                </p>
                <p className="text-[#6B7280] text-sm">The fastest way to ask a question or arrange a visit.</p>
              </div>
            </a>
          </motion.div>

          {/* Right: Enquiry form */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="bg-white border border-[#D6EBE7] rounded-[32px] p-8 lg:p-10 h-full flex flex-col shadow-[0_8px_40px_rgba(27,58,75,0.08)]">
              <h3 className="text-2xl sm:text-3xl font-bold text-[#1B3A4B] leading-tight mb-2">
                Not sure yet?<br />
                <span className="text-[#E87722]">Just ask.</span>
              </h3>
              <p className="text-[#6B7280] text-sm mb-7 leading-relaxed">
                Fill in a few details and we will reach out. No pressure, no commitment.
              </p>

              <AnimatePresence mode="wait">
                {formState === "success" ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-5"
                  >
                    <div className="w-16 h-16 rounded-full bg-[#2AB5A0]/20 flex items-center justify-center">
                      <CheckCircle size={32} className="text-[#2AB5A0]" />
                    </div>
                    <div>
                      <p className="text-[#1B3A4B] font-bold text-xl mb-1">Message received!</p>
                      <p className="text-[#6B7280] text-sm leading-relaxed">
                        We will reach out to you within a few hours.<br />
                        For urgent needs, please call or WhatsApp us directly.
                      </p>
                    </div>
                    <button
                      onClick={resetForm}
                      className="mt-2 text-[#2AB5A0] text-sm font-semibold hover:underline transition-all"
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    ref={formRef}
                    onSubmit={handleSubmit}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col gap-3 flex-1"
                    noValidate
                  >
                    {/* Name */}
                    <div>
                      <label className="block text-[#6B7280] text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                        Your name <span className="text-[#E87722]">*</span>
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ramesh Kumar"
                        required
                        className={inputClass}
                      />
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-[#6B7280] text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                        Phone number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={inputClass}
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-[#6B7280] text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                        Email address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>

                    {/* Message */}
                    <div className="flex-1">
                      <label className="block text-[#6B7280] text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                        How can we help? <span className="text-[#E87722]">*</span>
                      </label>
                      <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about the patient, hospital, or date of visit..."
                        required
                        rows={4}
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    {/* Error */}
                    {formState === "error" && (
                      <div role="alert" className="flex items-center gap-2 text-red-600 text-[12px] bg-red-50 rounded-[10px] px-3 py-2">
                        <AlertCircle size={14} className="shrink-0" />
                        {errorMsg}
                      </div>
                    )}

                    {/* Submit */}
                    <motion.button
                      type="submit"
                      disabled={formState === "loading" || !name.trim() || !message.trim()}
                      whileTap={{ scale: 0.97 }}
                      className="mt-1 inline-flex items-center justify-center gap-2 bg-[#E87722] hover:bg-[#C85F0F] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3.5 rounded-[14px] transition-all duration-200 text-[14px] shadow-lg shadow-orange-900/25"
                    >
                      {formState === "loading" ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Sending…
                        </>
                      ) : (
                        <>
                          <Send size={16} />
                          Send Message
                        </>
                      )}
                    </motion.button>

                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex-1 h-px bg-[#E5E7EB]" />
                      <span className="text-[#9CA3AF] text-[11px]">or reach us directly</span>
                      <div className="flex-1 h-px bg-[#E5E7EB]" />
                    </div>

                    <a
                      href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20know%20more%20before%20I%20decide."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1aab52] text-white font-semibold px-6 py-3 rounded-[14px] transition-all duration-200 hover:scale-[1.02] text-[14px]"
                    >
                      {whatsappSvg}
                      Chat on WhatsApp
                    </a>
                  </motion.form>
                )}
              </AnimatePresence>

              <p className="font-serif italic text-[#2AB5A0] text-sm mt-6">
                &ldquo;Medicine treats the body. Presence heals the person.&rdquo;
              </p>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
