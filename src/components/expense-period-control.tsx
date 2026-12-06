"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { IconButton } from "@/components/Forms/icon-button";
import { SelectInput } from "@/components/Forms/select-field";
import { TextInput } from "@/components/Forms/text-field";
import { HintPopup } from "@/components/hint-popup";
import type { LedgerCategory } from "@/utils/type";

const months = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

function yearChoices(currentYear: number) {
  const years: number[] = [];

  for (let year = currentYear - 5; year <= currentYear + 5; year += 1) {
    years.push(year);
  }

  return years;
}

function shiftMonth(month: string, year: number, direction: -1 | 1) {
  const date = new Date(year, Number(month) - 1 + direction, 1);

  return {
    month: String(date.getMonth() + 1).padStart(2, "0"),
    year: date.getFullYear(),
  };
}

function categoryNames(categories: LedgerCategory[]) {
  const names: string[] = [];

  for (const category of categories) {
    const name = category.categoryName.trim();

    if (name && !names.includes(name)) {
      names.push(name);
    }
  }

  return names;
}

export function ExpensePeriodControl({
  month,
  year,
  categories,
  category,
  onPeriodChange,
  onCategoryChange,
}: {
  month: string;
  year: number;
  categories: LedgerCategory[];
  category: string;
  onPeriodChange: (period: { month: string; year: number }) => void;
  onCategoryChange: (category: string) => void;
}) {
  const yearListId = useId();
  const currentYear = new Date().getFullYear();
  const [yearDraft, setYearDraft] = useState(String(year));
  const [trackedYear, setTrackedYear] = useState(year);
  const years = yearChoices(currentYear);

  if (year !== trackedYear) {
    setTrackedYear(year);
    setYearDraft(String(year));
  }

  function commitYear(value: string) {
    if (/^\d{4}$/.test(value)) {
      onPeriodChange({ month, year: Number(value) });
      setYearDraft(value);
      return;
    }

    setYearDraft(String(year));
  }

  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex min-w-0 items-center gap-2">
        <IconButton
          label="Previous month"
          onClick={() => onPeriodChange(shiftMonth(month, year, -1))}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </IconButton>
        <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
          <SelectInput
            aria-label="Month"
            value={month}
            onChange={(event) =>
              onPeriodChange({ month: event.target.value, year })
            }
          >
            {months.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="w-20 shrink-0 sm:w-24">
          <TextInput
            aria-label="Year"
            inputMode="numeric"
            list={yearListId}
            value={yearDraft}
            onChange={(event) => {
              const value = event.target.value;
              setYearDraft(value);

              if (/^\d{4}$/.test(value)) {
                onPeriodChange({ month, year: Number(value) });
              }
            }}
            onBlur={() => commitYear(yearDraft.trim())}
          />
          <datalist id={yearListId}>
            {years.map((item) => (
              <option key={item} value={String(item)} />
            ))}
          </datalist>
        </div>
        <IconButton
          label="Next month"
          onClick={() => onPeriodChange(shiftMonth(month, year, 1))}
        >
          <ChevronRight className="size-4" aria-hidden />
        </IconButton>
        <HintPopup id="period" align="start" />
      </div>
      <div className="w-full sm:ml-auto sm:w-48">
        <SelectInput
          aria-label="Category"
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
        >
          <option value="">All categories</option>
          {categoryNames(categories).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </SelectInput>
      </div>
    </div>
  );
}
