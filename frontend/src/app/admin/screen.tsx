"use client";
import { Admin } from "@/admin";
import { ProtectedView } from "@/components/protected-view";
export default function Screen() {
  return (
    <ProtectedView>
      <Admin />
    </ProtectedView>
  );
}
