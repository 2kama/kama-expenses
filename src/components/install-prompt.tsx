"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/Forms/button";

const dismissKey = "kamaInstallDismissed";
const installedKey = "kamaAppInstalled";
const availableEvent = "kama-install-available";
const snoozeEndedEvent = "kama-install-snooze-ended";
const snoozeMs = 60 * 60 * 1000;

let snoozeTimer: number | undefined;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredInstall: BeforeInstallPromptEvent | null = null;

function snoozedUntil() {
  const stored = Number(localStorage.getItem(dismissKey));
  return Number.isFinite(stored) ? stored : 0;
}

function dismissed() {
  return snoozedUntil() > Date.now();
}

function markInstalled() {
  localStorage.setItem(installedKey, "1");
}

function installed() {
  return localStorage.getItem(installedKey) === "1" || standalone();
}

function standalone() {
  const iosStandalone =
    "standalone" in navigator &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  return (
    iosStandalone || window.matchMedia("(display-mode: standalone)").matches
  );
}

function iosBrowser() {
  const iPadOs =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

  return /iphone|ipad|ipod/i.test(navigator.userAgent) || iPadOs;
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    if (installed()) {
      return;
    }

    event.preventDefault();
    deferredInstall = event as BeforeInstallPromptEvent;

    if (!dismissed()) {
      window.dispatchEvent(new Event(availableEvent));
    }
  });
}

export function InstallPrompt() {
  const [mode, setMode] = useState<"install" | "ios" | null>(null);

  useEffect(() => {
    function reveal() {
      if (installed()) {
        setMode(null);
        return;
      }

      if (dismissed()) {
        window.clearTimeout(snoozeTimer);
        snoozeTimer = window.setTimeout(() => {
          window.dispatchEvent(new Event(snoozeEndedEvent));
        }, snoozedUntil() - Date.now());
        return;
      }

      if (deferredInstall) {
        setMode("install");
      } else if (iosBrowser()) {
        setMode("ios");
      }
    }

    function showInstall() {
      if (!installed() && !dismissed()) {
        setMode("install");
      }
    }

    function hideInstalled() {
      markInstalled();
      setMode(null);
    }

    reveal();
    window.addEventListener(availableEvent, showInstall);
    window.addEventListener(snoozeEndedEvent, reveal);
    window.addEventListener("appinstalled", hideInstalled);

    return () => {
      window.clearTimeout(snoozeTimer);
      window.removeEventListener(availableEvent, showInstall);
      window.removeEventListener(snoozeEndedEvent, reveal);
      window.removeEventListener("appinstalled", hideInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(dismissKey, String(Date.now() + snoozeMs));
    setMode(null);
    window.clearTimeout(snoozeTimer);
    snoozeTimer = window.setTimeout(() => {
      window.dispatchEvent(new Event(snoozeEndedEvent));
    }, snoozeMs);
  }

  async function install() {
    if (!deferredInstall) {
      return;
    }

    const prompt = deferredInstall;
    deferredInstall = null;

    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;

      if (choice.outcome === "accepted") {
        markInstalled();
        setMode(null);
      } else {
        deferredInstall = prompt;
      }
    } catch {
      deferredInstall = prompt;
    }
  }

  if (!mode) {
    return null;
  }

  return (
    <div role="region" aria-label="Install app" className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <p className="min-w-0 flex-1 text-sm">
          {mode === "ios"
            ? "Install Kama Expenses from the Share menu, then choose Add to Home Screen."
            : "Install Kama Expenses for quicker access on this device."}
        </p>
        <div className="flex items-center gap-2">
          {mode === "install" ? (
            <Button size="sm" onClick={install}>
              Install
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" onClick={dismiss}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}
