import { Aperture } from "lucide-react";
import { cn } from "../lib/cn.js";

export default function BrandMark({ compact = false, light = false }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "grid size-11 place-items-center rounded-2xl",
          light ? "bg-paper text-ink" : "bg-ink text-paper",
        )}
      >
        <Aperture size={22} strokeWidth={1.8} />
      </span>
      {compact ? null : (
        <div>
          <p className="font-display text-lg leading-none">AR Photo Magnet</p>
          <p
            className={cn(
              "mt-1 text-xs",
              light ? "text-paper/70" : "text-muted",
            )}
          >
            Photos that play a video
          </p>
        </div>
      )}
    </div>
  );
}
