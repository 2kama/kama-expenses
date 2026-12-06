"use client";

import { Pipette, Plus } from "lucide-react";
import { FormEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HexColorPicker } from "react-colorful";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/Forms/button";
import { FormError } from "@/components/Forms/form-error";
import { IconButton } from "@/components/Forms/icon-button";
import { TextField } from "@/components/Forms/text-field";
import { isPermissionDenied } from "@/lib/errors";
import { newCategoryId, updateLedgerCategories } from "@/lib/ledgers";
import type { LedgerCategory } from "@/utils/type";

const starterColors = ["#50984f", "#a79534", "#3b6ea5", "#a34b4b", "#6b5b95"];

type CategoryDraft = {
  id: number;
  categoryName: string;
  color: string;
};

function isHexColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function channel(value: number) {
  const srgb = value / 255;

  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function inkOn(hex: string) {
  const raw = hex.slice(1);
  const red = channel(Number.parseInt(raw.slice(0, 2), 16));
  const green = channel(Number.parseInt(raw.slice(2, 4), 16));
  const blue = channel(Number.parseInt(raw.slice(4, 6), 16));
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const contrast = (ink: number) => {
    const lighter = Math.max(luminance, ink);
    const darker = Math.min(luminance, ink);

    return (lighter + 0.05) / (darker + 0.05);
  };

  return contrast(0.012) >= contrast(0.91) ? "#1c1f24" : "#f2f4f7";
}

function ColorField({
  color,
  open,
  disabled,
  onOpenChange,
  onChange,
}: {
  color: string;
  open: boolean;
  disabled?: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (color: string) => void;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const pickerColor = isHexColor(color) ? color : "#000000";

  const updatePosition = useCallback(() => {
    const rect = fieldRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    const panelWidth = 216;
    const panelHeight = 232;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8));
    const below = rect.bottom + 4;
    const top =
      below + panelHeight > window.innerHeight - 8
        ? Math.max(8, rect.top - panelHeight - 4)
        : below;

    setPosition({ top, left });
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnPointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (fieldRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }

      onOpenChange(false);
    }

    document.addEventListener("pointerdown", closeOnPointerDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [onOpenChange, open, updatePosition]);

  return (
    <div ref={fieldRef} className="shrink-0">
      <IconButton
        label="Choose a color"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        style={{ backgroundColor: pickerColor, color: inkOn(pickerColor) }}
        className="enabled:hover:brightness-95"
        onClick={() => {
          if (open) {
            onOpenChange(false);
            return;
          }

          updatePosition();
          onOpenChange(true);
        }}
      >
        <Pipette className="size-4" aria-hidden />
      </IconButton>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Choose a color"
              style={{ top: position.top, left: position.left }}
              className="fixed z-50 rounded-xl border border-line bg-surface p-2 shadow-lg"
            >
              <HexColorPicker color={pickerColor} onChange={onChange} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function createDraft(id: number): CategoryDraft {
  return {
    id,
    categoryName: "",
    color: starterColors[id % starterColors.length],
  };
}

export function AddCategoryModal({
  ledgerId,
  categories,
  onClose,
  onAdded,
}: {
  ledgerId: string;
  categories: LedgerCategory[];
  onClose: () => void;
  onAdded: (categories: LedgerCategory[]) => void;
}) {
  const titleId = useId();
  const [fields, setFields] = useState<CategoryDraft[]>([createDraft(0)]);
  const [nextId, setNextId] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [openColorId, setOpenColorId] = useState<number | null>(null);
  const namedFields = fields.filter((field) => field.categoryName.trim().length > 0);
  const canSubmit =
    namedFields.length > 0 &&
    namedFields.every((field) => isHexColor(field.color)) &&
    !pending;

  function addField() {
    setFields((current) => [...current, createDraft(nextId)]);
    setNextId((current) => current + 1);
  }

  function updateField(id: number, patch: Partial<CategoryDraft>) {
    setFields((current) =>
      current.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setError("");
    setPending(true);

    const existingIds = categories.map((category) => category.id);
    const added = namedFields.map((field) => {
      const id = newCategoryId(existingIds);
      existingIds.push(id);

      return {
        id,
        categoryName: field.categoryName.trim(),
        color: field.color.toLowerCase(),
      };
    });
    const nextCategories = [...categories, ...added];

    try {
      await updateLedgerCategories(ledgerId, nextCategories);
      onAdded(nextCategories);
      onClose();
    } catch (caught) {
      setError(
        isPermissionDenied(caught)
          ? "Could not save the categories."
          : "Could not add the categories. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <Dialog
      labelledBy={titleId}
      onClose={onClose}
      canDismiss={!pending}
      zIndexClassName="z-40"
      className="max-h-[85vh] w-full min-w-0 max-w-xl overflow-x-hidden overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6"
      onEscape={() => {
        if (openColorId === null) {
          return false;
        }

        setOpenColorId(null);
        return true;
      }}
    >
        <h2 id={titleId} className="text-xl font-semibold">
          Add categories
        </h2>
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
          {fields.map((field, index) => {
            const isLast = index === fields.length - 1;

            return (
              <div key={field.id} className="flex min-w-0 items-end gap-2">
                <div className="min-w-0 flex-1">
                  <TextField
                    label="Category name"
                    value={field.categoryName}
                    autoFocus={index === 0}
                    className="min-w-0"
                    onChange={(event) =>
                      updateField(field.id, { categoryName: event.target.value })
                    }
                  />
                </div>
                <ColorField
                  color={field.color}
                  open={openColorId === field.id}
                  disabled={pending}
                  onOpenChange={(next) => setOpenColorId(next ? field.id : null)}
                  onChange={(color) => updateField(field.id, { color })}
                />
                {isLast ? (
                  <IconButton
                    label="Add another category"
                    onClick={addField}
                    disabled={pending}
                  >
                    <Plus className="size-4" aria-hidden />
                  </IconButton>
                ) : (
                  <span className="size-10 shrink-0" aria-hidden />
                )}
              </div>
            );
          })}
          <FormError>{error}</FormError>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!canSubmit}>
              Add categories
            </Button>
          </div>
        </form>
    </Dialog>
  );
}
