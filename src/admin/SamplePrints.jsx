import { Play } from "lucide-react";

const SAMPLES = [
  { look: "wedding", place: "left-0 top-6 -rotate-4" },
  { look: "diwali", place: "right-0 top-0 rotate-3" },
  { look: "birthday", place: "bottom-0 left-[27%] rotate-1" },
];

// Three prints on the fridge door, each from a different celebration.
export default function SamplePrints({ className }) {
  return (
    <div className={`relative w-72 max-w-full lg:w-auto ${className}`} aria-hidden="true">
      {SAMPLES.map(({ look, place }, index) => (
        <div key={look} data-look={look} className={`absolute aspect-4/5 h-[64%] lg:h-[56%] ${place}`}>
          <div className="snap relative size-full" style={{ "--order": index }}>
            <div className="print relative grid size-full place-items-center overflow-hidden bg-enamel text-ink lg:border-8">
              <div className="decor absolute inset-x-0 top-0 [--decor-height:28%]" />
              <Play className="size-[30%]" fill="currentColor" strokeWidth={0} />
            </div>
            <span className="magnet absolute -top-2 left-1/2 -translate-x-1/2 max-lg:[--pin-size:24px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
