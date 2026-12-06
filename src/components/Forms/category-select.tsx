"use client";

import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AddCategoryModal } from "@/components/add-category-modal";
import { HintPopup } from "@/components/hint-popup";
import { IconButton } from "@/components/Forms/icon-button";
import {
  getHintServerSnapshot,
  getHintSnapshot,
  subscribeHints,
} from "@/lib/hints";
import { isPermissionDenied } from "@/lib/errors";
import { updateLedgerCategories } from "@/lib/ledgers";
import type { LedgerCategory } from "@/utils/type";

function chipTextColor(color: string) {
  const hex = color.replace("#", "");
  const value =
    hex.length === 3
      ? hex
          .split("")
          .map((character) => character + character)
          .join("")
      : hex;

  if (!/^[0-9a-fA-F]{6}$/.test(value)) {
    return "#171717";
  }

  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

  return luminance > 0.62 ? "#171717" : "#ffffff";
}

export function CategoryChip({
  category,
  showChevron = false,
}: {
  category: LedgerCategory;
  showChevron?: boolean;
}) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 truncate rounded-md px-3 py-1 text-xs"
      style={{
        backgroundColor: category.color,
        color: chipTextColor(category.color),
      }}
    >
      <span className="truncate">{category.categoryName}</span>
      {showChevron ? <ChevronDown className="size-3 shrink-0" aria-hidden /> : null}
    </span>
  );
}

export function CategorySelect({
  ledgerId,
  categories,
  value,
  onChange,
  onCategoriesChange,
  trigger = "field",
}: {
  ledgerId: string;
  categories: LedgerCategory[];
  value: string;
  onChange: (categoryId: string) => void;
  onCategoriesChange: (categories: LedgerCategory[]) => void;
  trigger?: "field" | "chip";
}) {
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState("");
  const [error, setError] = useState("");
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const tour = useSyncExternalStore(
    subscribeHints,
    getHintSnapshot,
    getHintServerSnapshot,
  );
  const showAddCategoryHint =
    trigger === "field" && tour.current?.id === "add-category";
  const options = categories.filter(
    (category) => category.id && category.categoryName && category.color,
  );
  const selected = options.find(
    (category) => category.id === value || category.categoryName === value,
  );

  const updatePosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    const panelHeight = 264;
    const width = Math.max(rect.width, 240);
    const below = rect.bottom + 4;
    const top =
      below + panelHeight > window.innerHeight - 8
        ? Math.max(8, rect.top - panelHeight - 4)
        : below;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setPosition({ top, left, width });
  }, []);

  useEffect(() => {
    if (!showAddCategoryHint) {
      return;
    }

    buttonRef.current?.scrollIntoView({ block: "center", behavior: "auto" });
    updatePosition();
    setOpen(true);

    return () => setOpen(false);
  }, [showAddCategoryHint, updatePosition]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnPointerDown(event: PointerEvent) {
      if (adding || showAddCategoryHint) {
        return;
      }

      const target = event.target as Node;

      if (
        buttonRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }

      setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !adding && !showAddCategoryHint) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [adding, open, showAddCategoryHint, updatePosition]);

  async function removeCategory(categoryId: string) {
    if (removingId) {
      return;
    }

    const nextCategories = options.filter((category) => category.id !== categoryId);
    setRemovingId(categoryId);
    setError("");

    try {
      await updateLedgerCategories(ledgerId, nextCategories);
      onCategoriesChange(nextCategories);

      if (value === categoryId) {
        onChange("");
      }
    } catch (caught) {
      setError(
        isPermissionDenied(caught)
          ? "Could not remove the category."
          : "Could not remove the category. Try again.",
      );
    } finally {
      setRemovingId("");
    }
  }

  function choose(categoryId: string) {
    onChange(categoryId);

    if (!showAddCategoryHint) {
      setOpen(false);
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (showAddCategoryHint) {
            return;
          }

          updatePosition();
          setOpen((current) => !current);
        }}
        className={
          trigger === "chip"
            ? "inline-flex max-w-full min-w-0 rounded-md text-left outline-none disabled:opacity-60"
            : "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2 text-left outline-none focus:border-foreground disabled:opacity-60"
        }
      >
        {selected ? (
          <CategoryChip category={selected} showChevron={trigger === "chip"} />
        ) : trigger === "chip" ? (
          <span className="block max-w-full truncate text-sm text-zinc-500">
            Add Category
          </span>
        ) : (
          <span className="px-1 py-1 text-sm text-zinc-500">Category</span>
        )}
        {trigger === "field" ? (
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        ) : null}
      </button>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              style={{
                top: position.top,
                left: position.left,
                width: position.width,
              }}
              className="fixed z-30 flex flex-col gap-2 rounded-xl border border-line bg-surface p-2 shadow-lg"
            >
              <div
                id={listId}
                role="listbox"
                aria-label="Category"
                className="flex h-50 w-full min-w-0 flex-col gap-2 overflow-x-hidden overflow-y-auto"
              >
                {options.map((category) => {
                  const isSelected = category.id === selected?.id;

                  return (
                    <div key={category.id} className="flex w-full items-center justify-between gap-2">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => choose(category.id)}
                        className="min-w-0 rounded-full text-left"
                      >
                        <CategoryChip category={category} />
                      </button>
                      <IconButton
                        label={`Remove ${category.categoryName}`}
                        disabled={removingId.length > 0}
                        onClick={() => removeCategory(category.id)}
                        border={false}
                        isError
                      >
                        <Trash2 className="size-3" aria-hidden />
                      </IconButton>
                    </div>
                  );
                })}
              </div>
              {error ? <p className="text-xs text-red-600">{error}</p> : null}
              <div className="relative flex w-full shrink-0 justify-center">
                <IconButton label="Add category" onClick={() => setAdding(true)}>
                  <Plus className="size-3" aria-hidden />
                </IconButton>
                {trigger === "field" ? (
                  <HintPopup id="add-category" align="center" place="above" />
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
      {adding ? (
        <AddCategoryModal
          ledgerId={ledgerId}
          categories={options}
          onClose={() => setAdding(false)}
          onAdded={onCategoriesChange}
        />
      ) : null}
    </>
  );
}
