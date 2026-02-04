"use client";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  /** "default" = bg-secondary p-4 shadow-md, "elevated" = p-6 shadow-lg, "flat" = pas de shadow */
  variant?: "default" | "elevated" | "flat";
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingStyles = {
  none: "",
  sm: "p-2",
  md: "p-4",
  lg: "p-6",
};

const variantStyles = {
  default: "shadow-md",
  elevated: "shadow-lg",
  flat: "",
};

export default function Card({
  children,
  className = "",
  variant = "default",
  padding = "md",
}: CardProps) {
  const base = "rounded-lg bg-[var(--bg-secondary)]";
  const p = paddingStyles[padding];
  const v = variantStyles[variant];

  return (
    <div className={`${base} ${v} ${p} ${className}`.trim()}>
      {children}
    </div>
  );
}
