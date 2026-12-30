import { ChevronLeft, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import BrandMark from "./BrandMark.jsx";
import Button from "./Button.jsx";
import CreditFooter from "./CreditFooter.jsx";

export default function AdminShell({
  children,
  onLogout,
  backTo,
  backLabel,
  title,
}) {
  return (
    <div className="min-h-dvh bg-paper">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="page-gutter flex items-center justify-between gap-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {backTo ? (
              <Link
                to={backTo}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full text-ink no-underline hover:bg-paper-2"
                aria-label={backLabel || "Back"}
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/"
                className="min-w-0 no-underline text-ink"
                aria-label="AR Photo Magnet home"
              >
                <span className="sm:hidden">
                  <BrandMark compact />
                </span>
                <span className="hidden sm:block">
                  <BrandMark />
                </span>
              </Link>
            )}
            {title ? (
              <p className="truncate text-sm font-semibold text-muted sm:hidden">
                {title}
              </p>
            ) : null}
          </div>
          <Button
            variant="secondary"
            className="px-3 sm:px-5"
            onClick={onLogout}
            aria-label="Sign out"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>
      <main
        id="main"
        className="page-gutter flex min-h-[calc(100dvh-68px)] flex-col py-5 pb-[calc(20px+env(safe-area-inset-bottom))] scroll-pb-28 sm:py-8"
      >
        {children}
        <CreditFooter />
      </main>
    </div>
  );
}
