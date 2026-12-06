"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CurrencyAmount,
  formatMoneyNumber,
} from "@/components/currency-amount";
import { isPermissionDenied } from "@/lib/errors";
import { getLedgerYearEntries } from "@/lib/ledgers";
import type { LedgerCategory, LedgerEntry } from "@/utils/type";

const narrowScreenQuery = "(max-width: 639px)";

function subscribeToNarrowScreen(onStoreChange: () => void) {
  const media = window.matchMedia(narrowScreenQuery);
  media.addEventListener("change", onStoreChange);

  return () => media.removeEventListener("change", onStoreChange);
}

function useNarrowScreen() {
  return useSyncExternalStore(
    subscribeToNarrowScreen,
    () => window.matchMedia(narrowScreenQuery).matches,
    () => false,
  );
}

const monthLabels = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type ChartKind = "pie" | "bar";
type ChartRange = "month" | "year";
type Segment = {
  key: string;
  name: string;
  color: string;
  amount: number;
};
type BarPoint = {
  label: string;
  [key: string]: string | number;
};

function categoryIdentity(category: string, categories: LedgerCategory[]) {
  const match = categories.find(
    (item) => item.id === category || item.categoryName === category,
  );

  if (match) {
    return { key: match.id, name: match.categoryName, color: match.color };
  }

  if (category) {
    return { key: category, name: category, color: "#a1a1aa" };
  }

  return { key: "uncategorized", name: "Uncategorized", color: "#a1a1aa" };
}

function sumByCategory(
  entries: LedgerEntry[],
  categories: LedgerCategory[],
  type?: "expense" | "income",
) {
  const totals = new Map<string, Segment>();

  for (const entry of entries) {
    if (type && entry.type !== type) {
      continue;
    }

    const amount = Number(entry.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }

    const identity = categoryIdentity(entry.category, categories);
    const current = totals.get(identity.key) ?? { ...identity, amount: 0 };
    current.amount += amount;
    totals.set(identity.key, current);
  }

  return [...totals.values()].sort((left, right) => right.amount - left.amount);
}

function mergeSegments(groups: Segment[][]) {
  const segments = new Map<string, Segment>();

  for (const group of groups) {
    for (const segment of group) {
      const current = segments.get(segment.key) ?? { ...segment, amount: 0 };
      current.amount += segment.amount;
      segments.set(segment.key, current);
    }
  }

  return [...segments.values()].sort((left, right) => right.amount - left.amount);
}

function monthBarData(entries: LedgerEntry[], categories: LedgerCategory[]) {
  const expenses = sumByCategory(entries, categories, "expense");
  const incomes = sumByCategory(entries, categories, "income");
  const segments = mergeSegments([expenses, incomes]);
  const data = ["Expenses", "Income"].map((label) => {
    const source = label === "Expenses" ? expenses : incomes;
    const point: BarPoint = { label };

    for (const segment of segments) {
      point[segment.key] =
        source.find((item) => item.key === segment.key)?.amount ?? 0;
    }

    return point;
  });

  return { segments, data, splitByMonth: false };
}

function yearBarData(
  months: Record<string, LedgerEntry[]>,
  categories: LedgerCategory[],
) {
  const entries = Object.values(months).flat();
  const segments = mergeSegments([
    sumByCategory(entries, categories, "expense"),
    sumByCategory(entries, categories, "income"),
  ]);
  const data = monthLabels.map((label, index) => {
    const month = String(index + 1).padStart(2, "0");
    const monthEntries = months[month] ?? [];
    const expenses = sumByCategory(monthEntries, categories, "expense");
    const incomes = sumByCategory(monthEntries, categories, "income");
    const point: BarPoint = { label };

    for (const segment of segments) {
      point[`expense:${segment.key}`] =
        expenses.find((item) => item.key === segment.key)?.amount ?? 0;
      point[`income:${segment.key}`] =
        incomes.find((item) => item.key === segment.key)?.amount ?? 0;
    }

    return point;
  });

  return { segments, data, splitByMonth: true };
}

function barPeak(data: BarPoint[], splitByMonth: boolean) {
  return data.reduce((peak, point) => {
    const totals = splitByMonth
      ? [stackTotal(point, "expense:"), stackTotal(point, "income:")]
      : [stackTotal(point)];

    return Math.max(peak, ...totals);
  }, 0);
}

function stackTotal(point: BarPoint, prefix?: string) {
  return Object.entries(point).reduce((sum, [key, value]) => {
    if (typeof value !== "number" || (prefix && !key.startsWith(prefix))) {
      return sum;
    }

    return sum + value;
  }, 0);
}

