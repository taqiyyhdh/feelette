import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/lib/cx";

type ButtonVariant = "primary" | "secondary" | "danger";
type ButtonSize = "lg" | "md";

type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
};

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-btn text-btn-text",
  secondary: "border-[1.5px] border-line bg-card text-ink",
  danger: "bg-danger text-danger-text",
};

const SIZE: Record<ButtonSize, string> = {
  lg: "h-[54px] px-7 text-[22px]",
  md: "h-[50px] px-6 text-xl",
};

// dipakai juga oleh <Link> yang harus tampil seperti tombol
export function buttonClasses({
  variant = "primary",
  size = "lg",
  fullWidth = false,
}: ButtonStyle = {}): string {
  return cx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-hand leading-none",
    "transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line",
    VARIANT[variant],
    SIZE[size],
    fullWidth && "w-full",
  );
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & ButtonStyle;

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClasses({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}
