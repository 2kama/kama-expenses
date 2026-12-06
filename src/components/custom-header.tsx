"use client";

import { CircleUser } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuthUser } from "@/components/auth-provider";
import { HintPopup } from "@/components/hint-popup";
import { useTheme } from "@/components/theme-provider";
import { getUserProfile } from "@/lib/users";

const menuItemClassName =
  "block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10";

export function CustomHeader() {
  const router = useRouter();
  const { user, loading, signOut } = useAuthUser();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const userId = user?.uid ?? null;
  const fullName =
    profileName || user?.displayName?.trim() || user?.email || "";

  if (userId !== profileUserId) {
    setProfileUserId(userId);
    setProfileName("");
  }

  useEffect(() => {
    if (!user) {
      return;
    }

    let active = true;

    getUserProfile(user.uid)
      .then((profile) => {
        if (!active) {
          return;
        }

        const name = [profile?.firstName, profile?.lastName]
          .map((part) => part?.trim() ?? "")
          .filter(Boolean)
          .join(" ");

        if (name) {
          setProfileName(name);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function handleSignOut() {
    setOpen(false);
    await signOut();
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
      <Link
        href={user ? "/dashboard" : "/"}
        className="flex items-center gap-2 text-base font-semibold tracking-tight"
      >
        <img
          src="/logo-mark-light.png"
          alt=""
          className="h-5 w-auto dark:hidden"
        />
        <img
          src="/logo-mark-dark.png"
          alt=""
          className="hidden h-5 w-auto dark:block"
        />
        Kama Expenses
      </Link>
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="rounded-full p-1.5 text-foreground hover:bg-black/5 dark:hover:bg-white/10"
        >
          <CircleUser className="size-6" aria-hidden />
        </button>
        <HintPopup id="account-menu" />
        {open ? (
          <div
            role="menu"
            className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-surface p-1 shadow-lg"
          >
            {!loading && user ? (
              <>
                {fullName ? (
                  <p className="px-3 py-2 text-sm font-medium">{fullName}</p>
                ) : null}
                <Link
                  href="/dashboard"
                  role="menuitem"
                  className={menuItemClassName}
                  onClick={() => setOpen(false)}
                >
                  Dashboard
                </Link>
              </>
            ) : null}
            {!loading && !user ? (
              <Link
                href="/login"
                role="menuitem"
                className={menuItemClassName}
                onClick={() => setOpen(false)}
              >
                Login
              </Link>
            ) : null}
            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
            >
              <span>Dark mode</span>
              <span
                aria-hidden
                className={[
                  "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                  theme === "dark" ? "bg-foreground" : "bg-zinc-300",
                ].join(" ")}
              >
                <span
                  className={[
                    "absolute top-0.5 size-4 rounded-full shadow-sm transition-transform",
                    theme === "dark"
                      ? "translate-x-4 bg-background"
                      : "translate-x-0.5 bg-white",
                  ].join(" ")}
                />
              </span>
            </button>
            {!loading && user ? (
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className={menuItemClassName}
              >
                Logout
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      </div>
    </header>
  );
}
