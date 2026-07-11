"use client";

import { ButtonHTMLAttributes } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
}

export function Button({
  variant = "primary",
  className = "",
  children,
  ...rest
}: Props) {
  const base =
    "relative inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 font-mono text-sm font-medium tracking-wide transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

  const variants = {
    primary:
      "bg-[var(--signal)] text-[#04120a] hover:shadow-[0_0_28px_-4px_var(--signal)] hover:-translate-y-px active:translate-y-0",
    ghost:
      "border border-[var(--line-bright)] text-[var(--text-dim)] hover:border-[var(--signal-dim)] hover:text-[var(--text)]",
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
