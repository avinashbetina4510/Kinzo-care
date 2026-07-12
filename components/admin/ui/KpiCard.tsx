"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

export function KpiCard({ title, value, suffix = "", icon: Icon, accent, prev, desc }: {
  title: string; value: number; suffix?: string;
  icon: LucideIcon; accent: string; prev?: number | null; desc?: string;
}) {
  const delta = prev !== undefined && prev !== null && prev > 0
    ? Math.round(((value - prev) / prev) * 100) : null;
  return (
    <motion.div whileHover={{ y: -2, boxShadow: "0 8px 24px rgba(0,0,0,0.10)" }}
      transition={{ duration: 0.15 }}
      className="bg-white rounded-2xl border border-[#E5E7EB] p-5 relative overflow-hidden"
      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
      <div className="absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl" style={{ background: accent }} />
      <div className="flex items-start justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">{title}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: accent + "18" }}>
          <Icon size={14} style={{ color: accent }} />
        </div>
      </div>
      <p className="text-3xl font-bold text-[#111827] tracking-tight leading-none mb-1">
        <AnimatedNumber value={value} suffix={suffix} />
      </p>
      {desc && <p className="text-[11px] text-[#9CA3AF] mt-1">{desc}</p>}
      {delta !== null && (
        <div className={`mt-2 inline-flex items-center gap-0.5 text-[11px] font-semibold ${delta >= 0 ? "text-emerald-600" : "text-red-500"}`}>
          {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(delta)}% vs prev
        </div>
      )}
    </motion.div>
  );
}
