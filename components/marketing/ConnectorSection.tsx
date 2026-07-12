"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ShieldCheck, Languages, Star, Handshake } from "lucide-react";

const traits = [
  { icon: ShieldCheck, title: "Identity Verified", body: "Background-verified before every visit. You receive their name in advance. No surprises." },
  { icon: Languages,   title: "They Speak Your Language", body: "We match your connector to the language you are most comfortable in. In a hospital, being misunderstood is not an option." },
  { icon: Star,        title: "Hospital Navigation Trained", body: "They know the counters, the departments, the queues. You do not have to figure any of it out alone." },
  { icon: Handshake,   title: "Present. Patient. Unhurried.", body: "A connector does not drop you at the door. They stay through every waiting room, every counter, until you are home." },
];

export default function ConnectorSection() {
  return (
    <section id="connectors" className="bg-[#F8F9FA] py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.6 }} className="text-center mb-5">
          <div className="label-flanked mb-4">Our Connectors</div>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1B3A4B] leading-tight tracking-tight">
            The Person Who Shows Up Matters.
          </h2>
        </motion.div>

        <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center text-[#6B7280] text-lg max-w-2xl mx-auto mb-16 leading-relaxed">
          The most important part of this service is not the logistics.
          It is the human being who walks through that hospital with your parent.
          That person must be trustworthy, capable, and genuinely caring.
        </motion.p>

        {/* Split layout: images left, traits right */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center mb-16">

          {/* Images — two landscape cards stacked vertically (desktop) */}
          <motion.div initial={{ opacity: 0, x: -28 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.65 }}
            className="hidden lg:flex flex-col gap-5">

            {/* Hospital image — full landscape ratio, no cropping */}
            <div className="relative rounded-[28px] overflow-hidden shadow-[0_16px_48px_rgba(0,0,0,0.14)]">
              <Image src="/connector_hospital.png" alt="KinZo Care connector navigating the hospital with a patient"
                width={1456} height={816} className="w-full h-auto block" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/50 to-transparent" />
            </div>

            {/* Home image — crops out blank left panel, shows the people */}
            <div className="relative rounded-[28px] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.18)] border-4 border-white aspect-video">
              <Image src="/connector_home.png" alt="KinZo Care connector completing a home visit with patient and family"
                fill className="object-cover" style={{ objectPosition: "75% center" }} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/50 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <span className="inline-block bg-[#2AB5A0] text-white text-[11px] font-bold px-3 py-1.5 rounded-full">Supported. Every Step.</span>
              </div>
            </div>
          </motion.div>

          {/* Mobile: stacked landscape images */}
          <div className="flex flex-col gap-4 lg:hidden">
            {/* Hospital — full ratio */}
            <div className="relative rounded-[20px] overflow-hidden shadow-md">
              <Image src="/connector_hospital.png" alt="KinZo connector at hospital"
                width={1456} height={816} className="w-full h-auto block" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/50 to-transparent" />
            </div>
            {/* Home — crop blank panel */}
            <div className="relative rounded-[20px] overflow-hidden aspect-video shadow-md">
              <Image src="/connector_home.png" alt="KinZo connector home visit"
                fill className="object-cover" style={{ objectPosition: "75% center" }} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/50 to-transparent" />
            </div>
          </div>

          {/* Traits */}
          <motion.div initial={{ opacity: 0, x: 28 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.65, delay: 0.1 }}
            className="space-y-5">
            {traits.map((t, i) => (
              <motion.div key={t.title}
                initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.45, delay: 0.1 + i * 0.09 }}
                className="flex gap-4 p-5 rounded-[24px] bg-white border border-[#EAECF0] hover:border-[#2AB5A0]/30 hover:shadow-[0_8px_32px_rgba(0,0,0,0.07)] transition-all duration-300 group">
                <div className="w-11 h-11 rounded-[14px] bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0 group-hover:bg-teal-50 transition-colors">
                  <t.icon size={20} className="text-[#2AB5A0]" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="font-bold text-[#1B3A4B] text-[14px] mb-1 group-hover:text-[#E87722] transition-colors">{t.title}</h3>
                  <p className="text-[#6B7280] text-[13px] leading-relaxed">{t.body}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Pull quote */}
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-white border border-[#D6EBE7] rounded-[40px] p-10 lg:p-14 text-center shadow-[0_8px_40px_rgba(27,58,75,0.07)]">
          <div className="w-10 h-10 rounded-full bg-[#2AB5A0]/12 flex items-center justify-center mx-auto mb-5">
            <span className="text-[#2AB5A0] text-2xl font-serif leading-none">&ldquo;</span>
          </div>
          <p className="font-serif italic text-[#1B3A4B] text-xl sm:text-2xl lg:text-[1.65rem] leading-relaxed max-w-2xl mx-auto">
            They know your name, your hospital, and your language before they ring your bell.
          </p>
          <p className="text-[#9CA3AF] text-xs mt-5 uppercase tracking-[0.2em] font-semibold">
            Every KinZo Connector. Every visit.
          </p>
        </motion.div>

      </div>
    </section>
  );
}
