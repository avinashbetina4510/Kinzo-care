"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, Phone, Globe, ChevronDown, ArrowRight, Clock, UserRound } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGES, Lang } from "@/lib/translations";

const WaIconSmall = () => (
  <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
  </svg>
);

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();

  const [open, setOpen]         = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [langOpen, setLangOpen] = useState(false);
  const langRef                 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? (el.scrollTop / total) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const close = () => setOpen(false);

  const navLinks = [
    { key: "nav.howItWorks" as const, href: "/#how-it-works" },
    { key: "nav.services"   as const, href: "/#services"     },
    { key: "nav.families"   as const, href: "/#families"     },
    { key: "nav.connectors" as const, href: "/#connectors"   },
    { key: "nav.about"      as const, href: "/#about"        },
  ];

  const currentLang = LANGUAGES.find((l) => l.code === lang)!;

  return (
    <>
      {/* ─── Scroll progress bar ───────────────────────────────────────── */}
      <div className="fixed top-0 inset-x-0 z-[70] h-[3px] pointer-events-none" aria-hidden="true">
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{
            width: `${progress}%`,
            background: "linear-gradient(90deg, #2AB5A0, #E87722)",
          }}
        />
      </div>

      {/* ─── Trust bar — dark navy strip (desktop only) ─────────────────── */}
      <div
        className="fixed top-0 inset-x-0 z-[60] hidden sm:block"
        style={{ background: "#1B3A4B" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-9">
          {/* Hours */}
          <div className="flex items-center gap-1.5 text-white/45 text-[11px]">
            <Clock size={11} aria-hidden="true" />
            <span>Mon – Sat &nbsp;·&nbsp; 9 AM – 6 PM</span>
          </div>

          {/* Right: phone + WhatsApp + language */}
          <div className="flex items-center gap-5">
            <a
              href="tel:+919492062113"
              className="flex items-center gap-1.5 text-[11px] text-white/55 hover:text-[#2AB5A0] transition-colors"
            >
              <Phone size={10} aria-hidden="true" />
              +91 94920 62113
            </a>
            <a
              href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20know%20more."
              target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-[11px] text-white/55 hover:text-[#25D366] transition-colors"
            >
              <WaIconSmall />
              WhatsApp
            </a>

            {/* Language */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen((v) => !v)}
                aria-expanded={langOpen}
                aria-haspopup="listbox"
                aria-label={`Language: ${currentLang.label}`}
                className="flex items-center gap-1 text-[11px] font-semibold text-white/55 hover:text-white transition-colors"
              >
                <Globe size={10} aria-hidden="true" />
                <span>{currentLang.native}</span>
                <ChevronDown
                  size={9} strokeWidth={2.5} aria-hidden="true"
                  className={`transition-transform duration-200 ${langOpen ? "rotate-180" : ""}`}
                />
              </button>
              {langOpen && (
                <div
                  role="listbox" aria-label="Select language"
                  className="absolute right-0 top-full mt-1.5 w-36 rounded-[14px] overflow-hidden z-20 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.18)] border border-[#E5E7EB]"
                >
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code} role="option" aria-selected={lang === l.code}
                      onClick={() => { setLang(l.code as Lang); setLangOpen(false); }}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[12px] transition-colors hover:bg-[#F8F9FA] ${
                        lang === l.code ? "text-[#E87722] font-bold" : "text-[#1B3A4B] font-medium"
                      }`}
                    >
                      <span>{l.label}</span>
                      <span className={`text-[10px] ${lang === l.code ? "text-[#E87722]" : "text-[#9CA3AF]"}`}>
                        {l.native}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Main white header ──────────────────────────────────────────── */}
      <header
        role="banner"
        className="fixed inset-x-0 z-50 sm:top-9 top-0 transition-all duration-300"
        style={{
          background: "rgba(255,255,255,0.97)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          boxShadow: scrolled
            ? "0 4px 28px rgba(0,0,0,0.12), 0 1px 0 rgba(0,0,0,0.05)"
            : "0 1px 0 rgba(0,0,0,0.07)",
        }}
      >
        {/* Gradient accent — bottom edge of header */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[2.5px] pointer-events-none"
          aria-hidden="true"
          style={{
            background: "linear-gradient(90deg, transparent 0%, #2AB5A0 20%, #E87722 50%, #2AB5A0 80%, transparent 100%)",
            opacity: scrolled ? 1 : 0.5,
            transition: "opacity 0.3s ease",
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[68px] sm:h-[76px]">

            {/* ① Logo */}
            <Link
              href="/"
              onClick={close}
              aria-label="KinZo Care — Home"
              className="flex-shrink-0 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2AB5A0] rounded-md"
            >
              <Image
                src="/kinzo_logo.png"
                alt="KinZo Care"
                width={300} height={100} priority
                className="h-[52px] sm:h-[60px] w-auto object-contain"
              />
            </Link>

            {/* ② Desktop nav */}
            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-0.5">
              {navLinks.map(({ key, href }) => (
                <a
                  key={key} href={href}
                  className="relative px-3.5 py-2.5 text-[13.5px] font-semibold rounded-lg text-[#374151] hover:text-[#E87722] transition-colors duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2AB5A0]"
                >
                  {t(key)}
                  {/* Teal underline slide-in */}
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-3.5 right-3.5 h-[2px] rounded-full bg-[#2AB5A0] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200"
                  />
                </a>
              ))}
            </nav>

            {/* ③ Right CTAs */}
            <div className="hidden lg:flex items-center gap-3">
              <a
                href="tel:+919492062113"
                className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#6B7280] hover:text-[#1B3A4B] transition-colors"
              >
                <Phone size={13} strokeWidth={2} aria-hidden="true" />
                <span>+91 94920 62113</span>
              </a>
              <a
                href="/account"
                aria-label="My account"
                className="flex items-center justify-center w-9 h-9 rounded-full border border-[#E5E7EB] text-[#6B7280] hover:text-[#1B3A4B] hover:border-[#2AB5A0] transition-colors"
              >
                <UserRound size={15} strokeWidth={2} aria-hidden="true" />
              </a>
              <a
                href="/book"
                className="inline-flex items-center gap-2 bg-[#E87722] hover:bg-[#d06a1a] active:bg-[#b85e17] text-white font-semibold px-5 py-2.5 rounded-full text-[13.5px] transition-all duration-200 hover:scale-[1.03] shadow-[0_4px_20px_rgba(232,119,34,0.30)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E87722] focus-visible:ring-offset-2"
              >
                {t("nav.book")}
                <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
              </a>
            </div>

            {/* ④ Mobile: language + hamburger */}
            <div className="flex lg:hidden items-center gap-1">
              <div className="relative">
                <button
                  onClick={() => setLangOpen((v) => !v)}
                  aria-label="Change language"
                  className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-bold text-[#1B3A4B] hover:bg-[#F3F4F6] transition-colors min-h-[44px]"
                >
                  <Globe size={13} aria-hidden="true" />
                  <span>{currentLang.native === "EN" ? "EN" : currentLang.native.slice(0, 2)}</span>
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-36 rounded-[14px] overflow-hidden z-20 bg-white shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-[#E5E7EB]">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => { setLang(l.code as Lang); setLangOpen(false); }}
                        className={`w-full flex items-center justify-between px-4 py-3 text-[12px] transition-colors hover:bg-[#F8F9FA] ${
                          lang === l.code ? "text-[#E87722] font-bold" : "text-[#1B3A4B] font-medium"
                        }`}
                      >
                        <span>{l.label}</span>
                        <span className="text-[10px] text-[#9CA3AF]">{l.native}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={open}
                aria-controls="mobile-menu"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-[#1B3A4B] hover:bg-[#F3F4F6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2AB5A0]"
              >
                {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* ─── Mobile full-screen overlay ───────────────────────────────── */}
      <div
        id="mobile-menu"
        aria-hidden={!open}
        className="lg:hidden fixed inset-0 z-40 flex flex-col"
        style={{
          background: "linear-gradient(160deg, #0a1e2c 0%, #1B3A4B 100%)",
          opacity:       open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
          transform:     open ? "translateY(0)" : "translateY(-8px)",
          transition:    "opacity 0.28s ease, transform 0.28s ease",
        }}
      >
        {/* Header row */}
        <div className="flex items-center justify-between px-5 h-[60px] border-b border-white/[0.07] shrink-0">
          <Image
            src="/kinzo_logo.png"
            alt="KinZo Care" width={200} height={67} priority
            className="h-9 w-auto object-contain"
          />
          <button
            onClick={close} aria-label="Close navigation menu"
            className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Nav links */}
        <nav aria-label="Mobile navigation" className="flex flex-col px-5 pt-3 flex-1 overflow-y-auto">
          {navLinks.map(({ key, href }, i) => (
            <a
              key={key} href={href} onClick={close}
              className="flex items-center justify-between py-[18px] border-b border-white/[0.07] group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
              style={{
                opacity:    open ? 1 : 0,
                transform:  open ? "translateX(0)" : "translateX(-12px)",
                transition: `opacity 0.3s ${0.06 + i * 0.05}s ease, transform 0.3s ${0.06 + i * 0.05}s ease`,
              }}
            >
              <span className="text-[17px] font-bold text-white/70 group-hover:text-white transition-colors">
                {t(key)}
              </span>
              <ArrowRight size={15} className="text-white/20 group-hover:text-[#2AB5A0] transition-colors" aria-hidden="true" />
            </a>
          ))}

          {/* Language row */}
          <div
            className="pt-7 pb-2"
            style={{
              opacity:    open ? 1 : 0,
              transition: `opacity 0.3s ${0.06 + navLinks.length * 0.05 + 0.05}s ease`,
            }}
          >
            <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.22em] mb-3">Language</p>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code as Lang)}
                  className={`flex-1 py-3 rounded-[12px] text-[12px] font-bold transition-all ${
                    lang === l.code
                      ? "bg-[#E87722] text-white shadow-[0_4px_16px_rgba(232,119,34,0.30)]"
                      : "bg-white/8 text-white/55 hover:bg-white/14"
                  }`}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Bottom CTAs */}
        <div
          className="px-5 pb-9 pt-4 space-y-3 shrink-0"
          style={{
            opacity:    open ? 1 : 0,
            transform:  open ? "translateY(0)" : "translateY(8px)",
            transition: "opacity 0.35s 0.28s ease, transform 0.35s 0.28s ease",
          }}
        >
          <a
            href="tel:+919492062113"
            className="flex items-center gap-3 text-white/45 text-sm font-medium py-1"
          >
            <Phone size={14} className="text-[#2AB5A0]" aria-hidden="true" />
            +91 94920 62113
            <span className="text-white/25 text-[10px] ml-auto">Mon–Sat 9AM–6PM</span>
          </a>
          <a
            href="/account"
            onClick={close}
            className="flex items-center gap-3 text-white/45 text-sm font-medium py-1"
          >
            <UserRound size={14} className="text-[#2AB5A0]" aria-hidden="true" />
            My Account
            <span className="text-white/25 text-[10px] ml-auto">Bookings & history</span>
          </a>
          <a
            href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20know%20more."
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1aab52] text-white font-semibold py-3.5 rounded-[16px] text-sm transition-colors"
          >
            <WaIconSmall />
            Chat on WhatsApp
          </a>
          <a
            href="/book"
            onClick={close}
            className="flex items-center justify-center gap-2 bg-[#E87722] hover:bg-[#d06a1a] text-white font-bold py-3.5 rounded-[16px] text-sm transition-colors shadow-[0_6px_24px_rgba(232,119,34,0.32)]"
          >
            {t("nav.book")}
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </>
  );
}