function moneyAxisWidth(peak: number) {
  const label = formatMoneyNumber(peak > 0 ? peak * 1.2 : 0);

  return Math.max(56, Math.ceil(label.length * 8) + 8);
}

function ChartSwitch<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid w-full grid-cols-2 rounded-lg border border-line bg-background p-0.5 sm:w-auto"
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={[
              "rounded-md px-3 py-1 text-sm",
              selected
                ? "bg-foreground font-medium text-background"
                : "text-zinc-500",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function CategoryLegend({ segments }: { segments: Segment[] }) {
  if (segments.length === 0) {
    return null;
  }

  return (
    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {segments.map((segment) => (
        <li key={segment.key} className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: segment.color }}
          />
          {segment.name}
        </li>
      ))}
    </ul>
  );
}

type TooltipRow = {
  name: string;
  value: number;
  dataKey: string;
  color?: string;
};

function tooltipAmount(value: unknown) {
  const amount = Array.isArray(value) ? Number(value[0]) : Number(value);

  return Number.isFinite(amount) ? amount : 0;
}

function formatPercent(value: number, total: number) {
  const percent = total > 0 ? (value / total) * 100 : 0;

  return `${percent.toFixed(2)}%`;
}

function incomeAndExpenseTotal(entries: LedgerEntry[]) {
  return entries.reduce((sum, entry) => {
    if (entry.type !== "expense" && entry.type !== "income") {
      return sum;
    }

    const amount = Number(entry.amount);

    return Number.isFinite(amount) && amount > 0 ? sum + amount : sum;
  }, 0);
}

function ChartTooltip({
  active,
  payload,
  label,
  currency,
  total,
}: {
  active?: boolean;
  payload?: TooltipRow[];
  label?: string | number;
  currency: string;
  total: number;
}) {
  const rows = (payload ?? []).filter((item) => item.value > 0);

  if (!active || rows.length === 0) {
    return null;
  }

  const expenses = rows.filter((item) => item.dataKey.startsWith("expense:"));
  const incomes = rows.filter((item) => item.dataKey.startsWith("income:"));
  const split = expenses.length > 0 || incomes.length > 0;
  const groups = split
    ? [
        { title: "Expenses", items: expenses },
        { title: "Income", items: incomes },
      ]
    : [{ title: String(label ?? ""), items: rows }];

  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-lg">
      {split ? <p className="mb-1 font-medium">{label}</p> : null}
      {groups.map((group) =>
        group.items.length === 0 ? null : (
          <div key={group.title} className="mt-1">
            {split ? (
              <p className="text-xs text-zinc-500">{group.title}</p>
            ) : (
              <p className="mb-1 font-medium">{group.title}</p>
            )}
            {group.items.map((item) => (
              <p
                key={item.dataKey}
                className="flex items-center justify-between gap-4"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span
                  className={[
                    "tabular-nums",
                    group.title === "Expenses"
                      ? "text-red-600 dark:text-red-400"
                      : "",
                  ].join(" ")}
                >
                  <CurrencyAmount amount={item.value} currency={currency} /> (
                  {formatPercent(item.value, total)})
                </span>
              </p>
            ))}
          </div>
        ),
      )}
    </div>
  );
}

