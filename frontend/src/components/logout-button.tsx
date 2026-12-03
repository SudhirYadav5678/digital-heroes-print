"use client";
import { LogOut } from "lucide-react";
import { Button, useApp } from "@/core";

export function LogoutButton({
  className = "button secondary small",
}: {
  className?: string;
}) {
  const { signOut, signingOut } = useApp();
  return (
    <Button
      type="button"
      className={className}
      busy={signingOut}
      onClick={signOut}
    >
      <LogOut size={17} aria-hidden="true" />
      {signingOut ? "Logging out…" : "Log out"}
    </Button>
  );
}
