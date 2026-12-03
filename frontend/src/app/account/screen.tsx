"use client";
import { Account } from "@/pages";
import { ProtectedView } from "@/components/protected-view";
export default function Screen() {
  return (
    <ProtectedView>
      <Account />
    </ProtectedView>
  );
}
