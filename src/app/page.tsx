import type { Metadata } from "next";
import { Button } from "@/components/Forms/button";
import { pageTitle } from "@/lib/page-title";

export const metadata: Metadata = {
  title: pageTitle("Household income and expenses"),
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16 sm:px-6">
      <p className="text-sm font-medium text-muted">Kama Expenses</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">
        Household income and expenses.
      </h1>
      <p className="mt-3 text-muted">
        See what came in, what went out, and what is left.
      </p>
      <Button href="/login" className="mt-8 self-start">
        Log in
      </Button>
    </main>
  );
}
