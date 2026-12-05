import { Button } from "@/components/Forms/button";

export function LedgerNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Ledger not found</h1>
      <p className="mt-2 text-sm text-muted">
        This ledger could not be found.
      </p>
      <Button href="/dashboard" className="mt-6">
        Back to dashboard
      </Button>
    </main>
  );
}
