"use client";

import { ArrowUp, Plus } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/Forms/button";
import { IconButton } from "@/components/Forms/icon-button";
import { CurrencyAmount } from "@/components/currency-amount";
import { HintPopup } from "@/components/hint-popup";
import { ExpenseChart } from "@/components/expense-chart";
import { ExpensePeriodControl } from "@/components/expense-period-control";
import { ExpenseTable } from "@/components/expense-table";
import { useAuthUser } from "@/components/auth-provider";
import { RequireAuth } from "@/components/require-auth";
import { setHintLedgerPage } from "@/lib/hints";
import { getLedger } from "@/lib/ledgers";
import { pageTitle } from "@/lib/page-title";
import { useLedgerMonthEntries } from "@/lib/use-ledger-entries";
import { InviteMemberModal } from "./invite-member-modal";
import { LedgerNotFound } from "./ledger-not-found";
import { sameEmail } from "@/utils/helperFunctions";
import { Ledger } from "@/utils/type";

export function LedgerScreen({ ledgerId }: { ledgerId: string }) {
  useLayoutEffect(() => {
    setHintLedgerPage(true);

    return () => setHintLedgerPage(false);
  }, []);

  return (
    <RequireAuth>
      <LedgerView ledgerId={ledgerId} />
    </RequireAuth>
  );
}

function isLedgerMember(ledger: Ledger, email: string | null | undefined) {
  return ledger.members.some((member) => sameEmail(member, email ?? ""));
}

const scrollTravel = 500;
const scrollActionGapMs = 200;

function pageScroller() {
  return document.scrollingElement ?? document.documentElement;
}

function ScrollShortcut({ edge }: { edge: "top" | "bottom" }) {
  const [visible, setVisible] = useState(false);
  const towardBottom = edge === "bottom";

  useEffect(() => {
    let lastTop = pageScroller().scrollTop;
    let actionStart: number | null = null;
    let movingToward = false;
    let idleTimer = 0;

    function distanceToDestination() {
      const scroller = pageScroller();

      return towardBottom
        ? scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight
        : scroller.scrollTop;
    }

    function finishScroll() {
      if (actionStart === null) {
        return;
      }

      const top = pageScroller().scrollTop;
      const traveled = movingToward
        ? towardBottom
          ? top - actionStart
          : actionStart - top
        : 0;
      actionStart = null;

      if (distanceToDestination() < scrollTravel) {
        setVisible(false);
        return;
      }

      setVisible(traveled >= scrollTravel);
    }

    function onScroll() {
      const top = pageScroller().scrollTop;
      const delta = top - lastTop;
      lastTop = top;

      if (delta === 0) {
        return;
      }

      const towardDestination = towardBottom ? delta > 0 : delta < 0;

      if (
        actionStart === null ||
        (towardDestination !== movingToward && Math.abs(delta) >= 8)
      ) {
        actionStart = top - delta;
        movingToward = towardDestination;
      }

      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(finishScroll, scrollActionGapMs);
    }

    function onLayoutChange() {
      lastTop = pageScroller().scrollTop;

      if (distanceToDestination() < scrollTravel) {
        setVisible(false);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onLayoutChange);
    const observer = new ResizeObserver(onLayoutChange);
    observer.observe(document.body);

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onLayoutChange);
      observer.disconnect();
    };
  }, [towardBottom]);

  if (!visible) {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20">
      <IconButton
        label={towardBottom ? "Add an item" : "Back to top"}
        className="opacity-80 shadow-lg"
        onClick={() => {
          const scroller = pageScroller();

          window.scrollTo({
            top: towardBottom ? scroller.scrollHeight : 0,
            behavior: "smooth",
          });
        }}
      >
        {towardBottom ? (
          <Plus className="size-4" aria-hidden />
        ) : (
          <ArrowUp className="size-4" aria-hidden />
        )}
      </IconButton>
    </div>
  );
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
    <>
      <ScrollShortcut edge="bottom" />
      <ScrollShortcut edge="top" />
      <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{ledger.name}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            <CurrencyAmount amount={ledger.netWorth} currency={ledger.currency} />
          </h1>
        </div>
        <div className="relative self-start">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setInviteOpen(true)}
          >
            Invite
          </Button>
          <HintPopup id="invite" align="startOnNarrow" />
        </div>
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
    </>
  );
}
