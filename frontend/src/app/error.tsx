"use client";
import { useEffect } from "react";
import { ErrorBox, Link } from "@/core";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page rendering failed", error);
  }, [error]);
  return (
    <main className="shell section">
      <h1>Let’s try that again.</h1>
      <ErrorBox message="This page could not load." retry={reset} />
      <Link className="button secondary" to="/products">
        Browse the print shop
      </Link>
    </main>
  );
}
