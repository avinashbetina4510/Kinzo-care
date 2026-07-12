"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

const updates = [
  "Your connector has arrived at your parent's door",
  "They have reached the hospital together",
  "The appointment is complete",
  "Your parent is safely home and comfortable",
];

export default function ForFamilies() {
  return (
    <section id="families" className="bg-[#F0FDF9] section-padding overflow-hidden relative">
      {/* Decorative blurs */}
      <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-[#2AB5A0]/8 blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full bg-[#E87722]/6 blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="container-kinzo relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center">

          {/* Text side */}
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65 }}
          >
            {/* Contextual photo */}
            <div className="relative rounded-[28px] overflow-hidden mb-8 shadow-[0_16px_48px_rgba(27,58,75,0.15)]">
              <Image
                src="/family_update.png"
                alt="Daughter at work receiving a real-time KinZo Care update on her phone"
                width={1456} height={816}
                className="w-full h-auto block"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/40 to-transparent" />
            </div>

            <span className="section-label">For Families</span>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1B3A4B] leading-tight mb-6">
              Can&apos;t Be There for Their Hospital Visit?{" "}
              <span className="text-[#E87722]">We Will Be. Every Step.</span>
            </h2>

            <p className="text-[#4A6070] text-base leading-relaxed mb-5">
              You are in Bangalore. In London. In a meeting you cannot leave.
              And somewhere across the city, or across the country, your parent
              is navigating a hospital appointment alone. That feeling does not go
              away just because you cannot do anything about it.
            </p>

            <p className="text-[#4A6070] text-base leading-relaxed mb-5">
              KinZo Care is what you reach for when you cannot be there yourself.
              We send a trained, verified connector directly to their door. They
              handle the hospital from start to finish. You stay informed at every
              step, via WhatsApp, in real time.
            </p>

            <p className="text-[#2AB5A0] font-semibold text-base mb-8">
              The last message you receive will be the best one:{" "}
              <span className="font-serif italic">safely home.</span>
            </p>

            {/* NRI-specific reassurance */}
            <div className="bg-white rounded-xl p-5 mb-8 border border-[#D6EBE7] shadow-sm">
              <p className="text-[#374151] text-sm leading-relaxed">
                <span className="text-[#1B3A4B] font-semibold">Booking from abroad?</span>{" "}
                You can arrange everything by WhatsApp or phone, no matter the time
                zone. International card payments accepted. You will receive your
                connector&apos;s name before they arrive at your parent&apos;s door.
              </p>
            </div>

            <a href="/#contact" className="btn-primary">
              Arrange a Visit for Your Parent
            </a>
          </motion.div>

          {/* WhatsApp live update simulation — dark card for realism */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.12 }}
          >
            <div className="bg-[#1B3A4B] rounded-2xl p-6 lg:p-8 border border-[#1B5068] shadow-[0_24px_64px_rgba(27,58,75,0.20)]">

              {/* WhatsApp header */}
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-white/10">
                <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">KinZo Care Updates</p>
                  <p className="text-white/50 text-xs">Sent to you throughout the visit</p>
                </div>
              </div>

              <p className="text-white/40 text-xs uppercase tracking-wider mb-4 font-semibold">
                What your family receives, step by step:
              </p>

              <ul className="space-y-4">
                {updates.map((update, i) => (
                  <motion.li
                    key={update}
                    initial={{ opacity: 0, x: 12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.35 + i * 0.12 }}
                    className="flex items-start gap-3"
                  >
                    <CheckCircle2 size={17} className="text-[#2AB5A0] shrink-0 mt-0.5" strokeWidth={2} />
                    <span className="text-white/80 text-sm leading-snug">{update}</span>
                  </motion.li>
                ))}
              </ul>

              {/* The final message */}
              <div className="mt-6 pt-5 border-t border-white/10">
                <div className="bg-white/10 rounded-xl p-4">
                  <p className="text-[#2AB5A0] text-sm font-medium mb-1">Final update</p>
                  <p className="text-white text-sm font-serif italic leading-relaxed">
                    &ldquo;[Patient name] is safely home and comfortable.
                    Your KinZo Care visit is complete. Thank you for trusting us.&rdquo;
                  </p>
                  <p className="text-white/40 text-xs mt-2">
                    Sent via WhatsApp the moment they are settled at home.
                  </p>
                </div>
              </div>

            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
