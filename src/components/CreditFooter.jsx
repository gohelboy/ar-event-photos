import { cn } from "../lib/cn.js";

const INSTAGRAM_URL = "https://www.instagram.com/gohelboy/";
const SITE_URL = "https://dwarkesh.vercel.app";

export default function CreditFooter({ overlay = false, className }) {
  return (
    <footer
      className={cn(
        overlay
          ? "credit-footer-overlay"
          : "mt-auto pt-6 text-center text-sm leading-6 text-muted",
        className,
      )}
    >
      <span>Made by </span>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noreferrer noopener"
        className="underline underline-offset-4"
      >
        @gohelboy
      </a>
      <span> · </span>
      <a
        href={SITE_URL}
        target="_blank"
        rel="noreferrer noopener"
        className="underline underline-offset-4"
      >
        dwarkesh.vercel.app
      </a>
    </footer>
  );
}
