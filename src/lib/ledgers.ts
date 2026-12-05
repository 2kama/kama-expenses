import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Ledger, LedgerCategory, LedgerEntry } from "@/utils/type";
import { defaultLedgerCategories } from "@/utils/constants";

export async function createLedger(input: {
  name: string;
  currency: string;
  netWorth: number;
  ownerEmail: string;
}) {
  const ref = doc(collection(db, "ledger"));
  const ownerEmail = input.ownerEmail.trim();
  const normalizedOwnerEmail = ownerEmail.toLowerCase();
  const ledger: Ledger = {
    id: ref.id,
    name: input.name,
    currency: input.currency,
    netWorth: input.netWorth,
    members:
      ownerEmail === normalizedOwnerEmail
        ? [ownerEmail]
        : [ownerEmail, normalizedOwnerEmail],
    categories: defaultLedgerCategories.map((category) => ({ ...category })),
  };

  await setDoc(ref, ledger);
  return ledger;
}

const categoryIdAlphabet = "abcdefghijklmnopqrstuvwxyz0123456789";

export function newCategoryId(existingIds: string[]) {
  let id = "";

  do {
    id = Array.from({ length: 5 }, () => {
      return categoryIdAlphabet[
        Math.floor(Math.random() * categoryIdAlphabet.length)
      ];
    }).join("");
  } while (existingIds.includes(id));

  return id;
}

export async function updateLedgerCategories(
  ledgerId: string,
  categories: LedgerCategory[],
) {
  await updateDoc(doc(db, "ledger", ledgerId), { categories });
  return categories;
}

export async function addLedgerMembers(ledgerId: string, emails: string[]) {
  const members = [
    ...new Set(
      emails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0),
    ),
  ];

  if (members.length === 0) {
    return members;
  }

  await updateDoc(doc(db, "ledger", ledgerId), {
    members: arrayUnion(...members),
  });

  return members;
}

export async function removeLedgerMember(
  ledgerId: string,
  email: string,
  storedMembers: string[],
) {
  const normalized = email.trim().toLowerCase();
  const matches = storedMembers.filter(
    (member) => member.trim().toLowerCase() === normalized,
  );

  if (!normalized || matches.length === 0) {
    return;
  }

  await updateDoc(doc(db, "ledger", ledgerId), {
    members: arrayRemove(...matches),
  });
}

export function ledgerMonthId(year: number, month: string) {
  return `${year}${month}`;
}

export function netWorthDelta(
  type: "expense" | "income",
  amount: number,
  action: "add" | "delete",
) {
  const change = type === "income" ? amount : -amount;
  return action === "delete" ? -change : change;
}

export async function addLedgerEntry(input: {
  ledgerId: string;
  year: number;
  month: string;
  item: string;
  date: string;
  type: "expense" | "income";
  category: string;
  amount: number;
  addedBy: string;
}) {
  const ref = doc(
    collection(
      db,
      "ledger",
      input.ledgerId,
      ledgerMonthId(input.year, input.month),
    ),
  );
  const entry: LedgerEntry = {
    id: ref.id,
    date: input.date,
    item: input.item.trim(),
    category: input.category,
    type: input.type,
    amount: input.amount,
    note: "",
    addedBy: input.addedBy.trim().toLowerCase(),
    serverTime: "",
  };

  const batch = writeBatch(db);
  batch.set(ref, {
    ...entry,
    serverTime: serverTimestamp(),
  });
  batch.update(doc(db, "ledger", input.ledgerId), {
    netWorth: increment(netWorthDelta(input.type, input.amount, "add")),
  });
  await batch.commit();
  return entry;
}

export async function deleteLedgerEntry(
  ledgerId: string,
  year: number,
  month: string,
  entry: Pick<LedgerEntry, "id" | "type" | "amount">,
) {
  const batch = writeBatch(db);
  batch.delete(
    doc(db, "ledger", ledgerId, ledgerMonthId(year, month), entry.id),
  );

  if (entry.type === "expense" || entry.type === "income") {
    batch.update(doc(db, "ledger", ledgerId), {
      netWorth: increment(netWorthDelta(entry.type, entry.amount, "delete")),
    });
  }

  await batch.commit();
}