export function ExpenseChart({
  ledgerId,
  year,
  entries,
  categories,
  currency,
}: {
  ledgerId: string;
  year: number;
  entries: LedgerEntry[];
  categories: LedgerCategory[];
  currency: string;
}) {
  const compactMonthLabels = useNarrowScreen();
  const [kind, setKind] = useState<ChartKind>("pie");
  const [range, setRange] = useState<ChartRange>("month");
  const [yearEntries, setYearEntries] = useState<Record<
    string,
    LedgerEntry[]
  > | null>(null);
  const [yearError, setYearError] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${ledgerId}-${year}`;
  const yearReady = loadedKey === requestKey && yearEntries !== null && !yearError;
  const yearFailed = loadedKey === requestKey && yearError !== "";

  useEffect(() => {
    if (range !== "year") {
      return;
    }

    let active = true;

    getLedgerYearEntries(ledgerId, year)
      .then((months) => {
        if (!active) {
          return;
        }

        setYearEntries(months);
        setYearError("");
        setLoadedKey(`${ledgerId}-${year}`);
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setYearEntries(null);
        setYearError(
          isPermissionDenied(caught)
            ? "Could not load this year."
            : "Could not load this year. Try again.",
        );
        setLoadedKey(`${ledgerId}-${year}`);
      });

    return () => {
      active = false;
    };
  }, [ledgerId, range, year]);

  const pieSegments =
    range === "year"
      ? sumByCategory(Object.values(yearEntries ?? {}).flat(), categories)
      : sumByCategory(entries, categories);
  const bars =
    range === "year" && yearEntries
      ? yearBarData(yearEntries, categories)
      : monthBarData(entries, categories);
  const legend = kind === "pie" ? pieSegments : bars.segments;
  const amountTotal = incomeAndExpenseTotal(
    range === "year" ? Object.values(yearEntries ?? {}).flat() : entries,
  );
  const showYearLoading = range === "year" && !yearReady && !yearFailed;
  const showEmpty =
    !showYearLoading &&
    !yearFailed &&
    (kind === "pie" ? pieSegments.length === 0 : bars.segments.length === 0);

  return (
    <section className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ChartSwitch
          label="Chart type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "pie", label: "Pie" },
            { value: "bar", label: "Bar" },
          ]}
        />
        <ChartSwitch
          label="Chart range"
          value={range}
          onChange={setRange}
          options={[
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
        />
      </div>
      <div className="mt-4 h-80">
        {showYearLoading ? (
          <p className="px-3 py-8 text-center text-sm text-zinc-500">Loading…</p>
        ) : yearFailed ? (
          <p className="px-3 py-8 text-center text-sm text-red-600">{yearError}</p>
        ) : showEmpty ? (
          <p className="px-3 py-8 text-center text-sm text-zinc-500">
            {range === "year"
              ? "No entries for this year."
              : "No entries for this period."}
          </p>
        ) : kind === "pie" ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieSegments}
                dataKey="amount"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={130}
                paddingAngle={4}
                cornerRadius={8}
                stroke="none"
              >
                {pieSegments.map((segment) => (
                  <Cell key={segment.key} fill={segment.color} />
                ))}
              </Pie>
              <Tooltip
                content={(props) => (
                  <ChartTooltip
                    active={props.active}
                    payload={props.payload?.map((item) => ({
                      name: String(item.name ?? ""),
                      value: tooltipAmount(item.value),
                      dataKey: String(item.dataKey ?? item.name ?? ""),
                      color:
                        item.payload &&
                        typeof item.payload === "object" &&
                        "color" in item.payload
                          ? String(item.payload.color ?? "")
                          : item.color,
                    }))}
                    label={props.label}
                    currency={currency}
                    total={amountTotal}
                  />
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bars.data} barGap={2} barCategoryGap="20%">
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                tickFormatter={
                  bars.splitByMonth && compactMonthLabels
                    ? (value) => String(value).slice(0, 1)
                    : undefined
                }
              />
              <YAxis
                tick={{ fill: "var(--foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={moneyAxisWidth(barPeak(bars.data, bars.splitByMonth))}
                tickFormatter={(value) => formatMoneyNumber(Number(value))}
              />
              <Tooltip
                content={(props) => (
                  <ChartTooltip
                    active={props.active}
                    payload={props.payload?.map((item) => ({
                      name: String(item.name ?? ""),
                      value: tooltipAmount(item.value),
                      dataKey: String(item.dataKey ?? ""),
                      color: item.color,
                    }))}
                    label={props.label}
                    currency={currency}
                    total={amountTotal}
                  />
                )}
              />
              {bars.splitByMonth
                ? bars.segments.flatMap((segment) => [
                    <Bar
                      key={`expense:${segment.key}`}
                      dataKey={`expense:${segment.key}`}
                      name={segment.name}
                      stackId="expense"
                      fill={segment.color}
                      maxBarSize={28}
                    />,
                    <Bar
                      key={`income:${segment.key}`}
                      dataKey={`income:${segment.key}`}
                      name={segment.name}
                      stackId="income"
                      fill={segment.color}
                      maxBarSize={28}
                    />,
                  ])
                : bars.segments.map((segment) => (
                    <Bar
                      key={segment.key}
                      dataKey={segment.key}
                      name={segment.name}
                      stackId="amount"
                      fill={segment.color}
                      maxBarSize={72}
                    />
                  ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      {range === "year" && kind === "bar" && !showEmpty && !showYearLoading ? (
        <p className="mt-2 text-center text-xs text-zinc-500">
          Each month shows expenses, then income.
        </p>
      ) : null}
      {!showYearLoading && !yearFailed ? <CategoryLegend segments={legend} /> : null}
    </section>
  );
}
