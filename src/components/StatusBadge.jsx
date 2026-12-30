import { CheckCircle2, CircleDashed } from "lucide-react";
import { cn } from "../lib/cn.js";

export default function StatusBadge({
  ready,
  readyLabel = "Ready",
  pendingLabel = "Setup",
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
        ready ? "bg-ready/12 text-ready" : "bg-paper-2 text-muted",
      )}
    >
      {ready ? (
        <CheckCircle2 size={14} aria-hidden="true" />
      ) : (
        <CircleDashed size={14} aria-hidden="true" />
      )}
      {ready ? readyLabel : pendingLabel}
    </span>
  );
}
