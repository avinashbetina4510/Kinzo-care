import { Minus } from "lucide-react";
import { STATUS_CONFIG } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "#6B7280", bg: "#F3F4F6", icon: Minus };
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      {status === "IN_PROGRESS" ? (
        <span className="relative flex w-1.5 h-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ backgroundColor: cfg.color }} />
          <span className="relative inline-flex rounded-full w-1.5 h-1.5" style={{ backgroundColor: cfg.color }} />
        </span>
      ) : <Icon size={10} />}
      {cfg.label}
    </span>
  );
}
