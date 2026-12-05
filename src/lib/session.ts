import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

function removeFirebaseKeys(storage: Storage) {
  for (const key of Object.keys(storage)) {
    if (key.toLowerCase().includes("firebase")) {
      storage.removeItem(key);
    }
  }
}

function deleteDatabase(name: string) {
  return new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

export async function clearAuthSession() {
  try {
    await signOut(auth);
  } catch {
    // The local copies are still removed below.
  }

  removeFirebaseKeys(localStorage);
  removeFirebaseKeys(sessionStorage);
  await deleteDatabase("firebaseLocalStorageDb");
}
