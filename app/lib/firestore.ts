"use client";

import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from "firebase/firestore";
import { getDb } from "./firebase";

const USERS_COLLECTION = "users";

/** Allowed subcollections under users/{userId}. */
export type FirestoreUserCollection = "notes" | "history" | "settings";

/**
 * Save user data for a single-doc collection (notes or settings).
 * Document path: users/{userId}/{collection}/data
 */
export async function saveUserData(
  collectionName: "notes" | "settings",
  userId: string,
  data: Record<string, unknown>
): Promise<void> {
  const database = getDb();
  if (!database) return;
  const ref = doc(database, USERS_COLLECTION, userId, collectionName, "data");
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

/**
 * Get user data for a single-doc collection (notes or settings).
 * Returns the document at users/{userId}/{collection}/data or null.
 */
export async function getUserData(
  collectionName: "notes" | "settings",
  userId: string
): Promise<Record<string, unknown> | null> {
  const database = getDb();
  if (!database) return null;
  const ref = doc(database, USERS_COLLECTION, userId, collectionName, "data");
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const d = snap.data();
  const { updatedAt, ...rest } = d;
  return rest as Record<string, unknown>;
}

/**
 * Add an item to a user's collection (e.g. history).
 * Uses subcollection users/{userId}/{collection} with auto-generated doc IDs.
 */
export async function addUserItem(
  collectionName: "history",
  userId: string,
  item: Record<string, unknown>
): Promise<string | null> {
  const database = getDb();
  if (!database) return null;
  const ref = collection(database, USERS_COLLECTION, userId, collectionName);
  const docRef = await addDoc(ref, {
    ...item,
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

/**
 * Get items from a user's collection (e.g. history), ordered by createdAt desc, limited.
 */
export async function getUserItems(
  collectionName: "history",
  userId: string,
  limitCount: number = 20
): Promise<Record<string, unknown>[]> {
  const database = getDb();
  if (!database) return [];
  const ref = collection(database, USERS_COLLECTION, userId, collectionName);
  const q = query(
    ref,
    orderBy("createdAt", "desc"),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    const { createdAt, ...rest } = data;
    return { id: d.id, ...rest } as Record<string, unknown>;
  });
}
