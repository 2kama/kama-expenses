"use client";

import { useEffect, useState } from "react";
import {
  ledgerMonthId,
  listenToLedgerEntries,
} from "@/lib/ledgers";
import { LedgerEntry } from "@/utils/type";

export function useLedgerMonthEntries(
  ledgerId: string | null,
  year: number,
  month: string,
) {
  const periodId = ledgerId ? ledgerMonthId(year, month) : "";
  const [snapshot, setSnapshot] = useState<{
    key: string;
    entries: LedgerEntry[];
  }>({ key: "", entries: [] });

  useEffect(() => {
    if (!ledgerId) {
      return;
    }

    const key = ledgerMonthId(year, month);
    let cancelled = false;
    const unsubscribe = listenToLedgerEntries(ledgerId, key, (entries) => {
      if (!cancelled) {
        setSnapshot({ key, entries });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [ledgerId, month, year]);

  if (!ledgerId || snapshot.key !== periodId) {
    return [];
  }

  return snapshot.entries;
}
