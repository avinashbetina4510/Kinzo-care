"use client";

import { useRef } from "react";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { UserCheck, DoorOpen, ClipboardList, Home } from "lucide-react";

const cards = [
  {
    icon: UserCheck,
    fear: "Who is coming?",
    title: "You Know Who Is Coming Before They Arrive",
    body: "Before your connector rings the bell, you have their name and verification status. There are no strangers at your door, only someone you are already expecting.",
    iconBg: "bg-orange-50",
    iconColor: "text-[#E87722]",
    accent: "#E87722",
  },
  {
    icon: DoorOpen,
    fear: "How do I get there?",
    title: "The Hardest Part Is Already Handled",
    body: "Arranging transport on a hospital morning is stressful. Your connector arrives at your door with the ride arranged and the route planned. You only need to be ready to step out.",
    iconBg: "bg-teal-50",
    iconColor: "text-[#2AB5A0]",
    accent: "#2AB5A0",
  },
  {
    icon: ClipboardList,
    fear: "I won't understand the process.",
    title: "Every Queue and Counter, Handled",
    body: "Registration. Billing. Pharmacy. Each consultation room. Your connector knows where to go at each step. You sit. They navigate. Nothing is left for you to figure out alone.",
    iconBg: "bg-[#E8EEF2]",
    iconColor: "text-[#1B3A4B]",
    accent: "#1B3A4B",
  },
  {
    icon: Home,
    fear: "Will my family know I'm okay?",
    title: "Home Safe. Your Family Already Knows.",
    body: "Your connector stays until you are inside and comfortable. The moment you are settled, your family receives the message they have been waiting for.",
    iconBg: "bg-orange-50",
    iconColor: "text-[#E87722]",
    accent: "#E87722",
  },
];

function TiltCard({ card, index }: { card: typeof cards[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 200, damping: 20 });
  const y = useSpring(rawY, { stiffness: 200, damping: 20 });

  const rotateX = useTransform(y, [-60, 60], [6, -6]);
  const rotateY = useTransform(x, [-60, 60], [-6, 6]);

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current!.getBoundingClientRect();
    rawX.set(e.clientX - rect.left - rect.width  / 2);
    rawY.set(e.clientY - rect.top  - rect.height / 2);
  }

  function onMouseLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{ rotateX, rotateY, transformStyle: "preserve-3d", transformPerspective: 900 }}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.55, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-[28px] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[#E5E7EB] hover:shadow-[0_20px_60px_rgba(0,0,0,0.16)] transition-shadow duration-300 flex flex-col gap-4 group cursor-default"
    >
      {/* Lifted icon */}
      <div
        style={{ transform: "translateZ(24px)" }}
        className={`w-11 h-11 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0`}
      >
        <card.icon size={22} className={card.iconColor} strokeWidth={1.75} />
      </div>

      {/* Fear tag */}
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]/70">
        &ldquo;{card.fear}&rdquo;
      </p>

      {/* Benefit headline */}
      <h3
        style={{ transform: "translateZ(12px)" }}
        className="font-bold text-[#1B3A4B] text-base leading-snug group-hover:text-[#E87722] transition-colors duration-200"
      >
        {card.title}
      </h3>

      {/* Body */}
      <p className="text-[#6B7280] text-sm leading-relaxed">
        {card.body}
      </p>

      {/* Accent bottom bar */}
      <div
        className="mt-auto h-[3px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(90deg, ${card.accent}, transparent)` }}
      />
    </motion.div>
  );
}

export default function ServiceCards() {
  return (
    <section id="services" className="bg-[#F8F9FA] py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-5"
        >
          <span className="inline-block text-[#2AB5A0] text-xs font-bold uppercase tracking-[0.18em] mb-3">
            What We Actually Do
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1B3A4B] leading-tight">
            A Familiar Face in an Unfamiliar Place.
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-2xl mx-auto text-center mb-14"
        >
          <p className="text-[#6B7280] text-lg leading-relaxed">
            Hospital visits are not just medical. They are exhausting, confusing, and often lonely.
            The waiting rooms, the counters, the questions you cannot answer: none of that should fall on you alone.
          </p>
          <p className="text-[#1B3A4B] font-semibold mt-3 text-base">
            From your doorstep to the doctor, and safely home. We are there the whole way.
          </p>
        </motion.div>

        {/* 3D tilt cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card, i) => (
            <TiltCard key={card.title} card={card} index={i} />
          ))}
        </div>

      </div>
    </section>
  );
}
