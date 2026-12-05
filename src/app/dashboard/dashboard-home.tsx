"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CreateLedgerModal } from "@/app/dashboard/create-ledger-modal";
import { Button } from "@/components/Forms/button";
import { CurrencyAmount } from "@/components/currency-amount";
import { useAuthUser } from "@/components/auth-provider";
import { isPermissionDenied } from "@/lib/errors";
import { getMemberLedgers } from "@/lib/ledgers";
import { getUserNamesByEmail } from "@/lib/users";
import type { Ledger } from "@/utils/type";

function memberLabels(members: string[], names: Record<string, string>) {
  const seen = new Set<string>();
  const labels: { email: string; name: string }[] = [];

  for (const member of members) {
    const email = member.trim();
    const key = email.toLowerCase();

    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    labels.push({ email: key, name: names[key] || email });
  }

  return labels;
}

function MemberCount({
  members,
  names,
}: {
  members: string[];
  names: Record<string, string>;
}) {
  const labels = memberLabels(members, names);
  const count = labels.length;

  return (
    <span className="group relative inline-flex items-center gap-1 text-sm text-muted">
      <Users className="size-4" aria-hidden />
      <span className="tabular-nums">{count}</span>
      {labels.length > 0 ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 flex -translate-x-1/2 flex-col gap-0.5 rounded-md bg-foreground px-2 py-1 text-left text-xs whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100"
        >
          {labels.map((label) => (
            <span key={label.email}>{label.name}</span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

export function DashboardHome() {
  const { user, loading } = useAuthUser();
  const [open, setOpen] = useState(false);
  const [ledgers, setLedgers] = useState<Ledger[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) {
      return;
    }

    const email = user?.email?.trim() ?? "";

    if (!email) {
      setLedgers([]);
      return;
    }

    let active = true;
    setLedgers(null);
    setNames({});
    setError("");

    getMemberLedgers(email)
      .then(async (nextLedgers) => {
        if (!active) {
          return;
        }

        setLedgers(nextLedgers);

        try {
          const nextNames = await getUserNamesByEmail(
            nextLedgers.flatMap((ledger) => ledger.members),
          );

          if (active) {
            setNames(nextNames);
          }
        } catch {
          if (active) {
            setNames({});
          }
        }
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setLedgers([]);
        setError(
          isPermissionDenied(caught)
            ? "Could not load your ledgers."
            : "Could not load your ledgers. Try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [loading, user?.email]);

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Ledgers</h1>
          <p className="mt-1 max-w-md text-sm text-muted">
            Start a ledger for the household, then add income and expenses.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setOpen(true)}
          className="self-start"
        >
          Create ledger
        </Button>
      </div>
      {error ? <p className="mt-6 text-sm text-red-600">{error}</p> : null}
      {loading || ledgers === null ? (
        <p className="mt-6 text-sm text-muted">Loading…</p>
      ) : ledgers.length === 0 ? (
        error ? null : <p className="mt-6 text-sm text-muted">No ledgers yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {ledgers.map((ledger) => (
            <li key={ledger.id}>
              <Link
                href={`/ledger/${ledger.id}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-4 py-4 transition-colors hover:bg-black/5 sm:px-5 dark:hover:bg-white/10"
              >
                <span className="min-w-0 truncate font-medium">{ledger.name}</span>
                <span className="flex shrink-0 items-center gap-4">
                  <MemberCount members={ledger.members} names={names} />
                  <span className="text-sm tabular-nums">
                    <CurrencyAmount
                      amount={ledger.netWorth}
                      currency={ledger.currency}
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {open ? <CreateLedgerModal onClose={() => setOpen(false)} /> : null}
    </main>
  );
}
