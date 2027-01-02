import { useState } from "react";
import { buttonClass } from "./Button.jsx";
import Sheet from "./Sheet.jsx";

// The logo carries the credit. Tapping it turns the print over.
export default function BrandMark() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="-m-1 flex items-center gap-3 rounded-lg p-1 text-left" onClick={() => setOpen(true)}>
        <svg width="38" height="44" viewBox="0 0 38 44" aria-hidden="true">
          <g transform="rotate(-6 19 24)">
            <rect x="4" y="8" width="30" height="34" rx="1.5" fill="#fff" />
            <rect x="7" y="11" width="24" height="25" fill="#10312b" />
            <path d="M15.5 17.5v12l10-6z" fill="#f6bd2f" />
          </g>
          <circle cx="18" cy="7" r="6" fill="#cf3224" />
        </svg>
        <span>
          <span className="block font-brand text-2xl leading-none font-extrabold [font-synthesis:none]">Photu</span>
          <span className="block text-base leading-tight whitespace-nowrap text-soft">by @gohelboy</span>
        </span>
      </button>
      <Sheet open={open} title="Made by @gohelboy" onClose={() => setOpen(false)}>
        <p>Photu makes printed photos play a video.</p>
        <div className="mt-5 grid gap-2.5">
          <a className={buttonClass("primary")} href="https://www.instagram.com/gohelboy/" target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a className={buttonClass("secondary")} href="https://dwarkesh.vercel.app" target="_blank" rel="noreferrer">
            dwarkesh.vercel.app
          </a>
        </div>
      </Sheet>
    </>
  );
}
