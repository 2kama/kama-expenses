"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

const closers: Array<() => void> = [];

export function Dialog({
  labelledBy,
  onClose,
  canDismiss = true,
  onEscape,
  className = "w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6",
  zIndexClassName = "z-30",
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  canDismiss?: boolean;
  onEscape?: () => boolean;
  className?: string;
  zIndexClassName?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    function close() {
      if (!canDismiss) {
        return;
      }

      if (onEscape?.()) {
        return;
      }

      onClose();
    }

    closers.push(close);

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || closers[closers.length - 1] !== close) {
        return;
      }

      event.preventDefault();
      close();
    }

    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      const index = closers.lastIndexOf(close);
      if (index >= 0) {
        closers.splice(index, 1);
      }
    };
  }, [canDismiss, onClose, onEscape]);

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClassName} flex items-center justify-center bg-black/50 px-4`}
      onClick={() => {
        if (canDismiss) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={className}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
