"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import type { User } from "../context/AuthContext";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

function isConfigValid(): boolean {
  return !!(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    typeof window !== "undefined"
  );
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

/**
 * Returns the Firebase app instance, or null if not in browser / config missing.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === "undefined") return null;
  if (!isConfigValid()) return null;
  if (!app) {
    const existing = getApps();
    app = existing[0] ?? initializeApp(firebaseConfig);
  }
  return app;
}

/**
 * Returns Firestore instance. Use for all Firestore access.
 */
export function getDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!db) {
    db = getFirestore(firebaseApp);
  }
  return db;
}

export const isFirebaseEnabled = isConfigValid();

/**
 * Stable user id for Firestore document. Use when user is logged in (has email, not guest).
 */
export function getUserId(user: User | null): string | null {
  if (!user || !user.email?.trim()) return null;
  try {
    const encoded = typeof btoa !== "undefined" ? btoa(user.email.trim()) : "";
    return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") || null;
  } catch {
    return null;
  }
}
