"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import {
  getHintServerSnapshot,
  getHintSnapshot,
  nextHint,
  skipHints,
  subscribeHints,
} from "@/lib/hints";

const actionClassName =
  "inline-flex h-7 items-center rounded-md px-2 text-xs font-medium";

const alignStyles = {
  end: {
    box: "right-0",
    arrow: "right-3",
  },
  start: {
    box: "left-0",
    arrow: "left-3",
  },
  startOnNarrow: {
    box: "left-0 sm:right-0 sm:left-auto",
    arrow: "left-3 sm:right-3 sm:left-auto",
  },
  center: {
    box: "left-1/2 -translate-x-1/2",
    arrow: "left-1/2 -ml-1.5",
  },
} as const;

const placeStyles = {
  below: {
    box: "top-full mt-3",
    arrow: "-top-1.5 border-t border-l",
  },
  above: {
    box: "bottom-full mb-3",
    arrow: "-bottom-1.5 border-b border-r",
  },
} as const;

export function HintPopup({
  id,
  align = "end",
  place = "below",
}: {
  id: string;
  align?: keyof typeof alignStyles;
  place?: keyof typeof placeStyles;
}) {
  const titleId = useId();
  const popupRef = useRef<HTMLDivElement>(null);
  const tour = useSyncExternalStore(
    subscribeHints,
    getHintSnapshot,
    getHintServerSnapshot,
  );
  const current = tour.current;
  const visible = current?.id === id;

  useEffect(() => {
    if (!visible) {
      return;
    }

    popupRef.current?.scrollIntoView({
      block: place === "above" ? "center" : "nearest",
      behavior: "smooth",
    });
  }, [place, visible]);

  if (!visible || !current) {
    return null;
  }

  const position = tour.step + 1;
  const isLast = position === tour.total;
  const alignStyle = alignStyles[align];
  const placeStyle = placeStyles[place];

  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-labelledby={titleId}
      className={`absolute z-20 w-48 rounded-xl border border-line bg-surface p-2.5 text-xs shadow-lg ${placeStyle.box} ${alignStyle.box}`}
    >
      <span
        aria-hidden
        className={`absolute size-3 rotate-45 border-line bg-surface ${placeStyle.arrow} ${alignStyle.arrow}`}
      />
      <p id={titleId}>{current.text}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-muted">
          {position} of {tour.total}
        </p>
        <div className="flex gap-1">
          {isLast ? null : (
            <button
              type="button"
              onClick={skipHints}
              className={`${actionClassName} text-muted hover:bg-black/5 dark:hover:bg-white/10`}
            >
              Skip
            </button>
          )}
          <button
            type="button"
            onClick={nextHint}
            className={`${actionClassName} bg-foreground text-background hover:opacity-90`}
          >
            {isLast ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
