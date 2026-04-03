import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

const SETTINGS_DOC = "platform/settings";

export interface PlatformSettings {
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  facebookUrl: string;
  twitterUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
}

export const defaultSettings: PlatformSettings = {
  contactEmail: "info@kcassociates.com",
  contactPhone: "+91 98765 43210",
  contactAddress: "Mumbai, Maharashtra, India",
  facebookUrl: "https://facebook.com",
  twitterUrl: "https://twitter.com",
  instagramUrl: "https://instagram.com",
  linkedinUrl: "https://linkedin.com",
};

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const docRef = doc(db, SETTINGS_DOC);
  const snapshot = await getDoc(docRef);
  if (snapshot.exists()) {
    return snapshot.data() as PlatformSettings;
  }
  return defaultSettings;
}

export async function updatePlatformSettings(settings: PlatformSettings): Promise<void> {
  await setDoc(doc(db, SETTINGS_DOC), settings, { merge: true });
}
