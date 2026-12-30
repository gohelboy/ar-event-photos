import { forwardRef } from "react";
import { cn } from "../lib/cn.js";

const VARIANTS = {
  primary:
    "bg-copper text-white hover:bg-copper-dark active:bg-copper-dark disabled:bg-copper/40",
  secondary:
    "border border-line bg-card text-ink hover:bg-paper-2 active:bg-paper-2 disabled:opacity-40",
  ghost:
    "bg-transparent text-ink hover:bg-paper-2 active:bg-paper-2 disabled:opacity-40",
  danger:
    "bg-transparent text-danger hover:bg-danger/10 active:bg-danger/10 disabled:opacity-40",
  dangerSolid:
    "bg-danger text-white hover:bg-danger/90 active:bg-danger/90 disabled:bg-danger/40",
  light: "bg-paper text-ink hover:bg-white active:bg-white disabled:opacity-40",
};

const Button = forwardRef(function Button(
  { variant = "primary", className, type = "button", children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[background-color,opacity] duration-150 touch-manipulation disabled:cursor-not-allowed",
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
