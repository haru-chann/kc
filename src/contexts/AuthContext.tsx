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
import { doc, getDoc } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  userData: any | null;
  isAdmin: boolean;
  loading: boolean;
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
  const resolvedRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      // Always update the user immediately (synchronous-safe state update)
      setUser(currentUser);

      if (!currentUser) {
        setIsAdmin(false);
        setUserData(null);
        sessionStorage.removeItem(ADMIN_CACHE_KEY);
        setLoading(false);
        return;
      }

      // If we already resolved this session, don't block UI with another fetch
      const alreadyResolved = resolvedRef.current;
      if (alreadyResolved) {
        setLoading(false);
        return;
      }

      // First resolution this session: fetch claims + user data in parallel
      try {
        const [tokenResult, userSnap] = await Promise.allSettled([
          // Force refresh ONLY on first resolution of this session
          currentUser.getIdTokenResult(!resolvedRef.current),
          getDoc(doc(db, "users", currentUser.uid)),
        ]);

        const adminClaim =
          tokenResult.status === "fulfilled"
            ? !!tokenResult.value.claims.admin
            : false;

        setIsAdmin(adminClaim);
        sessionStorage.setItem(ADMIN_CACHE_KEY, String(adminClaim));

        if (userSnap.status === "fulfilled" && userSnap.value.exists()) {
          setUserData(userSnap.value.data());
        }
      } catch (err) {
        console.error("[Auth] Resolution error:", err);
      }

      resolvedRef.current = true;
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    sessionStorage.removeItem(ADMIN_CACHE_KEY);
    resolvedRef.current = false;
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, userData, isAdmin, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
