"use client";

import { motion } from "framer-motion";
import { MapPin, Bell, Languages, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/lib/translations";

const pillars: {
  icon: React.ElementType;
  labelKey: TranslationKey;
  descKey: TranslationKey;
  border: string;
}[] = [
  { icon: MapPin,      labelKey: "trust.door.label",     descKey: "trust.door.desc",     border: "border-t-[#E87722]" },
  { icon: Bell,        labelKey: "trust.family.label",   descKey: "trust.family.desc",   border: "border-t-[#2AB5A0]" },
  { icon: Languages,   labelKey: "trust.language.label", descKey: "trust.language.desc", border: "border-t-[#1B3A4B]" },
  { icon: ShieldCheck, labelKey: "trust.verified.label", descKey: "trust.verified.desc", border: "border-t-[#E87722]" },
];

export default function TrustStrip() {
  const { t } = useLanguage();

  return (
    <section className="bg-white py-14 border-b border-[#F0F2F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {pillars.map((p, i) => (
            <motion.div
              key={p.labelKey}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -3, transition: { duration: 0.2 } }}
              className={`bg-white rounded-[24px] border border-[#E5E7EB] border-t-[3px] ${p.border} p-5 shadow-[0_2px_12px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.10)] transition-shadow duration-300 flex flex-col gap-3 cursor-default`}
            >
              <div className="w-11 h-11 rounded-xl bg-[#F8F9FA] flex items-center justify-center shrink-0">
                <p.icon size={20} className="text-[#1B3A4B]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-[#1B3A4B] text-[13px] leading-snug mb-1">{t(p.labelKey)}</p>
                <p className="text-[#6B7280] text-[12px] leading-relaxed hidden sm:block">{t(p.descKey)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
