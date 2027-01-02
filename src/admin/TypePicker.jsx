import { useEffect, useRef, useState } from "react";
import { GROUPS } from "../eventTypes.js";

// A small sample of the page guests will see.
function TypeTile({ type }) {
  return (
    <span
      data-look={type.id}
      className="relative flex h-24 flex-col justify-end overflow-hidden rounded-lg bg-enamel text-ink inset-ring-2 inset-ring-ink/15"
    >
      <span className="decor absolute inset-x-0 top-0 [--decor-height:52px]" />
      <span className="px-1.5 pb-2.5 font-display text-[15px] @md:px-2 @md:text-base leading-[1.05] font-extrabold [font-synthesis:none]">{type.label}</span>
    </span>
  );
}

const groupOf = (id) => GROUPS.find((group) => group.types.some((type) => type.id === id));

// Brings the chosen one into view without moving the page.
function centre(row, selector) {
  const item = row.querySelector(selector);
  if (item) row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
}

// One group at a time. Until the name or the host says what it is, value is
// empty and nothing is marked.
export default function TypePicker({ value, onChange }) {
  const [browsing, setBrowsing] = useState(null);
  const group = browsing || groupOf(value) || GROUPS[0];
  const groups = useRef(null);
  const tiles = useRef(null);
  // A new name or choice brings its own group back.
  useEffect(() => setBrowsing(null), [value]);
  useEffect(() => {
    // A sheet has no size yet while it is opening, so this waits for it.
    const frame = requestAnimationFrame(() => {
      centre(groups.current, "[aria-pressed=true]");
      if (tiles.current.querySelector(":checked")) centre(tiles.current, "label:has(:checked)");
      else tiles.current.scrollTo({ left: 0 });
    });
    return () => cancelAnimationFrame(frame);
  }, [value, group]);

  return (
    <fieldset className="@container min-w-0">
      <legend className="font-bold">What guests will see</legend>
      <div ref={groups} className="relative -mx-5 mt-1 flex gap-1 overflow-x-auto px-5 py-1 [scrollbar-width:none] @md:mx-0 @md:flex-wrap @md:px-0">
        {GROUPS.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={item === group}
            onClick={() => setBrowsing(item)}
            className="min-h-11 shrink-0 rounded-full px-3.5 text-base font-bold text-soft transition-colors first:-ml-0.5 hover:bg-ink/10 aria-pressed:bg-ink aria-pressed:text-enamel"
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        ref={tiles}
        className="relative -mx-5 mt-1 grid auto-cols-[110px] grid-flow-col grid-rows-2 gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] @md:mx-0 @md:auto-cols-auto @md:grid-flow-row @md:grid-cols-4 @md:grid-rows-none @md:px-1"
      >
        {group.types.map((type) => (
          <label
            key={type.id}
            className="block cursor-pointer rounded-lg has-checked:outline-3 has-checked:outline-offset-1 has-checked:outline-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name="event-type"
              value={type.id}
              checked={value === type.id}
              onChange={() => onChange(type.id)}
              className="sr-only"
            />
            <TypeTile type={type} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
