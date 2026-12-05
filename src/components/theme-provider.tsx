"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { themeStorageKey, type ThemeMode } from "@/lib/theme";

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function currentTheme(): ThemeMode {
  const stored = storedTheme();

  if (stored) {
    return stored;
  }

  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function serverTheme(): ThemeMode {
  return "light";
}

function storedTheme() {
  const stored = localStorage.getItem(themeStorageKey);
  return stored === "light" || stored === "dark" ? stored : null;
}

export function applyTheme(theme: ThemeMode, persist: boolean) {
  document.documentElement.classList.toggle("dark", theme === "dark");

  if (persist) {
    localStorage.setItem(themeStorageKey, theme);
  }

  emit();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const stored = storedTheme();
    const theme =
      stored ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

    applyTheme(theme, false);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function followSystem() {
      if (storedTheme()) {
        return;
      }

      applyTheme(media.matches ? "dark" : "light", false);
    }

    media.addEventListener("change", followSystem);
    return () => media.removeEventListener("change", followSystem);
  }, []);

  return children;
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, serverTheme);

  return {
    theme,
    setTheme: (next: ThemeMode) => applyTheme(next, true),
  };
}
