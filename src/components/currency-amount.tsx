import { currencySymbols } from "@/utils/constants";

export function formatMoneyNumber(amount: number) {
  const value = Number.isFinite(amount) ? amount : 0;

  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function CurrencyAmount({
  amount,
  currency,
}: {
  amount: number;
  currency: string;
}) {
  const formatted = formatMoneyNumber(amount);
  const symbol = currencySymbols[currency as keyof typeof currencySymbols];
  const mark = symbol || currency.trim();

  return (
    <>
      {mark ? (
        <sup className="relative -top-[0.45em] align-baseline text-[0.65em] leading-none text-foreground">
          {mark}
        </sup>
      ) : null}
      {formatted}
    </>
  );
}
