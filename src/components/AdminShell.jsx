import { ChevronLeft, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import BrandMark from "./BrandMark.jsx";
import Button from "./Button.jsx";
import CreditFooter from "./CreditFooter.jsx";

export default function AdminShell({ children, onLogout, backTo, backLabel }) {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-card/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="page-gutter flex items-center justify-between gap-3 py-3">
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
          <div className="flex items-center gap-2">
            {backTo ? (
              <Link
                to={backTo}
                className="inline-flex min-h-12 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink no-underline hover:bg-paper-2"
              >
                <ChevronLeft size={18} aria-hidden="true" />
                {backLabel}
              </Link>
            ) : null}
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
        </div>
      </header>
      <main className="page-gutter flex min-h-[calc(100dvh-73px)] flex-col py-5 pb-[calc(20px+env(safe-area-inset-bottom))] scroll-pb-28 sm:py-8">
        {children}
        <CreditFooter />
      </main>
    </div>
  );
}
