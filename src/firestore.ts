import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import type { AttemptRecord } from "./types";

export async function submitAttempt(record: AttemptRecord): Promise<void> {
  // One document per run
  await addDoc(collection(db, "attempts"), {
    ...record,
    createdAt: serverTimestamp(),
  });
}
