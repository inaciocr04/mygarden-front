"use client";

type AlertVariant = "error" | "success" | "warning" | "info";

const variantStyles: Record<AlertVariant, string> = {
  error:
    "bg-[var(--alert)]/20 text-[var(--text-primary)] border border-[var(--alert)]",
  success:
    "bg-[var(--notif-success-bg)] text-[var(--notif-success-text)] border border-[var(--success)]",
  warning:
    "bg-[var(--notif-warning-bg)] text-[var(--notif-warning-text)] border border-[var(--warning)]",
  info: "bg-[var(--notif-info-bg)] text-[var(--notif-info-text)] border border-[var(--info)]",
};

interface AlertProps {
  children: React.ReactNode;
  variant?: AlertVariant;
  className?: string;
  title?: string;
}

export default function Alert({
  children,
  variant = "error",
  className = "",
  title,
}: AlertProps) {
  const base = "rounded-md p-3 text-sm";
  const v = variantStyles[variant];

  return (
    <div
      role="alert"
      className={`${base} ${v} ${className}`.trim()}
    >
      {title && <strong className="block mb-1">{title}</strong>}
      {children}
    </div>
  );
}
