export type EmailField = {
    id: number;
    value: string;
  };

  export type LedgerEntry = {
    id: string;
    date: string;
    item: string;
    category: string;
    type: string;
    amount: number;
    note: string;
    addedBy: string;
    serverTime: string;
  };

  export type LedgerCategory = {
    id: string;
    color: string;
    categoryName: string;
  };
  
  export type Ledger = {
    id: string;
    name: string;
    currency: string;
    netWorth: number;
    members: string[];
    categories: LedgerCategory[];
  };