"use client";

import { Check, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useId, useState } from "react";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/Forms/button";
import { FormError } from "@/components/Forms/form-error";
import { IconButton } from "@/components/Forms/icon-button";
import { TextInput } from "@/components/Forms/text-field";
import { addLedgerMembers, removeLedgerMember } from "@/lib/ledgers";
import { getUserNamesByEmail } from "@/lib/users";
import { isPermissionDenied } from "@/lib/errors";
import { isValidEmail, sameEmail } from "@/utils/helperFunctions";
import { EmailField } from "@/utils/type";

function listedMembers(members: string[]) {
  return members.filter((member, index, all) => {
    const email = member.trim().toLowerCase();

    if (!email) {
      return false;
    }

    return (
      all.findIndex((item) => item.trim().toLowerCase() === email) === index
    );
  });
}

function RemoveMemberPopup({
  label,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  label: string;
  pending: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();

  return (
    <Dialog
      labelledBy={titleId}
      onClose={onClose}
      canDismiss={!pending}
      zIndexClassName="z-40"
      className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl"
    >
        <h2 id={titleId} className="text-base font-semibold">
          Remove {label}?
        </h2>
        <FormError>{error}</FormError>
        <div className="mt-4 flex justify-end">
          <IconButton
            label="Close"
            border={false}
            onClick={onClose}
            disabled={pending}
          >
            <X className="size-4" aria-hidden />
          </IconButton>
          <IconButton
            label="Remove"
            border={false}
            isError
            onClick={onConfirm}
            disabled={pending}
          >
            <Check className="size-4" aria-hidden />
          </IconButton>
        </div>
    </Dialog>
  );
}

export function InviteMemberModal({
  ledgerId,
  members,
  currentEmail,
  onClose,
  onInvited,
  onRemoved,
}: {
  ledgerId: string;
  members: string[];
  currentEmail: string;
  onClose: () => void;
  onInvited: (emails: string[]) => void;
  onRemoved: (email: string) => void;
}) {
  const titleId = useId();
  const [fields, setFields] = useState<EmailField[]>([{ id: 0, value: "" }]);
  const [nextId, setNextId] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null);
  const [removePending, setRemovePending] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [membersOpen, setMembersOpen] = useState(false);
  const [headerPressed, setHeaderPressed] = useState(false);
  const filledEmails = fields
    .map((field) => field.value.trim())
    .filter((email) => email.length > 0);
  const hasInvalidEmail = filledEmails.some((email) => !isValidEmail(email));
  const canSubmit = filledEmails.length > 0 && !hasInvalidEmail && !pending;
  const membersToShow = listedMembers(members);
  const removeLabel = memberToRemove
    ? names[memberToRemove.trim().toLowerCase()] || memberToRemove.trim()
    : "";

  useEffect(() => {
    let active = true;

    getUserNamesByEmail(members)
      .then((nextNames) => {
        if (active) {
          setNames(nextNames);
        }
      })
      .catch(() => {
        if (active) {
          setNames({});
        }
      });

    return () => {
      active = false;
    };
  }, [members]);

  function addField() {
    setFields((current) => [...current, { id: nextId, value: "" }]);
    setNextId((current) => current + 1);
  }

  function closeRemovePopup() {
    if (removePending) {
      return;
    }

    setRemoveError("");
    setMemberToRemove(null);
  }

  async function confirmRemove() {
    if (!memberToRemove || removePending) {
      return;
    }

    if (sameEmail(memberToRemove, currentEmail)) {
      closeRemovePopup();
      return;
    }

    setRemoveError("");
    setRemovePending(true);

    try {
      await removeLedgerMember(ledgerId, memberToRemove, members);
      onRemoved(memberToRemove);
      setMemberToRemove(null);
    } catch (caught) {
      setRemoveError(
        isPermissionDenied(caught)
          ? "Could not remove this member."
          : "Could not remove this member. Try again.",
      );
    } finally {
      setRemovePending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setError("");
    setPending(true);

    try {
      const added = await addLedgerMembers(ledgerId, filledEmails);
      onInvited(added);
      onClose();
    } catch (caught) {
      setError(
        isPermissionDenied(caught)
          ? "Could not update the ledger members."
          : "Could not send the invites. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <>
      <Dialog
        labelledBy={titleId}
        onClose={onClose}
        canDismiss={!pending && !removePending && !memberToRemove}
      >
        <h2 id={titleId} className="text-xl font-semibold">
          Invite someone
        </h2>
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {fields.map((field, index) => {
              const isLast = index === fields.length - 1;

              return (
                <div key={field.id} className="flex items-center gap-2">
                  <TextInput
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="Email of invitee"
                    autoFocus={index === 0}
                    aria-label={`Email ${index + 1}`}
                    value={field.value}
                    onChange={(event) => {
                      const value = event.target.value;
                      setFields((current) =>
                        current.map((item) =>
                          item.id === field.id ? { ...item, value } : item,
                        ),
                      );
                    }}
                  />
                  {isLast ? (
                    <IconButton
                      label="Add another email"
                      onClick={addField}
                      disabled={pending}
                    >
                      <Plus className="size-4" aria-hidden />
                    </IconButton>
                  ) : (
                    <span className="size-10 shrink-0" aria-hidden />
                  )}
                </div>
              );
            })}
          </div>
          <FormError>{error}</FormError>
          <div className="mt-2 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={pending || removePending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!canSubmit || removePending}>
              Invite
            </Button>
          </div>
        </form>
        <div className="mt-5 border-t border-line pt-4">
          <button
            type="button"
            aria-expanded={membersOpen}
            onClick={() => {
              setMembersOpen((open) => !open);
              setHeaderPressed(false);
              requestAnimationFrame(() => setHeaderPressed(true));
            }}
            onAnimationEnd={(event) => {
              if (event.currentTarget === event.target) {
                setHeaderPressed(false);
              }
            }}
            className={[
              "-mx-2 flex h-10 w-[calc(100%+1rem)] items-center justify-between rounded-lg px-2 text-sm font-medium",
              headerPressed ? "motion-safe:animate-accordion-press" : "",
            ].join(" ")}
          >
            Current members
            <ChevronDown
              className={[
                "size-4 shrink-0 transition-transform duration-200",
                membersOpen ? "rotate-180" : "",
              ].join(" ")}
              aria-hidden
            />
          </button>
          {membersOpen ? (
            <ul className="mt-2">
              {membersToShow.map((member) => {
                const email = member.trim().toLowerCase();
                const label = names[email] || member.trim();
                const isSelf = sameEmail(member, currentEmail);

                return (
                  <li
                    key={email}
                    className={[
                      "flex items-center gap-2",
                      isSelf ? "h-10" : "",
                    ].join(" ")}
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
                    {isSelf ? null : (
                      <IconButton
                        label={`Remove ${label}`}
                        border={false}
                        isError
                        onClick={() => {
                          setRemoveError("");
                          setMemberToRemove(member);
                        }}
                        disabled={pending || removePending}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </Dialog>
      {memberToRemove ? (
        <RemoveMemberPopup
          label={removeLabel}
          pending={removePending}
          error={removeError}
          onClose={closeRemovePopup}
          onConfirm={confirmRemove}
        />
      ) : null}
    </>
  );
}
