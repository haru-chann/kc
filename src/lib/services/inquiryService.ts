import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs, doc, updateDoc, addDoc, deleteDoc } from "firebase/firestore";
import { Inquiry } from "@/types";
import { createNotification, getNotificationTemplate } from "./notificationService";

const INQUIRIES_COLLECTION = "inquiries";

export async function createInquiry(data: Omit<Inquiry, "id">): Promise<void> {
  await addDoc(collection(db, INQUIRIES_COLLECTION), data);
  
  const template = await getNotificationTemplate("visit");
  const subject = template.subject
    .replace(/{title}/g, data.propertyTitle)
    .replace(/{name}/g, data.userName)
    .replace(/{email}/g, data.userEmail);
    
  const body = template.body
    .replace(/{title}/g, data.propertyTitle)
    .replace(/{name}/g, data.userName)
    .replace(/{email}/g, data.userEmail);

  await createNotification(data.propertyOwnerId, subject, body, "visit");
}

export async function getUserInquiries(userId: string): Promise<Inquiry[]> {
  const q = query(
    collection(db, INQUIRIES_COLLECTION),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Inquiry[];
}

export async function getAdminInquiries(): Promise<Inquiry[]> {
  const q = query(
    collection(db, INQUIRIES_COLLECTION),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Inquiry[];
}

export async function updateInquiryStatus(id: string, status: string): Promise<void> {
  await updateDoc(doc(db, INQUIRIES_COLLECTION, id), { status });
}

export async function deleteInquiry(id: string): Promise<void> {
  await deleteDoc(doc(db, INQUIRIES_COLLECTION, id));
}
