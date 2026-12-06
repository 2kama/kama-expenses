"use client";

import { StickyNote, Trash2 } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AddEntryForm } from "@/components/add-entry-form";
import { Dialog } from "@/components/dialog";
import { CategoryChip, CategorySelect } from "@/components/Forms/category-select";
import { Button } from "@/components/Forms/button";
import { FormError } from "@/components/Forms/form-error";
import { IconButton } from "@/components/Forms/icon-button";
import { isPermissionDenied } from "@/lib/errors";
import {
  deleteLedgerEntry,
  netWorthDelta,
  updateLedgerEntryCategory,
  updateLedgerEntryNote,
} from "@/lib/ledgers";
import { CurrencyAmount } from "@/components/currency-amount";
import type { LedgerCategory, LedgerEntry } from "@/utils/type";

function categoryMatch(category: string, categories: LedgerCategory[]) {
  return categories.find(
    (item) => item.id === category || item.categoryName === category,
  );
}

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const shortMonths = [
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

function entryDayKey(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

  return match ? `${match[1]}-${match[2]}-${match[3]}` : "";
}

function dayHeading(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return `${weekdays[date.getDay()]}, ${shortMonths[date.getMonth()]} ${date.getDate()} ${date.getFullYear()}`;
}

function groupEntriesByDay(entries: LedgerEntry[]) {
  const groups = new Map<string, LedgerEntry[]>();

  for (const entry of entries) {
    const key = entryDayKey(entry.date);
    const current = groups.get(key) ?? [];
    current.push(entry);
    groups.set(key, current);
  }

  return [...groups.entries()]
    .sort(([left], [right]) => {
      if (!left) {
        return 1;
      }

      if (!right) {
        return -1;
      }

      return left.localeCompare(right);
    })
    .map(([key, items]) => ({
      key: key || "undated",
      heading: key ? dayHeading(key) : "No date",
      entries: [...items].sort((left, right) => {
        if (!left.serverTime || !right.serverTime) {
          if (left.serverTime === right.serverTime) {
            return left.id.localeCompare(right.id);
          }

          return left.serverTime ? -1 : 1;
        }

        const byTime = left.serverTime.localeCompare(right.serverTime);

        if (byTime !== 0) {
          return byTime;
        }

        return left.id.localeCompare(right.id);
      }),
    }));
}

function CategoryValue({
  entryId,
  category,
  categories,
  type,
  ledgerId,
  year,
  month,
  onCategoriesChange,
}: {
  entryId: string;
  category: string;
  categories: LedgerCategory[];
  type: string;
  ledgerId: string;
  year: number;
  month: string;
  onCategoriesChange: (categories: LedgerCategory[]) => void;
}) {
  const match = categoryMatch(category, categories);
  const [error, setError] = useState("");

  if (type === "income") {
    if (match?.color && match.categoryName) {
      return <CategoryChip category={match} />;
    }

    return category;
  }

  async function updateCategory(categoryId: string) {
    const current = categoryMatch(category, categories);

    if (categoryId === category || categoryId === current?.id) {
      return;
    }

    setError("");

    try {
      await updateLedgerEntryCategory(ledgerId, year, month, entryId, categoryId);
    } catch (caught) {
      setError(
        isPermissionDenied(caught)
          ? "Could not update the category."
          : "Could not update the category. Try again.",
      );
    }
  }

  return (
    <div>
      <CategorySelect
        trigger="chip"
        ledgerId={ledgerId}
        categories={categories}
        value={category}
        onChange={updateCategory}
        onCategoriesChange={onCategoriesChange}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function DeleteEntryModal({
  item,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  item: string;
  pending: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();

  return (
    <Dialog
      labelledBy={titleId}
      onClose={onClose}
      canDismiss={!pending}
      zIndexClassName="z-40"
    >
        <h2 id={titleId} className="text-xl font-semibold">
          Delete entry
        </h2>
        <p className="mt-3 text-sm text-muted">
          Delete {item ? `“${item}”` : "this entry"}? This cannot be undone.
        </p>
        <FormError>{error}</FormError>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={onConfirm} disabled={pending}>
            Delete
          </Button>
        </div>
    </Dialog>
  );
}

function NoteModal({
  item,
  note,
  pending,
  error,
  onClose,
  onSave,
}: {
  item: string;
  note: string;
  pending: boolean;
  error: string;
  onClose: () => void;
  onSave: (note: string) => void;
}) {
  const titleId = useId();
  const [value, setValue] = useState(note);

  return (
    <Dialog
      labelledBy={titleId}
      onClose={onClose}
      canDismiss={!pending}
      zIndexClassName="z-40"
    >
        <h2 id={titleId} className="text-xl font-semibold">
          Note
        </h2>
        <p className="mt-3 wrap-break-word text-sm text-muted">
          {item || "This entry"}
        </p>
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();

            if (!pending) {
              onSave(value);
            }
          }}
        >
          <textarea
            aria-label="Note"
            placeholder="Note"
            rows={5}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-foreground"
          />
          <FormError>{error}</FormError>
          <div className="mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending}>
              Save
            </Button>
          </div>
        </form>
    </Dialog>
  );
}

function ItemName({ name }: { name: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [truncated, setTruncated] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    maxWidth: 0,
    above: true,
  });
  const shown = truncated && (hovered || pinned);

  function overflows() {
    const element = buttonRef.current;

    if (!element) {
      return false;
    }

    return element.scrollWidth > element.clientWidth + 1;
  }

  function updatePosition() {
    const rect = buttonRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    const maxWidth = Math.min(320, window.innerWidth - 16);
    const spaceOnRight = window.innerWidth - rect.left - 8;
    const left =
      spaceOnRight >= 160
        ? rect.left
        : Math.max(8, window.innerWidth - 8 - maxWidth);

    setPosition({
      top: rect.top < 72 ? rect.bottom + 8 : rect.top - 8,
      left,
      maxWidth,
      above: rect.top >= 72,
    });
  }

  useEffect(() => {
    const element = buttonRef.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver(() => {
      const next = element.scrollWidth > element.clientWidth + 1;
      setTruncated(next);

      if (!next) {
        setHovered(false);
        setPinned(false);
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [name]);

  useEffect(() => {
    if (!shown) {
      return;
    }

    function reposition() {
      updatePosition();
    }

    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);

    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [shown]);

  useEffect(() => {
    if (!pinned) {
      return;
    }

    function closeOnPointerDown(event: PointerEvent) {
      if (buttonRef.current?.contains(event.target as Node)) {
        return;
      }

      setPinned(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPinned(false);
      }
    }

    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [pinned]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={[
          "block w-max max-w-full min-w-0 truncate bg-transparent text-left",
          truncated ? "cursor-pointer" : "cursor-default",
        ].join(" ")}
        onMouseEnter={() => {
          if (!overflows()) {
            return;
          }

          updatePosition();
          setTruncated(true);
          setHovered(true);
        }}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => {
          if (!overflows()) {
            return;
          }

          updatePosition();
          setTruncated(true);
          setHovered(true);
        }}
        onBlur={() => setHovered(false)}
        onClick={() => {
          if (!overflows()) {
            return;
          }

          updatePosition();
          setTruncated(true);
          setPinned((current) => !current);
        }}
      >
        {name}
      </button>
      {shown
        ? createPortal(
            <span
              role="tooltip"
              style={{
                left: position.left,
                top: position.top,
                maxWidth: position.maxWidth,
                transform: position.above ? "translateY(-100%)" : undefined,
              }}
              className="pointer-events-none fixed z-30 w-max rounded-md bg-foreground px-2 py-1 text-left text-xs wrap-break-word text-background shadow-lg"
            >
              {name}
            </span>,
            document.body,
          )
        : null}
    </>
  );
}

function matchesCategoryFilter(
  entry: LedgerEntry,
  categories: LedgerCategory[],
  categoryName: string,
) {
  if (!categoryName) {
    return true;
  }

  const match = categoryMatch(entry.category, categories);

  return match
    ? match.categoryName === categoryName
    : entry.category === categoryName;
}

export function ExpenseTable({
  entries,
  categoryFilter,
  currency,
  categories,
  ledgerId,
  year,
  month,
  addedBy,
  onCategoriesChange,
  onNetWorthChange,
}: {
  entries: LedgerEntry[];
  categoryFilter: string;
  currency: string;
  categories: LedgerCategory[];
  ledgerId: string;
  year: number;
  month: string;
  addedBy: string;
  onCategoriesChange: (categories: LedgerCategory[]) => void;
  onNetWorthChange: (delta: number) => void;
}) {
  const dayGroups = groupEntriesByDay(
    entries.filter((entry) =>
      matchesCategoryFilter(entry, categories, categoryFilter),
    ),
  );
  const [entryToDelete, setEntryToDelete] = useState<LedgerEntry | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [entryToNote, setEntryToNote] = useState<LedgerEntry | null>(null);
  const [notePending, setNotePending] = useState(false);
  const [noteError, setNoteError] = useState("");

  return (
    <div className="mt-6 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-line bg-surface @container">
      <div
        role="table"
        className="grid w-full min-w-0 grid-cols-1 text-left text-sm @[40rem]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto_auto]"
      >
        <div
          role="row"
          className="hidden border-b border-line text-xs tracking-wide text-muted @[40rem]:col-span-4 @[40rem]:grid @[40rem]:grid-cols-subgrid"
        >
          <div role="columnheader" className="px-3 py-3 font-medium sm:px-4">
            Item
          </div>
          <div role="columnheader" className="px-3 py-3 font-medium sm:px-4">
            Category
          </div>
          <div
            role="columnheader"
            className="px-3 py-3 text-right font-medium sm:px-4"
          >
            Amount
          </div>
          <div role="columnheader" className="px-1 py-3">
            <span className="sr-only">Delete</span>
          </div>
        </div>
        {dayGroups.length === 0 ? (
          <div className="px-3 py-10 text-center text-muted sm:px-4 @[40rem]:col-span-4">
            {categoryFilter
              ? "No entries for this category."
              : "No entries for this period."}
          </div>
        ) : (
          dayGroups.map((group) => (
            <Fragment key={group.key}>
              <div
                role="row"
                className="bg-background px-3 pt-4 pb-2 text-left text-xs font-medium tracking-wide text-muted sm:px-4 @[40rem]:col-span-4"
              >
                {group.heading}
              </div>
              {group.entries.map((entry) => (
                <div
                  key={entry.id}
                  role="row"
                  className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center border-b border-line px-3 py-3 @[40rem]:col-span-4 @[40rem]:grid-cols-subgrid @[40rem]:px-0 @[40rem]:py-0"
                >
                  <div
                    role="cell"
                    className="col-start-1 row-start-1 flex min-w-0 items-center gap-0.5 @[40rem]:col-start-auto @[40rem]:row-start-auto @[40rem]:px-4 @[40rem]:py-3"
                  >
                    <ItemName name={entry.item} />
                    <span className="-my-2.5 shrink-0">
                      <IconButton
                        label="Note"
                        border={false}
                        onClick={() => {
                          setNoteError("");
                          setEntryToNote(entry);
                        }}
                      >
                        <StickyNote
                          className={
                            entry.note.trim()
                              ? "size-4 origin-center motion-safe:animate-note-pulse"
                              : "size-4"
                          }
                          aria-hidden
                        />
                      </IconButton>
                    </span>
                  </div>
                  <div
                    role="cell"
                    className="col-span-3 col-start-1 row-start-2 mt-1 min-w-0 @[40rem]:col-span-1 @[40rem]:col-start-auto @[40rem]:row-start-auto @[40rem]:mt-0 @[40rem]:overflow-hidden @[40rem]:px-4 @[40rem]:py-3"
                  >
                    <CategoryValue
                      entryId={entry.id}
                      category={entry.category}
                      categories={categories}
                      type={entry.type}
                      ledgerId={ledgerId}
                      year={year}
                      month={month}
                      onCategoriesChange={onCategoriesChange}
                    />
                  </div>
                  <div
                    role="cell"
                    className={[
                      "col-start-2 row-start-1 pl-3 text-right whitespace-nowrap tabular-nums @[40rem]:col-start-auto @[40rem]:row-start-auto @[40rem]:px-4 @[40rem]:py-3",
                      entry.type === "income"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : entry.type === "expense"
                          ? "text-red-600 dark:text-red-400"
                          : "",
                    ].join(" ")}
                  >
                    <CurrencyAmount amount={entry.amount} currency={currency} />
                  </div>
                  <div
                    role="cell"
                    className="col-start-3 row-start-1 flex items-center justify-end @[40rem]:col-start-auto @[40rem]:row-start-auto @[40rem]:px-1 @[40rem]:py-1"
                  >
                    <IconButton
                      label={`Delete ${entry.item || "entry"}`}
                      border={false}
                      isError
                      className="-my-2.5"
                      onClick={() => {
                        setDeleteError("");
                        setEntryToDelete(entry);
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                </div>
              ))}
            </Fragment>
          ))
        )}
        <div className="bg-background px-3 py-4 sm:px-4 @[40rem]:col-span-4">
          <AddEntryForm
            ledgerId={ledgerId}
            year={year}
            month={month}
            categories={categories}
            addedBy={addedBy}
            onCategoriesChange={onCategoriesChange}
            onNetWorthChange={onNetWorthChange}
          />
        </div>
      </div>
      {entryToNote ? (
        <NoteModal
          key={entryToNote.id}
          item={entryToNote.item}
          note={entryToNote.note}
          pending={notePending}
          error={noteError}
          onClose={() => {
            if (!notePending) {
              setEntryToNote(null);
              setNoteError("");
            }
          }}
          onSave={async (note) => {
            setNotePending(true);
            setNoteError("");

            try {
              await updateLedgerEntryNote(
                ledgerId,
                year,
                month,
                entryToNote.id,
                note,
              );
              setEntryToNote(null);
            } catch (caught) {
              setNoteError(
                isPermissionDenied(caught)
                  ? "Could not update the note."
                  : "Could not update the note. Try again.",
              );
            } finally {
              setNotePending(false);
            }
          }}
        />
      ) : null}
      {entryToDelete ? (
        <DeleteEntryModal
          item={entryToDelete.item}
          pending={deletePending}
          error={deleteError}
          onClose={() => {
            if (!deletePending) {
              setEntryToDelete(null);
              setDeleteError("");
            }
          }}
          onConfirm={async () => {
            setDeletePending(true);
            setDeleteError("");

            try {
              await deleteLedgerEntry(ledgerId, year, month, entryToDelete);
              if (
                entryToDelete.type === "expense" ||
                entryToDelete.type === "income"
              ) {
                onNetWorthChange(
                  netWorthDelta(entryToDelete.type, entryToDelete.amount, "delete"),
                );
              }
              setEntryToDelete(null);
            } catch (caught) {
              setDeleteError(
                isPermissionDenied(caught)
                  ? "Could not delete the entry."
                  : "Could not delete the entry. Try again.",
              );
            } finally {
              setDeletePending(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}
