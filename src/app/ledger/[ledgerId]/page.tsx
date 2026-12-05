"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/Forms/button";
import { CurrencyAmount } from "@/components/currency-amount";
import { ExpenseChart } from "@/components/expense-chart";
import { ExpensePeriodControl } from "@/components/expense-period-control";
import { ExpenseTable } from "@/components/expense-table";
import { useAuthUser } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { getLedger } from "@/lib/ledgers";
import { pageTitle } from "@/lib/page-title";
import { useLedgerMonthEntries } from "@/lib/use-ledger-entries";
import { InviteMemberModal } from "./invite-member-modal";
import { LedgerNotFound } from "./ledger-not-found";
import { sameEmail } from "@/utils/helperFunctions";
import { Ledger } from "@/utils/type";

export default function LedgerPage() {
  const params = useParams<{ ledgerId: string }>();

  return (
    <RequireAuth>
      <LedgerView ledgerId={params.ledgerId} />
    </RequireAuth>
  );
}

function isLedgerMember(ledger: Ledger, email: string | null | undefined) {
  return ledger.members.some((member) => sameEmail(member, email ?? ""));
}

function LedgerView({ ledgerId }: { ledgerId: string }) {
  const { user, loading } = useAuthUser();
  const [ledger, setLedger] = useState<Ledger | null | undefined>(undefined);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [period, setPeriod] = useState(() => {
    const now = new Date();

    return {
      month: String(now.getMonth() + 1).padStart(2, "0"),
      year: now.getFullYear(),
    };
  });
  const canListen = Boolean(ledger && isLedgerMember(ledger, user?.email));
  const categoryNames = ledger
    ? [
        ...new Set(
          ledger.categories
            .map((category) => category.categoryName.trim())
            .filter(Boolean),
        ),
      ]
    : [];

  if (categoryFilter && ledger && !categoryNames.includes(categoryFilter)) {
    setCategoryFilter("");
  }

  const entries = useLedgerMonthEntries(
    canListen ? ledgerId : null,
    period.year,
    period.month,
  );

  useEffect(() => {
    if (loading || ledger === undefined) {
      document.title = pageTitle("Loading…");
      return;
    }

    document.title =
      ledger && isLedgerMember(ledger, user?.email)
        ? pageTitle(ledger.name.trim() || "Ledger")
        : pageTitle("Ledger not found");
  }, [ledger, loading, user?.email]);

  useEffect(() => {
    let active = true;

    getLedger(ledgerId)
      .then((nextLedger) => {
        if (active) {
          setLedger(nextLedger);
        }
      })
      .catch(() => {
        if (active) {
          setLedger(null);
        }
      });

    return () => {
      active = false;
    };
  }, [ledgerId]);

  if (loading || ledger === undefined) {
    return (
      <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
        <p className="text-sm text-muted">Loading…</p>
      </main>
    );
  }

  if (!ledger || !isLedgerMember(ledger, user?.email)) {
    return <LedgerNotFound />;
  }

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{ledger.name}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            <CurrencyAmount amount={ledger.netWorth} currency={ledger.currency} />
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setInviteOpen(true)}
          className="self-start"
        >
          Invite
        </Button>
      </div>
      <ExpensePeriodControl
        month={period.month}
        year={period.year}
        categories={ledger.categories}
        category={categoryFilter}
        onPeriodChange={setPeriod}
        onCategoryChange={setCategoryFilter}
      />
      <ExpenseChart
        ledgerId={ledger.id}
        year={period.year}
        entries={entries}
        categories={ledger.categories}
        currency={ledger.currency}
      />
      <ExpenseTable
        entries={entries}
        categoryFilter={categoryFilter}
        currency={ledger.currency}
        categories={ledger.categories}
        ledgerId={ledger.id}
        year={period.year}
        month={period.month}
        addedBy={user?.email ?? ""}
        onCategoriesChange={(categories) => {
          setLedger((current) => (current ? { ...current, categories } : current));
        }}
        onNetWorthChange={(delta) => {
          setLedger((current) =>
            current
              ? { ...current, netWorth: current.netWorth + delta }
              : current,
          );
        }}
      />
      {inviteOpen ? (
        <InviteMemberModal
          ledgerId={ledger.id}
          members={ledger.members}
          currentEmail={user?.email ?? ""}
          onClose={() => setInviteOpen(false)}
          onRemoved={(email) => {
            const removed = email.trim().toLowerCase();

            setLedger((current) =>
              current
                ? {
                    ...current,
                    members: current.members.filter(
                      (member) => member.trim().toLowerCase() !== removed,
                    ),
                  }
                : current,
            );
          }}
          onInvited={(emails) => {
            setLedger((current) => {
              if (!current) {
                return current;
              }

              const members = [...current.members];

              for (const email of emails) {
                const alreadyMember = members.some(
                  (member) => member.trim().toLowerCase() === email,
                );

                if (!alreadyMember) {
                  members.push(email);
                }
              }

              return { ...current, members };
            });
          }}
        />
      ) : null}
    </main>
  );
}
