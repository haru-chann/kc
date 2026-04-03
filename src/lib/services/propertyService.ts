import { collection, query, where, orderBy, limit, startAfter, getDocs, getDoc, doc, updateDoc, deleteDoc, addDoc, setDoc, QuerySnapshot, DocumentData } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { Property } from "@/types";

const PROPERTIES_COLLECTION = "properties";

export async function fetchProperties(
  status: string,
  category: string,
  searchKeywords: string[],
  sortBy: string,
  pageParam?: QuerySnapshot<DocumentData> | null,
  priceType?: string,
  minPrice?: number | null,
  maxPrice?: number | null,
  limitCount: number = 20
) {
  let qOptions: any[] = [where("status", "==", status)];

  if (category && category !== "All") {
    qOptions.push(where("propertyType", "==", category));
  }
  
  if (priceType && priceType !== "all") {
    // Current data uses 'sale' and 'rent'. 
    // If param is 'buy', we query for 'sale'.
    const pType = priceType === "buy" ? "sale" : priceType;
    qOptions.push(where("priceType", "==", pType));
  }

  if (minPrice !== undefined && minPrice !== null) {
    qOptions.push(where("price", ">=", minPrice));
  }

  if (maxPrice !== undefined && maxPrice !== null) {
    qOptions.push(where("price", "<=", maxPrice));
  }

  if (searchKeywords && searchKeywords.length > 0) {
    qOptions.push(where("searchKeywords", "array-contains-any", searchKeywords));
  }

  if (sortBy === "Price: Low to High") {
    qOptions.push(orderBy("price", "asc"));
  } else if (sortBy === "Price: High to Low") {
    qOptions.push(orderBy("price", "desc"));
  } else if (sortBy === "A-Z (Alphabetical)") {
    qOptions.push(orderBy("title", "asc"));
  } else if (sortBy === "Z-A (Alphabetical)") {
    qOptions.push(orderBy("title", "desc"));
  } else {
    qOptions.push(orderBy("createdAt", "desc"));
  }

  qOptions.push(limit(limitCount));

  let q = query(collection(db, PROPERTIES_COLLECTION), ...qOptions);
  
  if (pageParam) {
    q = query(q, startAfter(pageParam));
  }

  const snapshot = await getDocs(q);
  const properties = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
  const lastDoc = snapshot.docs.length === limitCount ? snapshot.docs[snapshot.docs.length - 1] : null;

  return { properties, lastDoc };
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const docRef = doc(db, PROPERTIES_COLLECTION, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Property;
  }
  return null;
}

export async function createProperty(data: any): Promise<void> {
  await addDoc(collection(db, PROPERTIES_COLLECTION), data);
}

export async function getUserProperties(userId: string): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
}

export async function getAdminProperties(): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    orderBy("createdAt", "desc"),
    limit(100)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
}

export async function updatePropertyStatus(id: string, status: string): Promise<void> {
  await updateDoc(doc(db, PROPERTIES_COLLECTION, id), { status });
}

export async function togglePropertySponsor(id: string, currentSponsor: boolean): Promise<void> {
  await updateDoc(doc(db, PROPERTIES_COLLECTION, id), { sponsored: !currentSponsor });
}

export async function softDeleteProperty(id: string): Promise<void> {
  await updateDoc(doc(db, PROPERTIES_COLLECTION, id), { status: "deleted" });
}

export async function deleteProperty(property: Property): Promise<void> {
  // 1. Delete all images from storage
  if (property.images && property.images.length > 0) {
    const deletePromises = property.images.map((url: string) => {
      if (url.includes("firebasestorage.googleapis.com")) {
        return deleteObject(ref(storage, url)).catch(err => console.warn("Failed to delete image:", url, err));
      }
      return Promise.resolve();
    });
    await Promise.all(deletePromises);
  }

  // 2. Delete VR Tour if it's a panorama
  if (property.vrTour?.type === "panorama" && property.vrTour.url) {
    if (property.vrTour.url.includes("firebasestorage.googleapis.com")) {
      await deleteObject(ref(storage, property.vrTour.url)).catch(err => console.warn("Failed to delete VR panorama:", err));
    }
  }

  // 3. Delete from Firestore
  await deleteDoc(doc(db, PROPERTIES_COLLECTION, property.id));
}

export async function updateProperty(id: string, data: Partial<Property>): Promise<void> {
  await updateDoc(doc(db, PROPERTIES_COLLECTION, id), {
    ...data,
    updatedAt: new Date().toISOString()
  });
}

export async function savePropertyToFavorites(userId: string, property: Property): Promise<void> {
  await setDoc(doc(db, "users", userId, "savedProperties", property.id), {
     savedAt: new Date().toISOString(), ...property 
  });
}

export async function removePropertyFromFavorites(userId: string, propertyId: string): Promise<void> {
  await deleteDoc(doc(db, "users", userId, "savedProperties", propertyId));
}

export async function getFeaturedProperties(limitCount: number = 8): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    where("status", "==", "approved"),
    orderBy("createdAt", "desc"),
    limit(limitCount)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
}

export async function getSponsoredProperties(limitCount: number = 5): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    where("status", "==", "approved"),
    where("sponsored", "==", true),
    orderBy("createdAt", "desc"),
    limit(limitCount)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
}

export async function getSimilarProperties(propertyType: string, currentId: string, limitCount: number = 4): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    where("status", "==", "approved"),
    where("propertyType", "==", propertyType),
    limit(limitCount + 1)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() } as Property))
    .filter(p => p.id !== currentId)
    .slice(0, limitCount);
}
export async function getPropertiesByCity(city: string, limitCount: number = 8): Promise<Property[]> {
  const q = query(
    collection(db, PROPERTIES_COLLECTION),
    where("status", "==", "approved"),
    where("city", "==", city),
    limit(limitCount * 2) // Fetch more to allow in-memory sorting
  );
  const snapshot = await getDocs(q);
  const properties = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Property[];
  
  // Sort in memory to avoid needing a composite index for now
  return properties
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limitCount);
}
