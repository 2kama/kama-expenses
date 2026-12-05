import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
  border?: boolean;
  isError?: boolean;
};

export function IconButton({
  label,
  children,
  className,
  type = "button",
  border = true,
  isError = false,
  ...props
}: IconButtonProps) {
  return (
    <span className="group relative inline-flex">
      <button
        type={type}
        aria-label={label}
        className={[
          "flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-60",
          border ? "border border-line bg-surface" : "",
          isError
            ? "text-red-600 enabled:hover:bg-red-600/10 dark:text-red-400 dark:enabled:hover:bg-red-400/15"
            : "enabled:hover:bg-black/5 dark:enabled:hover:bg-white/10",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
