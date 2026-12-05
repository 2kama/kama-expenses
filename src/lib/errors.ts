import { FirebaseError } from "firebase/app";

export function isPermissionDenied(error: unknown) {
  return error instanceof FirebaseError && error.code === "permission-denied";
}
