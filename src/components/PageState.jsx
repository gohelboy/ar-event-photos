import CreditFooter from "./CreditFooter.jsx";

export default function PageState({ title, body, guest = false, children }) {
  return (
    <main
      className={
        guest
          ? "mx-auto flex min-h-dvh w-[min(440px,calc(100%-32px))] flex-col justify-center bg-guest px-1 py-[calc(24px+env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))] text-center text-paper"
          : "page-gutter flex min-h-dvh flex-col justify-center py-[calc(24px+env(safe-area-inset-top))]"
      }
    >
      {title ? (
        <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
      ) : null}
      {body ? (
        <p className={guest ? "mt-3 text-paper/70" : "mt-3 text-muted"}>
          {body}
        </p>
      ) : null}
      {children}
      <CreditFooter className={guest ? "text-paper/55" : undefined} />
    </main>
  );
}
