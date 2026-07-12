"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Phone, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const WaIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
  </svg>
);

const fadeUp = {
  hidden:  { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.13 } } };

export default function Hero() {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const blob1Y = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const blob2Y = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%",  "10%"]);
  const textY  = useTransform(scrollYProgress, [0, 1], ["0%",  "7%"]);

  const headlineParts = t("hero.headline").split("\n");

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex items-center overflow-hidden -mt-[68px] sm:-mt-[112px]"
      style={{ background: "linear-gradient(135deg, #E8F8F5 0%, #FFFBF6 50%, #FEF3E8 100%)" }}
    >
      {/* Soft ambient blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <motion.div style={{ y: blob1Y, background: "radial-gradient(circle, rgba(42,181,160,0.18) 0%, transparent 70%)" }}
          className="blob-anim-1 absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full blur-[130px]" />
        <motion.div style={{ y: blob2Y, background: "radial-gradient(circle, rgba(232,119,34,0.13) 0%, transparent 70%)" }}
          className="blob-anim-3 absolute -bottom-48 right-0 w-[500px] h-[500px] rounded-full blur-[100px]" />
        <motion.div style={{ background: "radial-gradient(circle, rgba(42,181,160,0.10) 0%, transparent 70%)" }}
          className="absolute top-1/3 right-0 w-[400px] h-[400px] rounded-full blur-[80px]" />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-[80px] pb-16 sm:pt-[116px] sm:pb-20 lg:pt-[120px] lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

          {/* ── Left: content ─────────────────────────────────────────── */}
          <motion.div
            style={{ y: textY }}
            variants={stagger} initial="hidden" animate="visible"
            className="flex flex-col justify-center py-8 lg:py-12"
          >
            {/* Badge */}
            <motion.div variants={fadeUp} className="mb-7">
              <span className="inline-flex items-center gap-2.5 bg-[#2AB5A0]/10 border border-[#2AB5A0]/30 text-[#2AB5A0] text-[11px] font-semibold px-4 py-1.5 rounded-full uppercase tracking-[0.18em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2AB5A0] animate-pulse" aria-hidden="true" />
                {t("hero.badge")}
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1 variants={fadeUp}
              className="text-4xl sm:text-5xl lg:text-[3.75rem] xl:text-[4.25rem] font-extrabold text-[#1B3A4B] leading-[1.06] tracking-tight mb-6">
              {headlineParts.map((line, i) => (
                <span key={i} className={i > 0 ? "block" : ""}>{line}</span>
              ))}{" "}
              <span className="text-[#E87722]">{t("hero.headlineAccent")}</span>
            </motion.h1>

            {/* Subline */}
            <motion.p variants={fadeUp} className="text-[#4A6070] text-base sm:text-lg leading-relaxed mb-5 max-w-[480px]">
              {t("hero.subline")}
            </motion.p>

            {/* Quote */}
            <motion.p variants={fadeUp} className="font-serif italic text-[#2AB5A0] text-base mb-9 border-l-2 border-[#2AB5A0]/40 pl-4 max-w-[440px]">
              {t("hero.quote")}
            </motion.p>

            {/* CTAs */}
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3 mb-8">
              <a href="/#contact"
                className="inline-flex items-center justify-center gap-2 bg-[#E87722] hover:bg-[#d06a1a] text-white font-semibold px-7 py-4 rounded-full transition-all duration-200 hover:scale-105 shadow-[0_8px_32px_rgba(232,119,34,0.35)] text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E87722]/60">
                <Phone className="w-4 h-4" aria-hidden="true" />
                {t("hero.cta.book")}
              </a>
              <a href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20know%20more."
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1aab52] text-white font-semibold px-7 py-4 rounded-full transition-all duration-200 hover:scale-105 shadow-[0_8px_32px_rgba(37,211,102,0.25)] text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]/60">
                <WaIcon />
                {t("hero.cta.whatsapp")}
              </a>
            </motion.div>

            {/* Social proof */}
            <motion.div variants={fadeUp} className="flex items-center gap-3">
              <div className="flex -space-x-2" aria-hidden="true">
                {["#E87722", "#2AB5A0", "#1B3A4B"].map((c, i) => (
                  <div key={i} className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-white text-[8px] font-bold" style={{ background: c }}>HC</div>
                ))}
              </div>
              <p className="text-[#6B7280] text-sm">
                <a href="tel:+919492062113" className="text-[#1B3A4B] font-medium hover:text-[#2AB5A0] transition-colors">+91 94920 62113</a>
                {" "}&middot; Mon to Sat, 9 AM to 6 PM
              </p>
            </motion.div>
          </motion.div>

          {/* ── Right: full image ──────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: 36, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:flex items-center justify-center relative"
          >
            <motion.div style={{ y: imageY }} className="relative w-full">

              {/* Glow behind image */}
              <div className="absolute -inset-6 rounded-[44px] blur-[70px] pointer-events-none"
                style={{ background: "rgba(42,181,160,0.12)" }} aria-hidden="true" />

              {/* Image card */}
              <div className="relative rounded-[32px] overflow-hidden border border-[#D6EBE7] shadow-[0_32px_80px_rgba(27,58,75,0.15)]">
                <Image
                  src="/connector_at_door.png"
                  alt="A KinZo Care Health Connector greeting a patient at their door"
                  width={1456} height={816}
                  priority
                  className="w-full h-auto block"
                />

                <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-[#1B3A4B]/50 to-transparent" />

                {/* Live update pill */}
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-white/90 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse shrink-0" aria-hidden="true" />
                    <p className="text-[#1B3A4B] text-xs font-medium leading-snug">
                      <span className="text-[#2AB5A0] font-semibold">Live update sent: </span>{t("hero.liveUpdate")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Verified badge — top-right */}
              <motion.div
                initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.9 }}
                className="float-anim absolute -top-4 -right-4 flex items-center gap-2 bg-[#E87722] rounded-[18px] px-4 py-2.5 shadow-[0_8px_32px_rgba(232,119,34,0.40)]"
              >
                <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
                <span className="text-white font-bold text-[11px] uppercase tracking-wider">Verified</span>
              </motion.div>

              {/* Live Update card — left side */}
              <motion.div
                initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 1.1 }}
                className="float-anim-delay absolute top-[30%] -left-10 flex items-center gap-2.5 bg-white rounded-[18px] px-4 py-3 shadow-[0_8px_40px_rgba(27,58,75,0.15)] border border-[#E5E7EB]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#25D366] animate-pulse" aria-hidden="true" />
                <div>
                  <p className="text-[#1B3A4B] font-bold text-xs">Live Update</p>
                  <p className="text-[#6B7280] text-[10px]">Sent to family</p>
                </div>
              </motion.div>

              {/* 100% badge — bottom-right */}
              <motion.div
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 1.3 }}
                className="float-anim-slow absolute -bottom-4 -right-6 bg-white border border-[#D6EBE7] rounded-[18px] px-4 py-3 shadow-[0_8px_32px_rgba(27,58,75,0.12)] text-center"
              >
                <p className="text-[#2AB5A0] text-xl font-extrabold leading-none">100%</p>
                <p className="text-[#6B7280] text-[10px] mt-1">Supported</p>
              </motion.div>

            </motion.div>
          </motion.div>

          {/* Mobile image */}
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="lg:hidden relative rounded-[24px] overflow-hidden shadow-[0_24px_64px_rgba(27,58,75,0.15)] border border-[#D6EBE7]"
          >
            <Image
              src="/connector_at_door.png"
              alt="A KinZo Care Health Connector greeting a patient at their door"
              width={1456} height={816}
              className="w-full h-auto block"
            />
            <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#1B3A4B]/40 to-transparent" />
            <div className="absolute bottom-3 left-3">
              <span className="inline-flex items-center gap-1.5 bg-[#E87722] text-white text-[10px] font-bold px-3 py-1.5 rounded-full">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Verified Connector
              </span>
            </div>
          </motion.div>

        </div>
      </div>

      {/* Wave separator — blends into next section (white) */}
      <div className="absolute bottom-0 inset-x-0" aria-hidden="true">
        <svg viewBox="0 0 1440 72" preserveAspectRatio="none" className="w-full h-10 sm:h-14 fill-white">
          <path d="M0,72 C480,0 960,72 1440,0 L1440,72 Z" />
        </svg>
      </div>
    </section>
  );
}
