/**
 * AuthContext — Production Grade, Zero Flicker
 *
 * KEY DESIGN:
 * - Reads auth.currentUser SYNCHRONOUSLY on init (Firebase persists to localStorage)
 * - This means loading=false immediately if user is already logged in
 * - Only runs async token+claims resolution AFTER setting the user
 * - Prevents the "logged out for a moment" flicker that's caused by starting with user=null
 */

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, User, signOut as firebaseSignOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, collection, onSnapshot } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  userData: any | null;
  isAdmin: boolean;
  loading: boolean;
  firebaseReady: boolean;
  savedPropertyIds: string[];
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_CACHE_KEY = "kc_is_admin";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // CRITICAL: Initialize from auth.currentUser synchronously.
  // Firebase SDK restores the user from localStorage before React renders.
  // This prevents the flash of "not logged in" on every page reload.
  const initialUser = auth.currentUser;
  const [user, setUser] = useState<User | null>(initialUser);
  const [userData, setUserData] = useState<any | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    // Also pre-load admin status from sessionStorage to avoid guard flicker
    if (initialUser) {
      return sessionStorage.getItem(ADMIN_CACHE_KEY) === "true";
    }
    return false;
  });
  // loading is false immediately if we already have a user from persistence
  const [loading, setLoading] = useState(!initialUser);
  // firebaseReady: true once onAuthStateChanged has emitted at least once.
  // Downstream queries gate on this to avoid firing before auth resolves.
  const [firebaseReady, setFirebaseReady] = useState(!!initialUser);
  const [savedPropertyIds, setSavedPropertyIds] = useState<string[]>([]);
  const resolvedRef = useRef(false);

  useEffect(() => {
    if (!user) {
      setSavedPropertyIds([]);
      return;
    }
    const unsub = onSnapshot(collection(db, "users", user.uid, "savedProperties"), (snap) => {
      setSavedPropertyIds(snap.docs.map(d => d.id));
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      // Always update the user immediately (synchronous-safe state update)
      setUser(currentUser);

      if (!currentUser) {
        setIsAdmin(false);
        setUserData(null);
        sessionStorage.removeItem(ADMIN_CACHE_KEY);
        setFirebaseReady(true);
        setLoading(false);
        return;
      }

      // If we already resolved this session, don't block UI with another fetch
      const alreadyResolved = resolvedRef.current;
      if (alreadyResolved) {
        setLoading(false);
        return;
      }

      // First resolution this session: fetch claims immediately
      try {
        const tokenResult = await currentUser.getIdTokenResult(!resolvedRef.current);
        const adminClaim = !!tokenResult.claims.admin;
        
        setIsAdmin(adminClaim);
        sessionStorage.setItem(ADMIN_CACHE_KEY, String(adminClaim));
        
        // Unblock UI immediately after resolving admin claim
        resolvedRef.current = true;
        setFirebaseReady(true);
        setLoading(false);

        // Fetch remaining user data asynchronously without blocking
        getDoc(doc(db, "users", currentUser.uid))
          .then(userSnap => {
            if (userSnap.exists()) {
              setUserData(userSnap.data());
            }
          })
          .catch(err => console.error("[Auth] User data fetch error:", err));

      } catch (err) {
        console.error("[Auth] Resolution error:", err);
        resolvedRef.current = true;
        setFirebaseReady(true);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    sessionStorage.removeItem(ADMIN_CACHE_KEY);
    resolvedRef.current = false;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, userData, isAdmin, loading, firebaseReady, savedPropertyIds, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
