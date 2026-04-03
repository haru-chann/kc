import { db } from "@/lib/firebase";
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  getDocs, 
  deleteDoc, 
  doc,
  writeBatch
} from "firebase/firestore";

const LOGS_COLLECTION = "activity_logs";

export interface ActivityLog {
  id?: string;
  action: string;
  details: string;
  adminId: string;
  adminName: string;
  createdAt: string;
}

export const logActivity = async (action: string, details: string, admin: { uid: string, name?: string, email: string }) => {
  try {
    // 1. Add new log
    await addDoc(collection(db, LOGS_COLLECTION), {
      action,
      details,
      adminId: admin.uid,
      adminName: admin.name || admin.email,
      createdAt: new Date().toISOString()
    });

    // 2. Cleanup: Keep only 5 most recent (User's specific request)
    const q = query(collection(db, LOGS_COLLECTION), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    
    if (snapshot.docs.length > 5) {
      const batch = writeBatch(db);
      snapshot.docs.slice(5).forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
};

export const fetchRecentActivity = async () => {
  const q = query(collection(db, LOGS_COLLECTION), orderBy("createdAt", "desc"), limit(5));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityLog));
};
