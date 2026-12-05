"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useId, useState } from "react";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/Forms/button";
import { FormError } from "@/components/Forms/form-error";
import { SelectField } from "@/components/Forms/select-field";
import { TextField } from "@/components/Forms/text-field";
import { useAuthUser } from "@/components/auth-provider";
import { isPermissionDenied } from "@/lib/errors";
import { createLedger } from "@/lib/ledgers";
import { currencies } from "@/utils/constants";

function createErrorMessage(error: unknown) {
  if (isPermissionDenied(error)) {
    return "Could not save the ledger.";
  }

  return "Could not create the ledger. Try again.";
}

export function CreateLedgerModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const titleId = useId();
  const { user } = useAuthUser();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const email = user?.email?.trim();

    if (!email) {
      setError("Your account needs an email before you can create a ledger.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const currency = String(form.get("currency") ?? "").trim();
    const startingAmount = String(form.get("startingAmount") ?? "").trim();
    const netWorth = startingAmount === "" ? 0 : Number(startingAmount);

    if (!name) {
      setError("Enter a name for the ledger.");
      return;
    }

    if (!Number.isFinite(netWorth) || netWorth < 0) {
      setError("Starting amount must be zero or more.");
      return;
    }

    setPending(true);

    try {
      const ledger = await createLedger({
        name,
        currency,
        netWorth,
        ownerEmail: email,
      });
      router.push(`/ledger/${ledger.id}`);
    } catch (caught) {
      setError(createErrorMessage(caught));
      setPending(false);
    }
  }

  return (
    <Dialog labelledBy={titleId} onClose={onClose} canDismiss={!pending}>
        <h2 id={titleId} className="text-xl font-semibold">
          Create expense ledger
        </h2>
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <TextField label="Name of ledger" name="name" required autoFocus />
          <SelectField
            label="Ledger currency"
            name="currency"
            required
            defaultValue="USD"
          >
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Starting amount"
            name="startingAmount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            helperText="This can be added later with an income entry."
          />
          <FormError>{error}</FormError>
          <div className="mt-2 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending}>
              Create ledger
            </Button>
          </div>
        </form>
    </Dialog>
  );
}
