"use client";

import Link from "next/link";

type ButtonVariant = "primary" | "secondary" | "danger" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--btn-primary2)] text-white hover:bg-[var(--btn-hover)] focus:ring-[var(--btn-primary2)]",
  secondary:
    "bg-[var(--bg-gradient)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors border border-gray-200",
  danger:
    "bg-[var(--alert)] text-white hover:bg-[var(--alert)]/80 focus:ring-[var(--alert)]",
  outline:
    "border border-gray-300 bg-[#fafaf7] text-gray-700 hover:bg-gray-50 focus:ring-gray-300",
  ghost:
    "bg-transparent text-[var(--text-primary)] hover:bg-[var(--alert)]/20 text-[var(--alert)]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1 text-sm",
  md: "px-4 py-2 text-base",
  lg: "px-4 py-3 text-lg",
};

const baseStyles =
  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  title?: string;
}

interface ButtonAsButton extends ButtonBaseProps {
  href?: never;
  onClick?: () => void;
}

interface ButtonAsLink extends ButtonBaseProps {
  href: string;
  onClick?: never;
}

export type ButtonProps = (ButtonAsButton | ButtonAsLink) & {
  /** Rendre un Link au lieu d’un button quand href est fourni */
  as?: "button" | "link";
};

export default function Button({
  variant = "primary",
  size = "md",
  disabled = false,
  className = "",
  children,
  type = "button",
  href,
  as,
  onClick,
  ...rest
}: ButtonProps) {
  const classes = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`.trim();

  if (as === "link" && href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={classes}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}
