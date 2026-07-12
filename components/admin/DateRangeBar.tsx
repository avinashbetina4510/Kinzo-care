"use client";

import { RefreshCw } from "lucide-react";
import { DATE_RANGE_PRESETS } from "@/lib/dates";

export function DateRangeBar({ range, setRange, customFrom, setCustomFrom, customTo, setCustomTo, compare, setCompare, onRefresh }: {
  range: string; setRange: (v: string) => void;
  customFrom: string; setCustomFrom: (v: string) => void;
  customTo: string; setCustomTo: (v: string) => void;
  compare: boolean; setCompare: (v: boolean) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 mb-6">
      <div className="flex gap-1 flex-wrap">
        {DATE_RANGE_PRESETS.map((p) => (
          <button key={p.value} onClick={() => setRange(p.value)}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150
              ${range === p.value
                ? "bg-[#1B3A4B] text-white shadow-sm"
                : "bg-white border border-[#E5E7EB] text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0]"}`}>
            {p.label}
          </button>
        ))}
      </div>
      {range === "custom" && (
        <div className="flex items-center gap-2">
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[12px] focus:outline-none focus:border-[#2AB5A0]" />
          <span className="text-[#9CA3AF] text-xs">to</span>
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[12px] focus:outline-none focus:border-[#2AB5A0]" />
        </div>
      )}
      <div className="ml-auto flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <div onClick={() => setCompare(!compare)}
            className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${compare ? "bg-[#2AB5A0]" : "bg-[#E5E7EB]"}`}>
            <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${compare ? "translate-x-4" : ""}`} />
          </div>
          <span className="text-[12px] text-[#6B7280] font-medium">Compare</span>
        </label>
        <button onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[12px] text-[#374151] hover:border-[#2AB5A0] hover:text-[#2AB5A0] transition-colors">
          <RefreshCw size={12} />Refresh
        </button>
      </div>
    </div>
  );
}
