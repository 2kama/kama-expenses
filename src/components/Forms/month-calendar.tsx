"use client";

import { Calendar } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function dateValue(year: number, month: string, day: number) {
  return `${year}-${month}-${String(day).padStart(2, "0")}`;
}

function todayValue() {
  const today = new Date();

  return dateValue(
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    today.getDate(),
  );
}

function selectedDay(value: string) {
  const day = Number(value.slice(8, 10));

  return Number.isInteger(day) ? day : 1;
}

function displayDate(value: string) {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function MonthCalendar({
  year,
  month,
  value,
  onChange,
}: {
  year: number;
  month: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const dialogId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const monthIndex = Number(month) - 1;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingDays = new Date(year, monthIndex, 1).getDay();
  const currentDay = selectedDay(value);
  const today = todayValue();

  function updatePosition() {
    const rect = buttonRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    const panelWidth = 280;
    const panelHeight = 300;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - panelWidth - 8),
    );
    const below = rect.bottom + 4;
    const top =
      below + panelHeight > window.innerHeight - 8
        ? Math.max(8, rect.top - panelHeight - 4)
        : below;

    setPosition({ top, left });
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnPointerDown(event: PointerEvent) {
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
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    function reposition() {
      updatePosition();
    }

    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);

    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open]);

  function chooseDay(day: number) {
    const next = dateValue(year, month, day);

    if (next > today) {
      return;
    }

    onChange(next);
    setOpen(false);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Date ${displayDate(value)}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => {
          updatePosition();
          setOpen((current) => !current);
        }}
        className="flex h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-sm outline-none focus:border-foreground"
      >
        <Calendar className="size-4 shrink-0" aria-hidden />
        {displayDate(value)}
      </button>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              id={dialogId}
              role="dialog"
              aria-label={`${monthNames[monthIndex]} ${year}`}
              style={{ top: position.top, left: position.left }}
              className="fixed z-30 w-[280px] rounded-xl border border-line bg-surface p-3 shadow-lg"
            >
              <p className="mb-2 text-center text-sm font-medium">
                {monthNames[monthIndex]} {year}
              </p>
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {weekdays.map((weekday) => (
                  <span key={weekday} className="py-1 text-zinc-500">
                    {weekday}
                  </span>
                ))}
                {Array.from({ length: leadingDays }, (_, index) => (
                  <span key={`blank-${index}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, index) => {
                  const day = index + 1;
                  const future = dateValue(year, month, day) > today;
                  const selected = !future && day === currentDay;

                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={future}
                      aria-pressed={selected}
                      aria-label={`${monthNames[monthIndex]} ${day}, ${year}`}
                      onClick={() => chooseDay(day)}
                      className={[
                        "rounded-md py-1.5",
                        future
                          ? "text-zinc-400 dark:text-zinc-600"
                          : selected
                            ? "bg-foreground font-medium text-background"
                            : "hover:bg-black/5 dark:hover:bg-white/10",
                      ].join(" ")}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
