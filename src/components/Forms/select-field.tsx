import { useId, type ReactNode, type SelectHTMLAttributes } from "react";

const selectClassName =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-foreground";

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & {
  children: ReactNode;
};

export function SelectInput({
  className,
  children,
  ...props
}: SelectInputProps) {
  return (
    <select
      className={[selectClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </select>
  );
}

type SelectFieldProps = SelectInputProps & {
  label: string;
};

export function SelectField({
  label,
  id,
  children,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor={fieldId} className="text-muted">
        {label}
      </label>
      <SelectInput id={fieldId} {...props}>
        {children}
      </SelectInput>
    </div>
  );
}
