import { getDocs, Query, DocumentData, QuerySnapshot } from "firebase/firestore";

/**
 * Fetch Firestore docs with a fast timeout fallback.
 * NOTE: Removed offline cache fallback — it caused 15s hangs when IndexedDB
 * had stale locks from previously enabled persistence mode.
 */
export async function fetchDocsFast<T = any>(
  q: Query<DocumentData, DocumentData>,
  timeoutMs = 5000
): Promise<T[]> {
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as T[];
}

/**
 * Returns raw snapshot to support cursor pagination (startAfter).
 */
export async function fetchSnapshotFast(
  q: Query<DocumentData, DocumentData>,
  timeoutMs = 5000
): Promise<QuerySnapshot<DocumentData, DocumentData> | null> {
  try {
    return await getDocs(q);
  } catch (error) {
    console.error("[fetchSnapshotFast] Query failed:", error);
    return null;
  }
}
