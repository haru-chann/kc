import { db } from "@/lib/firebase";
import { collection, query, orderBy, getDocs, doc, updateDoc, deleteDoc, addDoc } from "firebase/firestore";

const CONTACTS_COLLECTION = "contacts";

export interface Contact {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "read" | "replied";
  createdAt: string;
}

export async function submitContactForm(data: Omit<Contact, "id" | "status" | "createdAt">): Promise<void> {
  await addDoc(collection(db, CONTACTS_COLLECTION), {
    ...data,
    status: "new",
    createdAt: new Date().toISOString()
  });
}

export async function getAdminContacts(): Promise<Contact[]> {
  const q = query(
    collection(db, CONTACTS_COLLECTION),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Contact[];
}

export async function updateContactStatus(id: string, status: string): Promise<void> {
  await updateDoc(doc(db, CONTACTS_COLLECTION, id), { status });
}

export async function deleteContactMessage(id: string): Promise<void> {
  await deleteDoc(doc(db, CONTACTS_COLLECTION, id));
}
