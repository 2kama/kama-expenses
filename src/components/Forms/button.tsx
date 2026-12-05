import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline";
type Size = "md" | "sm";

const variants: Record<Variant, string> = {
  primary: "bg-foreground font-medium text-background hover:opacity-90",
  secondary: "font-medium hover:bg-black/5 dark:hover:bg-white/10",
  outline: "border border-line bg-surface font-medium hover:bg-black/5 dark:hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  md: "h-10 px-4",
  sm: "h-9 px-3",
};

type SharedProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type ButtonProps = SharedProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonLinkProps = SharedProps & {
  href: string;
};

function buttonClassName(variant: Variant, size: Size, className?: string) {
  return [
    "inline-flex items-center justify-center rounded-lg text-sm transition-colors disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps | ButtonLinkProps) {
  const classNames = buttonClassName(variant, size, className);

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classNames}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classNames} {...props}>
      {children}
    </button>
  );
}
