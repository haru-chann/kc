import { db } from "@/lib/firebase";
import { collection, query, orderBy, getDocs, doc, setDoc } from "firebase/firestore";

const USERS_COLLECTION = "users";

export interface UserAdminView {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
}

export async function getAllUsersAdmin(): Promise<UserAdminView[]> {
  const q = query(collection(db, USERS_COLLECTION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as UserAdminView[];
}

// Fallback logic for updating custom claims via functions will be added to the UI, 
// but this manages the local document reflection.
export async function updateUserRoleDoc(id: string, role: string): Promise<void> {
  await setDoc(doc(db, USERS_COLLECTION, id), { role }, { merge: true });
}