export async function updateLedgerEntryCategory(
  ledgerId: string,
  year: number,
  month: string,
  entryId: string,
  category: string,
) {
  await updateDoc(
    doc(db, "ledger", ledgerId, ledgerMonthId(year, month), entryId),
    { category },
  );
}

export async function updateLedgerEntryNote(
  ledgerId: string,
  year: number,
  month: string,
  entryId: string,
  note: string,
) {
  await updateDoc(
    doc(db, "ledger", ledgerId, ledgerMonthId(year, month), entryId),
    { note },
  );
}

const ledgerMonths = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
];

export async function getLedgerYearEntries(ledgerId: string, year: number) {
  const snapshots = await Promise.all(
    ledgerMonths.map((month) =>
      getDocs(collection(db, "ledger", ledgerId, ledgerMonthId(year, month))),
    ),
  );

  return Object.fromEntries(
    ledgerMonths.map((month, index) => [
      month,
      snapshots[index].docs.map((item) => readLedgerEntry(item.id, item.data())),
    ]),
  );
}

export function listenToLedgerEntries(
  ledgerId: string,
  periodId: string,
  onEntries: (entries: LedgerEntry[]) => void,
) {
  return onSnapshot(
    collection(db, "ledger", ledgerId, periodId),
    (snapshot) => {
      onEntries(
        snapshot.docs.map((item) => readLedgerEntry(item.id, item.data())),
      );
    },
  );
}

export async function getLedger(ledgerId: string): Promise<Ledger | null> {
  const snapshot = await getDoc(doc(db, "ledger", ledgerId));

  if (!snapshot.exists()) {
    return null;
  }

  return readLedgerDocument(snapshot.id, snapshot.data());
}

export async function getMemberLedgers(email: string) {
  const member = email.trim();
  const normalized = member.toLowerCase();

  if (!normalized) {
    return [];
  }

  const snapshot = await getDocs(
    query(
      collection(db, "ledger"),
      where("members", "array-contains", member),
    ),
  );
  const ledgers = new Map<string, Ledger>();

  for (const item of snapshot.docs) {
    const ledger = readLedgerDocument(item.id, item.data());
    const isMember = ledger.members.some(
      (storedMember) => storedMember.trim().toLowerCase() === normalized,
    );

    if (isMember) {
      ledgers.set(ledger.id, ledger);
    }
  }

  return [...ledgers.values()].sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: "base" }),
  );
}

function readLedgerDocument(id: string, data: DocumentData): Ledger {
  return {
    id: String(data.id ?? id),
    name: String(data.name ?? ""),
    currency: String(data.currency ?? ""),
    netWorth: Number(data.netWorth ?? 0),
    members: Array.isArray(data.members) ? data.members.map(String) : [],
    categories: readCategories(data.categories),
  };
}

function readLedgerEntry(id: string, data: DocumentData): LedgerEntry {
  return {
    id,
    date: readEntryDate(data.date),
    item: typeof data.item === "string" ? data.item : "",
    category: typeof data.category === "string" ? data.category : "",
    type: typeof data.type === "string" ? data.type : "",
    amount:
      typeof data.amount === "number" ? data.amount : Number(data.amount ?? 0),
    note: typeof data.note === "string" ? data.note : "",
    addedBy: typeof data.addedBy === "string" ? data.addedBy : "",
    serverTime: readEntryDate(data.serverTime),
  };
}

function readEntryDate(value: unknown) {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" ? value : "";
}

function readCategories(value: unknown): LedgerCategory[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const category = item as Partial<LedgerCategory>;

    if (!category.id || !category.categoryName || !category.color) {
      return [];
    }

    return [
      {
        id: String(category.id),
        categoryName: String(category.categoryName),
        color: String(category.color),
      },
    ];
  });
}
