# Kama Expenses

A shared household ledger. Family members sign in, keep income and expenses in one place, and see what is left.

## What it does

- Sign in with email and password, or with Google. A forgotten password sends a reset link.
- The dashboard lists every ledger the signed-in email belongs to.
- A ledger starts with a balance, then records income and expenses. Each entry has a date, an amount, a category, and an optional note.
- Categories have a name and a color. New ledgers start with Income and Groceries.
- The balance updates when an entry is added or removed. A chart shows the year.
- Invite other people by email. Members can be removed; you cannot remove yourself.
- Light and dark follow the system until someone toggles the theme.

## Run it

This project uses Yarn.

```bash
yarn install
cp .env.example .env.local
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

`.env.local` needs the Firebase web config: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, and `NEXT_PUBLIC_FIREBASE_APP_ID`. Copy the names from `.env.example` and fill in the values from the Firebase project.

In Firebase, turn on email/password and Google sign-in. Publish `firestore.rules` from the Firebase console before sharing the app; the file in this repo is not deployed on its own.

```bash
yarn build
yarn start
```
