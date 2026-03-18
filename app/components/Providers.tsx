"use client";

import { AuthProvider } from "../context/AuthContext";
import { SyncUserData } from "./SyncUserData";
import { PwaClient } from "./PwaClient";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <SyncUserData />
      <PwaClient />
      {children}
    </AuthProvider>
  );
}
