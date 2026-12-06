export type HintStep = {
  id: string;
  text: string;
};

export const hintSteps: HintStep[] = [
  {
    id: "account-menu",
    text: "Open your account menu. Switch between light and dark, open your ledgers, and log in or out.",
  },
  {
    id: "invite",
    text: "Invite someone to this ledger. They can add income and expenses with you.",
  },
  {
    id: "period",
    text: "Choose the month and year. The chart and the list show that period.",
  },
  {
    id: "add-item",
    text: "Add an item for this month. Set the name, date, type, category, and amount.",
  },
  {
    id: "add-category",
    text: "Add a new category. Choose a name and a color, then use it on items.",
  },
];

const storageKey = "kamaHintsDismissed";

type HintSnapshot = {
  step: number;
  total: number;
  current: HintStep | null;
};

const serverSnapshot: HintSnapshot = {
  step: 0,
  total: hintSteps.length,
  current: null,
};

let step = 0;
let dismissed = false;
let onLedgerPage = false;
let ready = false;
let snapshot: HintSnapshot = serverSnapshot;
const listeners = new Set<() => void>();

function buildSnapshot(): HintSnapshot {
  return {
    step,
    total: hintSteps.length,
    current:
      onLedgerPage && !dismissed ? (hintSteps[step] ?? null) : null,
  };
}

function publish() {
  snapshot = buildSnapshot();

  for (const listener of listeners) {
    listener();
  }
}

function dismissHints() {
  dismissed = true;

  try {
    localStorage.setItem(storageKey, "1");
  } catch {
    // The tour still closes for this visit.
  }

  publish();
}

export function subscribeHints(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getHintSnapshot() {
  if (!ready && typeof window !== "undefined") {
    ready = true;

    try {
      dismissed = localStorage.getItem(storageKey) === "1";
    } catch {
      dismissed = false;
    }

    snapshot = buildSnapshot();
  }

  return snapshot;
}

export function getHintServerSnapshot() {
  return serverSnapshot;
}

export function setHintLedgerPage(active: boolean) {
  if (onLedgerPage === active) {
    return;
  }

  onLedgerPage = active;
  publish();
}

export function nextHint() {
  if (dismissed) {
    return;
  }

  if (step >= hintSteps.length - 1) {
    dismissHints();
    return;
  }

  step += 1;
  publish();
}

export function skipHints() {
  dismissHints();
}

