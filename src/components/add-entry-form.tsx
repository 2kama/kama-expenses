"use client";

import { Check } from "lucide-react";
import { FormEvent, useState } from "react";
import { CategorySelect } from "@/components/Forms/category-select";
import { FormError } from "@/components/Forms/form-error";
import { IconButton } from "@/components/Forms/icon-button";
import { MonthCalendar } from "@/components/Forms/month-calendar";
import { SelectInput } from "@/components/Forms/select-field";
import { TextInput } from "@/components/Forms/text-field";
import { HintPopup } from "@/components/hint-popup";
import { isPermissionDenied } from "@/lib/errors";
import { addLedgerEntry, netWorthDelta } from "@/lib/ledgers";
import type { LedgerCategory } from "@/utils/type";

function formatInputDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function periodDateBounds(year: number, month: string) {
  const monthIndex = Number(month) - 1;
  const start = new Date(year, monthIndex, 1);
  const end = new Date(year, monthIndex + 1, 0);

  return {
    min: formatInputDate(start),
    max: formatInputDate(end),
  };
}

function defaultEntryDate(year: number, month: string) {
  const { min, max } = periodDateBounds(year, month);
  const today = formatInputDate(new Date());

  if (today >= min && today <= max) {
    return today;
  }

  return min;
}

function saveErrorMessage(error: unknown) {
  if (isPermissionDenied(error)) {
    return "Could not save the entry.";
  }

  return "Could not add the entry. Try again.";
}

export function AddEntryForm({
  ledgerId,
  year,
  month,
  categories,
  addedBy,
  onCategoriesChange,
  onNetWorthChange,
}: {
  ledgerId: string;
  year: number;
  month: string;
  categories: LedgerCategory[];
  addedBy: string;
  onCategoriesChange: (categories: LedgerCategory[]) => void;
  onNetWorthChange: (delta: number) => void;
}) {
  const periodKey = `${year}-${month}`;
  const { min, max } = periodDateBounds(year, month);
  const [trackedPeriod, setTrackedPeriod] = useState(periodKey);
  const [item, setItem] = useState("");
  const [date, setDate] = useState(() => defaultEntryDate(year, month));
  const [type, setType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const parsedAmount = Number(amount);
  const categoryIsAvailable = categories.some(
    (entry) => entry.id === category && entry.categoryName && entry.color,
  );
  const dateIsInPeriod = date >= min && date <= max;
  const dateHasBeenReached = date <= formatInputDate(new Date());
  const canSubmit =
    item.trim().length > 0 &&
    dateIsInPeriod &&
    dateHasBeenReached &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    addedBy.trim().length > 0 &&
    !pending;

  if (trackedPeriod !== periodKey) {
    setTrackedPeriod(periodKey);
    setDate(defaultEntryDate(year, month));
  }

  if (category && !categoryIsAvailable) {
    setCategory("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setPending(true);
    setError("");

    try {
      await addLedgerEntry({
        ledgerId,
        year,
        month,
        item,
        date,
        type,
        category,
        amount: parsedAmount,
        addedBy,
      });
      onNetWorthChange(netWorthDelta(type, parsedAmount, "add"));
      setItem("");
      setType("expense");
      setCategory("");
      setAmount("");
    } catch (caught) {
      setError(saveErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative w-full min-w-0 max-w-full"
    >
      <HintPopup id="add-item" align="start" place="above" />
      <div className="grid w-full min-w-0 grid-cols-2 gap-2 @[40rem]:grid-cols-[minmax(0,1.4fr)_9rem_8rem_minmax(0,1.1fr)_8rem_2.5rem]">
        <div className="col-span-2 min-w-0 @[40rem]:col-span-1">
          <TextInput
            className="min-w-0"
            aria-label="Item"
            placeholder="Item"
            value={item}
            onChange={(event) => setItem(event.target.value)}
          />
        </div>
        <div className="min-w-0">
          <MonthCalendar
            year={year}
            month={month}
            value={date}
            onChange={setDate}
          />
        </div>
        <div className="min-w-0">
          <SelectInput
            className="min-w-0"
            aria-label="Type"
            value={type}
            onChange={(event) =>
              setType(event.target.value === "income" ? "income" : "expense")
            }
          >
            <option value="expense">expense</option>
            <option value="income">income</option>
          </SelectInput>
        </div>
        <div className="col-span-2 min-w-0 @[40rem]:col-span-1">
          <CategorySelect
            ledgerId={ledgerId}
            categories={categories}
            value={category}
            onChange={setCategory}
            onCategoriesChange={onCategoriesChange}
          />
        </div>
        <div className="min-w-0">
          <TextInput
            className="min-w-0"
            aria-label="Amount"
            placeholder="0.00"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="flex justify-end">
          <IconButton type="submit" label="Add entry" disabled={!canSubmit}>
            <Check className="size-4" aria-hidden />
          </IconButton>
        </div>
      </div>
      <FormError>{error}</FormError>
    </form>
  );
}

