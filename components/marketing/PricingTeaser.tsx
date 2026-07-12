"use client";

import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

const included = [
  "Background-verified Health Connector assigned to you",
  "Ride arrangement from your door to the hospital",
  "Navigation through registration, billing, pharmacy, consultations",
  "Real-time WhatsApp updates sent to your family",
  "Local language support throughout the visit",
  "Safely home confirmation the moment you are settled",
];

const whatsappSvg = (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
  </svg>
);

export default function PricingTeaser() {
  return (
    <section id="pricing" className="bg-white py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-6"
        >
          <div className="label-flanked mb-4">Plans and Pricing</div>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1B3A4B] leading-tight tracking-tight">
            Plans and Single-Visit Packages Available
          </h2>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center text-[#6B7280] text-base sm:text-lg max-w-2xl mx-auto mb-14 leading-relaxed"
        >
          Compare it to taking leave, arranging transport, navigating the hospital alone,
          and going home uncertain about what was said. KinZo Care replaces all of that
          with one conversation and one trusted person.
        </motion.p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl mx-auto">

          {/* Single Visit */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="bg-white rounded-[32px] p-8 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[#E5E7EB] flex flex-col"
          >
            <div className="mb-6">
              <span className="inline-block bg-orange-50 text-[#E87722] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
                Single Visit
              </span>
              <h3 className="text-xl font-bold text-[#1B3A4B] mb-2">
                One Visit Package
              </h3>
              <p className="text-[#6B7280] text-sm leading-relaxed">
                For a single appointment, a planned procedure, or the first time you want to experience
                what a KinZo Connector actually does. No commitment beyond this visit.
              </p>
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#1A1A2E]">
                  <CheckCircle2 size={16} className="text-[#2AB5A0] mt-0.5 shrink-0" strokeWidth={2} />
                  {item}
                </li>
              ))}
            </ul>

            <a
              href="https://wa.me/919492062113?text=Hi%20KinZo%20Care%2C%20I%27d%20like%20to%20know%20the%20pricing%20for%20a%20single%20visit."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1aab52] text-white font-semibold px-6 py-3.5 rounded-[24px] transition-all duration-200 hover:scale-105 text-sm w-full"
            >
              {whatsappSvg}
              Ask Us for Pricing
            </a>
          </motion.div>

          {/* Monthly Care Plan */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="bg-white rounded-[32px] p-8 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border-2 border-[#2AB5A0] flex flex-col relative"
          >
            <span className="absolute -top-4 left-6 bg-[#2AB5A0] text-white text-[11px] font-bold px-4 py-1.5 rounded-full uppercase tracking-wider shadow-sm">
              Recommended for Regular Patients
            </span>

            <div className="mb-6 pt-2">
              <span className="inline-block bg-teal-50 text-[#2AB5A0] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
                Monthly Care Plan
              </span>
              <h3 className="text-xl font-bold text-[#1B3A4B] mb-2">
                Monthly Care Plan
              </h3>
              <p className="text-[#6B7280] text-sm leading-relaxed">
                Designed for patients with recurring appointments: dialysis, chemotherapy, cardiac follow-ups,
                or any condition that brings you back to the hospital every few weeks. Consistency matters.
                The same trusted connector, month after month.
              </p>
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {included.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#1A1A2E]">
                  <CheckCircle2 size={16} className="text-[#2AB5A0] mt-0.5 shrink-0" strokeWidth={2} />
                  {item}
                </li>
              ))}
              <li className="flex items-start gap-2.5 text-sm font-semibold text-[#2AB5A0]">
                <CheckCircle2 size={16} className="text-[#2AB5A0] mt-0.5 shrink-0" strokeWidth={2} />
                Multiple visits per month. Better value, same standard.
              </li>
              <li className="flex items-start gap-2.5 text-sm font-semibold text-[#2AB5A0]">
                <CheckCircle2 size={16} className="text-[#2AB5A0] mt-0.5 shrink-0" strokeWidth={2} />
                Continuity: your connector learns your routine.
              </li>
            </ul>

            <a
              href="/#contact"
              className="inline-flex items-center justify-center bg-[#E87722] hover:bg-[#C85F0F] text-white font-semibold px-6 py-3.5 rounded-[24px] transition-all duration-200 hover:scale-105 text-sm w-full shadow-lg shadow-orange-900/20"
            >
              Talk to Us About a Plan
            </a>
          </motion.div>

        </div>

        {/* Reassurance note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="text-center mt-10"
        >
          <p className="text-[#6B7280] text-sm leading-relaxed max-w-lg mx-auto">
            Not sure which option is right for you? Call us on{" "}
            <a href="tel:+919492062113" className="text-[#E87722] font-semibold hover:underline">
              +91 94920 62113
            </a>{" "}
            and we will help you decide, honestly, with no pressure.
          </p>
        </motion.div>

      </div>
    </section>
  );
}
