"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Forms/button";

const updateCheckMs = 60 * 60 * 1000;

function updateIsWaiting(registration: ServiceWorkerRegistration) {
  return Boolean(registration.waiting && navigator.serviceWorker.controller);
}

export function ServiceWorkerRegister() {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const refreshingRef = useRef(false);
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    let active = true;

    function watch(registration: ServiceWorkerRegistration) {
      if (updateIsWaiting(registration)) {
        setUpdateReady(true);
      }

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && updateIsWaiting(registration)) {
            setUpdateReady(true);
          }
        });
      });
    }

    function onControllerChange() {
      if (refreshingRef.current) {
        window.location.reload();
      }
    }

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    navigator.serviceWorker.register("/sw.js").then((registration) => {
      if (!active) {
        return;
      }

      registrationRef.current = registration;
      watch(registration);
    }).catch(() => {});

    function checkForUpdate() {
      registrationRef.current?.update().catch(() => {});
    }

    function onVisible() {
      if (document.visibilityState === "visible") {
        checkForUpdate();
      }
    }

    document.addEventListener("visibilitychange", onVisible);
    const interval = window.setInterval(checkForUpdate, updateCheckMs);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  function refresh() {
    const waiting = registrationRef.current?.waiting;

    if (!waiting) {
      window.location.reload();
      return;
    }

    refreshingRef.current = true;
    waiting.addEventListener("statechange", () => {
      if (waiting.state === "activated") {
        window.location.reload();
      }
    });
    waiting.postMessage("skip-waiting");
  }

  if (!updateReady) {
    return null;
  }

  return (
    <div role="status" className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <p className="min-w-0 flex-1 text-sm">A new version of Kama Expenses is ready.</p>
        <Button size="sm" onClick={refresh}>
          Refresh
        </Button>
      </div>
    </div>
  );
}
