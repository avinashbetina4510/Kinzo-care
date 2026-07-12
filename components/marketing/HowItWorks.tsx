"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarCheck, Car, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

/* Official WhatsApp icon SVG */
const WaIcon = ({ size = 14 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className="fill-[#25D366] shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
  </svg>
);

const STEP_ICONS = [CalendarCheck, Car, CheckCircle2] as const;

export default function HowItWorks() {
  const { t } = useLanguage();
  const [activeStep, setActiveStep]   = useState<number | null>(null);
  const [inView, setInView]           = useState(false);
  const [activeTrack, setActiveTrack] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);

  /* Build arrays inside component so translations are reactive */
  const steps = [
    { number: "01", icon: STEP_ICONS[0], title: t("how.step1.title"), body: t("how.step1.body"), tag: t("how.step1.tag"), reward: t("how.step1.reward") },
    { number: "02", icon: STEP_ICONS[1], title: t("how.step2.title"), body: t("how.step2.body"), tag: t("how.step2.tag"), reward: t("how.step2.reward") },
    { number: "03", icon: STEP_ICONS[2], title: t("how.step3.title"), body: t("how.step3.body"), tag: t("how.step3.tag"), reward: t("how.step3.reward") },
  ];

  const trackingStages = [
    { label: t("how.track.stage1"), msg: t("how.track.1") },
    { label: t("how.track.stage2"), msg: t("how.track.2") },
    { label: t("how.track.stage3"), msg: t("how.track.3") },
    { label: t("how.track.stage4"), msg: t("how.track.4") },
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setInView(true); },
      { threshold: 0.25 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  /* Auto-advance step highlight */
  useEffect(() => {
    if (!inView) return;
    let idx = 0;
    const timer = setInterval(() => {
      setActiveStep(idx);
      idx = (idx + 1) % steps.length;
    }, 1800);
    return () => clearInterval(timer);
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Auto-advance tracking demo */
  useEffect(() => {
    if (!inView) return;
    const timer = setInterval(() => {
      setActiveTrack((p) => (p + 1) % trackingStages.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps

  const progressPct = activeStep !== null ? ((activeStep + 1) / steps.length) * 100 : 0;

  return (
    <section id="how-it-works" className="bg-white py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={sectionRef}>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-6"
        >
          <div className="label-flanked mb-4">{t("how.label")}</div>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1B3A4B] leading-tight tracking-tight">
            {t("how.heading")}
          </h2>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center text-[#6B7280] text-lg max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          {t("how.sub")}
        </motion.p>

        {/* Gamified progress bar */}
        <div className="max-w-md mx-auto mb-14">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-[#6B7280] mb-2">
            <span>Progress</span>
            <span>{activeStep !== null ? Math.round(progressPct) : 0}% Complete</span>
          </div>
          <div className="step-progress-track">
            <div className="step-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex justify-between mt-1.5">
            {steps.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-all duration-500 ${
                activeStep !== null && i <= activeStep ? "bg-[#E87722] scale-125" : "bg-[#E5E7EB]"
              }`} />
            ))}
          </div>
        </div>

        {/* Steps */}
        <div className="relative">
          <div className="hidden lg:block absolute top-[2.75rem] left-[16.66%] right-[16.66%] h-px bg-[#E5E7EB]" aria-hidden="true" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-8">
            {steps.map((step, i) => {
              const isActive = activeStep === i;
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.55, delay: i * 0.15 }}
                  onClick={() => setActiveStep(i)}
                  className={`flex flex-col items-center text-center relative cursor-pointer transition-all duration-300 ${
                    isActive ? "scale-[1.03]" : "hover:scale-[1.01]"
                  }`}
                >
                  <div className="relative mb-6">
                    <div className={`w-[4.5rem] h-[4.5rem] rounded-full flex items-center justify-center shadow-lg transition-all duration-500 ${
                      isActive ? "bg-[#E87722] shadow-orange-900/30" : "bg-[#1B3A4B]"
                    }`}>
                      <step.icon size={26} className="text-white" strokeWidth={1.75} />
                    </div>
                    <AnimatePresence mode="wait">
                      {isActive ? (
                        <motion.div key="check"
                          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                          transition={{ type: "spring", stiffness: 400, damping: 15 }}
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#2AB5A0] flex items-center justify-center">
                          <CheckCircle2 size={14} className="text-white" />
                        </motion.div>
                      ) : (
                        <motion.span key="num"
                          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#E87722] text-white text-[10px] font-bold flex items-center justify-center">
                          {i + 1}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <h3 className={`font-bold text-lg mb-3 leading-snug max-w-xs mx-auto transition-colors duration-300 ${
                    isActive ? "text-[#E87722]" : "text-[#1B3A4B]"
                  }`}>
                    {step.title}
                  </h3>
                  <p className="text-[#6B7280] text-sm leading-relaxed max-w-xs mx-auto mb-4">
                    {step.body}
                  </p>

                  <AnimatePresence mode="wait">
                    {isActive ? (
                      <motion.span key="reward"
                        initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
                        className="inline-flex items-center gap-1.5 bg-[#E87722] text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-md">
                        <CheckCircle2 size={12} />
                        {step.reward}
                      </motion.span>
                    ) : (
                      <motion.span key="tag"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="inline-block bg-teal-50 text-[#2AB5A0] text-xs font-semibold px-3 py-1.5 rounded-full">
                        {step.tag}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* ── How Family Tracking Works ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-20 bg-[#F8FAFC] rounded-[32px] border border-[#E5E7EB] p-8 lg:p-10"
        >
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#25D366]/10 flex items-center justify-center shrink-0">
                <WaIcon size={16} />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#25D366]">
                {t("how.track.label")}
              </p>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#1B3A4B] mb-2">
              {t("how.track.heading")}
            </h3>
            <p className="text-[#6B7280] text-sm leading-relaxed mb-8">
              {t("how.track.sub")}
            </p>

            {/* 4-stage tracking visual */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {trackingStages.map((stage, i) => (
                <motion.div
                  key={stage.label}
                  animate={{
                    backgroundColor: activeTrack === i ? "#ffffff" : "#F0F4F7",
                    borderColor:     activeTrack === i ? "#25D366" : "#E5E7EB",
                    scale:           activeTrack === i ? 1.03 : 1,
                  }}
                  transition={{ duration: 0.35 }}
                  className="rounded-[18px] border p-4 text-center"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-2 transition-colors duration-300 ${
                    activeTrack === i ? "bg-[#25D366]" : "bg-[#E5E7EB]"
                  }`}>
                    {activeTrack >= i ? (
                      <CheckCircle2 size={15} className={activeTrack === i ? "text-white" : "text-[#9CA3AF]"} />
                    ) : (
                      <span className="text-[10px] font-bold text-[#9CA3AF]">{i + 1}</span>
                    )}
                  </div>
                  <p className={`text-[11px] font-bold transition-colors duration-300 ${
                    activeTrack === i ? "text-[#1B3A4B]" : "text-[#9CA3AF]"
                  }`}>
                    {stage.label}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Live message preview */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTrack}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="bg-white rounded-[20px] border border-[#E5E7EB] p-4 flex items-start gap-3 shadow-[0_2px_12px_rgba(0,0,0,0.05)]"
              >
                <div className="w-9 h-9 rounded-full bg-[#25D366] flex items-center justify-center shrink-0 mt-0.5">
                  <WaIcon size={17} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-[12px] font-bold text-[#1B3A4B]">KinZo Care</p>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]" />
                    <p className="text-[10px] text-[#9CA3AF]">
                      {t("how.track.update")} {activeTrack + 1} {t("how.track.of")} 4
                    </p>
                  </div>
                  <p className="text-[13px] text-[#374151] leading-relaxed">
                    {trackingStages[activeTrack].msg}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* CTA box */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-8 bg-white border border-[#D6EBE7] rounded-[32px] p-8 lg:p-10 text-center max-w-3xl mx-auto shadow-[0_8px_40px_rgba(27,58,75,0.07)]"
        >
          <p className="text-[#1B3A4B] font-bold text-lg mb-2">{t("how.cta.heading")}</p>
          <p className="text-[#6B7280] text-sm mb-8 leading-relaxed">
            {t("how.cta.sub")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href="/#contact"
              className="inline-flex items-center justify-center gap-2 bg-[#E87722] hover:bg-[#C85F0F] text-white font-semibold px-7 py-3.5 rounded-[24px] transition-all duration-200 hover:scale-105 text-sm">
              {t("how.cta.book")}
            </a>
            <a
              href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%20have%20some%20questions%20before%20I%20book."
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1aab52] text-white font-semibold px-7 py-3.5 rounded-[24px] transition-all duration-200 hover:scale-105 text-sm"
            >
              <WaIcon size={16} />
              {t("how.cta.whatsapp")}
            </a>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
