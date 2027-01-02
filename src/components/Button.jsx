import clsx from "clsx";

const VARIANTS = {
  primary: "bg-accent px-5 text-on-accent hover:bg-accent-deep active:bg-accent-deep",
  secondary: "border-2 border-ink px-5 text-ink hover:bg-ink/10 active:bg-ink/10",
  plain: "underline underline-offset-4 hover:decoration-2",
};

export const buttonClass = (variant, className) =>
  clsx(
    "inline-flex min-h-13 items-center justify-center gap-2.5 rounded-xl text-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    className,
  );

export default function Button({ variant = "primary", className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function IconButton({ label, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx("grid size-12 shrink-0 place-items-center rounded-full", className)}
      {...props}
    />
  );
}
