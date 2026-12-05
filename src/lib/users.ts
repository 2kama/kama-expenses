import type { User } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type UserName = {
  firstName: string;
  lastName: string;
};

export function splitDisplayName(displayName: string | null): UserName {
  const trimmed = displayName?.trim() ?? "";

  if (!trimmed) {
    return { firstName: "", lastName: "" };
  }

  const [firstName, ...rest] = trimmed.split(/\s+/);

  return {
    firstName,
    lastName: rest.join(" "),
  };
}

export async function createUserProfile(user: User, name: UserName) {
  await setDoc(doc(db, "users", user.uid), {
    id: user.uid,
    firstName: name.firstName,
    lastName: name.lastName,
    email: user.email ?? "",
    joinDate: serverTimestamp(),
  });
}

export async function getUserNamesByEmail(emails: string[]) {
  const lookup = [
    ...new Set(
      emails.flatMap((email) => {
        const trimmed = email.trim();

        if (!trimmed) {
          return [];
        }

        const normalized = trimmed.toLowerCase();

        return trimmed === normalized ? [normalized] : [trimmed, normalized];
      }),
    ),
  ];
  const names: Record<string, string> = {};

  for (let index = 0; index < lookup.length; index += 30) {
    const chunk = lookup.slice(index, index + 30);
    const snapshot = await getDocs(
      query(collection(db, "users"), where("email", "in", chunk)),
    );

    for (const item of snapshot.docs) {
      const data = item.data();
      const email = String(data.email ?? "")
        .trim()
        .toLowerCase();
      const name = [data.firstName, data.lastName]
        .map((part) => String(part ?? "").trim())
        .filter(Boolean)
        .join(" ");

      if (email && name) {
        names[email] = name;
      }
    }
  }

  return names;
}

export async function getUserProfile(uid: string) {
  const snapshot = await getDoc(doc(db, "users", uid));

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    firstName: String(data.firstName ?? ""),
    lastName: String(data.lastName ?? ""),
  };
}

export async function ensureUserProfile(user: User) {
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);

  if (snapshot.exists()) {
    return;
  }

  await createUserProfile(user, splitDisplayName(user.displayName));
}
