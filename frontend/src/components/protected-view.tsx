"use client";
import { useApp, Loading } from "@/core";
export function ProtectedView({ children }: { children: React.ReactNode }) {
  const { authReady } = useApp();
  return authReady ? (
    children
  ) : (
    <main className="shell section">
      <Loading text="Opening your workspace…" />
    </main>
  );
}
