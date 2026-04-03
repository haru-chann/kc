import { db } from "@/lib/firebase";
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc,
  Timestamp,
  writeBatch
} from "firebase/firestore";
import { Notification, NotificationType } from "@/types";

const NOTIFICATIONS_COLLECTION = "notifications";
const TEMPLATES_COLLECTION = "notification_templates";

export const fetchTemplatesByType = async (type: string) => {
  const q = query(collection(db, TEMPLATES_COLLECTION), where("type", "==", type));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
};

export const saveTemplate = async (id: string | null, data: any) => {
  if (id) {
    await updateDoc(doc(db, TEMPLATES_COLLECTION, id), data);
    return id;
  } else {
    const docRef = await addDoc(collection(db, TEMPLATES_COLLECTION), {
      ...data,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  }
};

export const deleteTemplate = async (id: string) => {
  await deleteDoc(doc(db, TEMPLATES_COLLECTION, id));
};

export const getNotificationTemplate = async (type: string) => {
  try {
    const templates = await fetchTemplatesByType(type);
    
    const defaults: any = {
      approved: { subject: "Listing Approved: {title}", body: "Congratulations! Your property listing \"{title}\" has been approved and is now live on KC Estates Hub." },
      rejected: { subject: "Action Required: Listing Update for {title}", body: "We've reviewed your property listing \"{title}\". Unfortunately, it cannot be approved at this time for the following reason: {reason}.\n\nPlease update your listing from your profile and resubmit for review." },
      visit: { subject: "New Visit Request: {title}", body: "You have received a new visit request for your property \"{title}\".\n\nInterested: {name} ({email})\nPlease contact them soon to schedule the visit." }
    };
    
    if (templates.length > 0) return templates[0];
    return defaults[type];
  } catch (error) {
    console.error("Error fetching template:", error);
    return null;
  }
};

export const createNotification = async (
  userId: string, 
  subject: string, 
  body: string, 
  type: NotificationType
) => {
  try {
    const docRef = await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
      userId,
      subject,
      body,
      type,
      read: false,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    console.error("Error creating notification:", error);
  }
};

export const fetchNotifications = async (userId: string): Promise<Notification[]> => {
  try {
    const q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where("userId", "==", userId)
    );
    
    const snapshot = await getDocs(q);
    const notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
    
    // Sort in memory to avoid requiring a composite index
    return notifications.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error: any) {
    console.error("Error fetching notifications:", error);
    return [];
  }
};

export const markAsRead = async (id: string) => {
  const docRef = doc(db, NOTIFICATIONS_COLLECTION, id);
  await updateDoc(docRef, {
    read: true,
    openedAt: new Date().toISOString()
  });
};

export const markAllAsRead = async (userId: string) => {
  const q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where("userId", "==", userId),
    where("read", "==", false)
  );
  
  const snapshot = await getDocs(q);
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  
  snapshot.docs.forEach(docSnap => {
    batch.update(docSnap.ref, { 
      read: true, 
      openedAt: now 
    });
  });
  
  await batch.commit();
};

export const deleteNotification = async (id: string) => {
  await deleteDoc(doc(db, NOTIFICATIONS_COLLECTION, id));
};

export const cleanupExpiredNotifications = async (userId: string) => {
  const q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where("userId", "==", userId),
    where("read", "==", true)
  );
  
  const snapshot = await getDocs(q);
  const tenDaysAgo = new Date();
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
  
  const batch = writeBatch(db);
  let hasExpired = false;
  
  snapshot.docs.forEach(docSnap => {
    const data = docSnap.data();
    if (data.openedAt) {
      const openedAtDate = new Date(data.openedAt);
      if (openedAtDate < tenDaysAgo) {
        batch.delete(docSnap.ref);
        hasExpired = true;
      }
    }
  });
  
  if (hasExpired) {
    await batch.commit();
  }
};
