"use client";

import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { redirect, useRouter } from "next/navigation";
import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/Forms/button";
import { FormError } from "@/components/Forms/form-error";
import { TextField } from "@/components/Forms/text-field";
import { useAuthUser } from "@/components/auth-provider";
import { auth } from "@/lib/firebase";
import { createUserProfile, ensureUserProfile } from "@/lib/users";

function authErrorMessage(error: unknown) {
  if (!(error instanceof FirebaseError)) {
    return "Something went wrong. Try again.";
  }

  switch (error.code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was closed before it finished.";
    case "auth/too-many-requests":
      return "Too many attempts. Try again later.";
    case "permission-denied":
      return "Could not save the user profile.";
    default:
      return "Something went wrong. Try again.";
  }
}

function ResetPasswordDialog({
  email,
  pending,
  error,
  sent,
  onEmailChange,
  onClose,
  onSubmit,
}: {
  email: string;
  pending: boolean;
  error: string;
  sent: boolean;
  onEmailChange: (email: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const titleId = useId();

  return (
    <Dialog
      labelledBy={titleId}
      onClose={onClose}
      canDismiss={!pending}
      className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl"
    >
        <h2 id={titleId} className="text-base font-semibold">
          Reset password
        </h2>
        {sent ? (
          <>
            <p className="mt-2 text-sm text-muted">
              Check your email for a reset link.
            </p>
            <div className="mt-4 flex justify-end">
              <Button type="button" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        ) : (
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
            <p className="text-sm text-muted">
              Enter your email and we&apos;ll send a link to choose a new password.
            </p>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              required
            />
            <FormError>{error}</FormError>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onClose}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={pending || !email.trim()}>
                Send link
              </Button>
            </div>
          </form>
        )}
    </Dialog>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signOut } = useAuthUser();
  const loginFormRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetPending, setResetPending] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    function leaveIfSignedIn() {
      if (auth.currentUser) {
        router.replace("/dashboard");
      }
    }

    window.addEventListener("pageshow", leaveIfSignedIn);
    return () => window.removeEventListener("pageshow", leaveIfSignedIn);
  }, [router]);

  if (!loading && user) {
    redirect("/dashboard");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard");
    } catch (error) {
      setLoginError(authErrorMessage(error));
      setPending(false);
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegisterError("");

    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName") ?? "").trim();
    const lastName = String(form.get("lastName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const passwordRepeat = String(form.get("passwordRepeat") ?? "");

    if (password !== passwordRepeat) {
      setRegisterError("Passwords do not match.");
      return;
    }

    setPending(true);

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );

      try {
        await createUserProfile(credential.user, { firstName, lastName });
      } catch (error) {
        await deleteUser(credential.user);
        throw error;
      }

      router.push("/dashboard");
    } catch (error) {
      setRegisterError(authErrorMessage(error));
      setPending(false);
    }
  }

  function openReset() {
    const formEmail = loginFormRef.current
      ? String(new FormData(loginFormRef.current).get("email") ?? "").trim()
      : "";

    setResetEmail(formEmail);
    setResetError("");
    setResetSent(false);
    setResetOpen(true);
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = resetEmail.trim();

    if (!email || resetPending) {
      return;
    }

    setResetError("");
    setResetPending(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (error) {
      if (error instanceof FirebaseError && error.code === "auth/user-not-found") {
        setResetSent(true);
      } else {
        setResetError(authErrorMessage(error));
      }
    } finally {
      setResetPending(false);
    }
  }

  async function handleGoogle() {
    setGoogleError("");
    setPending(true);

    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());

      try {
        await ensureUserProfile(credential.user);
      } catch (error) {
        await signOut();
        throw error;
      }

      router.push("/dashboard");
    } catch (error) {
      setGoogleError(authErrorMessage(error));
      setPending(false);
    }
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Kama Expenses</h1>
      <p className="mt-1 text-sm text-muted">
        Sign in to your household ledger.
      </p>
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <Button
        type="button"
        onClick={handleGoogle}
        disabled={pending}
        className="w-full bg-[#EA4335]! text-white! hover:bg-[#C5221F]! hover:opacity-100! sm:w-auto"
      >
        Continue with Google
      </Button>
      <FormError>{googleError}</FormError>

      <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-10">
        <form ref={loginFormRef} onSubmit={handleLogin} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Log in</h2>
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={openReset}
            disabled={pending}
            className="-mt-2 self-end text-sm text-muted hover:text-foreground disabled:opacity-60"
          >
            Forgot password?
          </button>
          <FormError>{loginError}</FormError>
          <Button type="submit" disabled={pending} className="mt-2">
            Log in
          </Button>
        </form>

        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Register</h2>
          <TextField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
          />
          <TextField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            required
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
          />
          <TextField
            label="Repeat password"
            name="passwordRepeat"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
          />
          <FormError>{registerError}</FormError>
          <Button type="submit" disabled={pending} className="mt-2">
            Create account
          </Button>
        </form>
      </div>
      </div>
      {resetOpen ? (
        <ResetPasswordDialog
          email={resetEmail}
          pending={resetPending}
          error={resetError}
          sent={resetSent}
          onEmailChange={setResetEmail}
          onClose={() => {
            if (!resetPending) {
              setResetOpen(false);
            }
          }}
          onSubmit={handleReset}
        />
      ) : null}
    </main>
  );
}
