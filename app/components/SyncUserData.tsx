"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { getUserId } from "../lib/firebase";
import { syncUserDataFromFirestore } from "../lib/user-data-sync";

/**
 * When the user is logged in (not guest), loads their data from Firestore
 * and applies it to localStorage so the rest of the app sees it.
 * Runs once on mount and when user identity changes.
 */
export function SyncUserData() {
  const { user } = useAuth();
  const lastSyncedUid = useRef<string | null>(null);

  useEffect(() => {
    const uid = getUserId(user ?? null);
    if (!uid) {
      lastSyncedUid.current = null;
      return;
    }
    if (lastSyncedUid.current === uid) return;
    lastSyncedUid.current = uid;
    syncUserDataFromFirestore(user ?? null).catch(() => {
      lastSyncedUid.current = null;
    });
  }, [user?.email ?? ""]);

  return null;
}
