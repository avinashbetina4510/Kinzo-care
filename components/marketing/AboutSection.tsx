"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Target, Eye, Users, Building2 } from "lucide-react";

type TabId = "about" | "legacy" | "leadership" | "vision" | "pillars";

const tabs: { id: TabId; label: string }[] = [
  { id: "about",      label: "About"       },
  { id: "legacy",     label: "Legacy"      },
  { id: "leadership", label: "Leadership"  },
  { id: "vision",     label: "Vision"      },
  { id: "pillars",    label: "Our Pillars" },
];

const pillars = [
  {
    icon: Heart,
    title: "Presence Over Process",
    body: "Healthcare at its best is a human act. The connector who stays in the waiting room matters as much as the prescription.",
    color: "bg-orange-50",
    iconColor: "text-[#E87722]",
  },
  {
    icon: Target,
    title: "Dignity in Every Visit",
    body: "Patients are not tasks to be managed. They are people who deserve patience, respect, and unhurried attention.",
    color: "bg-teal-50",
    iconColor: "text-[#2AB5A0]",
  },
  {
    icon: Eye,
    title: "Reliability Families Can Count On",
    body: "When a family trusts us with someone they love, that trust is not abstract. It is a commitment we carry from doorstep to doorstep.",
    color: "bg-[#E8EEF2]",
    iconColor: "text-[#1B3A4B]",
  },
  {
    icon: Building2,
    title: "Honest, Accountable Service",
    body: "We do not over-promise. We say exactly what we will do, we do it, and when something goes wrong we say so.",
    color: "bg-orange-50",
    iconColor: "text-[#E87722]",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function AboutSection() {
  const [activeTab, setActiveTab] = useState<TabId>("about");

  return (
    <section id="about" className="bg-white py-20 lg:py-28 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section label */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="label-flanked mb-4">About KinZo Care</div>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1B3A4B] leading-tight tracking-tight max-w-3xl mx-auto">
            Why We Built KinZo Care
          </h2>
        </motion.div>

        {/* Tab switcher: horizontal pill tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-[#E87722] text-white shadow-lg shadow-orange-900/20"
                  : "bg-[#F8F9FA] text-[#6B7280] hover:text-[#1B3A4B] border border-[#E5E7EB]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">

          {/* ── About ── */}
          {activeTab === "about" && (
            <motion.div
              key="about"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center mb-14">
                <div>
                  <p className="text-[#1A1A2E] text-base sm:text-lg leading-relaxed mb-5">
                    Every day in India, elderly patients go to hospitals alone. They wait in queues they do not understand,
                    navigate departments they have never seen, and return home exhausted. Sometimes confused about what the
                    doctor actually said.
                  </p>
                  <p className="text-[#1A1A2E] text-base sm:text-lg leading-relaxed mb-5">
                    Meanwhile, their children are in offices, on planes, or in other cities, carrying the guilt of not
                    being there, and the anxiety of not knowing what is happening.
                  </p>
                  <p className="text-[#1A1A2E] text-base sm:text-lg leading-relaxed mb-5">
                    This is not a niche problem. It is a daily reality for millions of families across India.
                    And yet, no organized, accountable service existed to solve it: until KinZo Care.
                  </p>
                  <p className="text-[#1B3A4B] font-semibold text-base sm:text-lg leading-relaxed">
                    We built KinZo Care because we believe that going to a hospital should never have to mean going alone.
                  </p>
                </div>

                {/* Two images */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative rounded-[20px] overflow-hidden h-48">
                    <Image
                      src="/senior_woman.png"
                      alt="An elderly patient receiving care and support"
                      fill
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-white font-semibold text-xs leading-snug">For Patients</p>
                      <p className="text-white/70 text-[10px]">Safe, supported, never alone</p>
                    </div>
                  </div>
                  <div className="relative rounded-[20px] overflow-hidden h-48">
                    <Image
                      src="/nri_daughter.png"
                      alt="Family member staying connected to a hospital visit from abroad"
                      fill
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1B3A4B]/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-white font-semibold text-xs leading-snug">For Families</p>
                      <p className="text-white/70 text-[10px]">Peace of mind, wherever you are</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Legacy ── */}
          {activeTab === "legacy" && (
            <motion.div
              key="legacy"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="max-w-3xl mx-auto"
            >
              <h3 className="text-2xl font-bold text-[#1B3A4B] mb-6">Where This Began</h3>
              <p className="text-[#6B7280] text-base leading-relaxed mb-6">
                The idea for KinZo Care came from a very real and very common experience: watching elderly patients navigate
                hospitals alone while their families were too far away to help. The gap between needing support and having
                no organised, trustworthy source of it was the founding insight.
              </p>
              <p className="text-[#6B7280] text-base leading-relaxed">
                KinZo Care was started in Hyderabad with a simple belief: that no patient should have to face a hospital
                visit alone, and no family should be left wondering what is happening. Our story is still being written,
                one visit at a time.
              </p>
            </motion.div>
          )}

          {/* ── Leadership ── */}
          {activeTab === "leadership" && (
            <motion.div
              key="leadership"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <h3 className="text-2xl font-bold text-[#1B3A4B] mb-3 text-center">The People Behind KinZo Care</h3>

              <div className="max-w-2xl mx-auto text-center bg-[#F8F9FA] rounded-[32px] border border-[#E5E7EB] p-10">
                <div className="w-16 h-16 rounded-full bg-[#1B3A4B] flex items-center justify-center mx-auto mb-6">
                  <Users size={28} className="text-[#2AB5A0]" />
                </div>
                <h4 className="text-lg font-bold text-[#1B3A4B] mb-3">Built by people who have been in your position</h4>
                <p className="text-[#6B7280] text-sm leading-relaxed mb-6">
                  KinZo Care was founded by a small team with first-hand experience of the anxiety of being far from a
                  parent who needed medical care. We are operators, not investors. Every decision we make is
                  grounded in what we would want for our own families.
                </p>
                <p className="font-serif italic text-[#2AB5A0] text-sm">
                  &ldquo;We build quietly and measure in impact.&rdquo;
                </p>
              </div>
            </motion.div>
          )}

          {/* ── Vision ── */}
          {activeTab === "vision" && (
            <motion.div
              key="vision"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="max-w-3xl mx-auto"
            >
              <h3 className="text-2xl font-bold text-[#1B3A4B] mb-6 text-center">Where We Are Going</h3>
              <p className="text-[#6B7280] text-base leading-relaxed mb-6 text-center">
                A future where every patient, regardless of how alone they are, how far their family is, or how complex
                the hospital, has access to a trusted, capable person by their side.
              </p>
              <p className="text-[#6B7280] text-base leading-relaxed text-center">
                We are building the infrastructure for that future: verified connectors, trained and city-matched,
                available across India. We are starting in Hyderabad and expanding thoughtfully: quality before scale.
              </p>
            </motion.div>
          )}

          {/* ── Our Pillars ── */}
          {activeTab === "pillars" && (
            <motion.div
              key="pillars"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <h3 className="text-2xl font-bold text-[#1B3A4B] mb-3 text-center">What We Stand For</h3>
              <p className="text-[#6B7280] text-base text-center mb-10 max-w-xl mx-auto leading-relaxed">
                Four commitments that guide every booking, every connector, and every visit.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
                {pillars.map((p, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.08 }}
                    whileHover={{ y: -4, boxShadow: "0 20px 60px rgba(0,0,0,0.14)" }}
                    className="card-3d neumorph-card-white p-6"
                  >
                    <div className={`w-11 h-11 rounded-xl ${p.color} neumorph-icon flex items-center justify-center mb-4`}>
                      <p.icon size={22} className={p.iconColor} strokeWidth={1.75} />
                    </div>
                    <h4 className="font-bold text-[#1B3A4B] text-base mb-2">{p.title}</h4>
                    <p className="text-[#6B7280] text-sm leading-relaxed">{p.body}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

        </AnimatePresence>

      </div>
    </section>
  );
}
