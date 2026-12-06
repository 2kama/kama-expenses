import { LedgerCategory } from "./type";

export const currencies = [
    "USD",
    "EUR",
    "GBP",
    "CAD",
    "AUD",
    "NGN",
    "GHS",
    "KES",
    "ZAR",
    "INR",
    "JPY",
    "CNY",
  ];

export const currencySymbols = {
    "USD": "$",
    "EUR": "€",
    "GBP": "£",
    "CAD": "C$",
    "AUD": "A$",
    "NGN": "₦",
    "GHS": "₵",
    "KES": "₹",
    "ZAR": "R",
    "INR": "₹",
    "JPY": "¥",
    "CNY": "¤",
  };

  export const defaultLedgerCategories: LedgerCategory[] = [
    { id: "uile3", color: "#50984f", categoryName: "Salary" },
    { id: "op65u", color: "#a79534", categoryName: "Groceries" },
  ];