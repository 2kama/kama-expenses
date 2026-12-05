import { useId, type InputHTMLAttributes } from "react";

const inputClassName =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-foreground";

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={[inputClassName, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helperText?: string;
};

export function TextField({
  label,
  helperText,
  id,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      {label ? (
        <label htmlFor={fieldId} className="text-muted">
          {label}
        </label>
      ) : null}
      <TextInput id={fieldId} {...props} />
      {helperText ? (
        <span className="text-xs text-zinc-500">{helperText}</span>
      ) : null}
    </div>
  );
}
