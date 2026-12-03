"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  AppContext,
  api,
  post,
  ErrorBox,
  Loading,
  setNavigation,
  normalizeRoute,
} from "@/core";

export function AppProvider({
  initial,
  children,
}: {
  initial: any;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null),
    [authReady, setAuthReady] = useState(false),
    [signingOut, setSigningOut] = useState(false);
  const [catalog, setCatalog] = useState(initial?.catalog),
    [config, setConfig] = useState(initial?.config);
  const [error, setError] = useState(""),
    [messages, setMessages] = useState<any[]>([]);
  const toast = useCallback((text: string, type = "success") => {
    const id = crypto.randomUUID();
    setMessages((m) => [...m, { text, type, id }]);
    setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 6500);
  }, []);
  const refreshUser = useCallback(async () => {
    const d = await api("/auth/me");
    setUser(d.user);
    return d.user;
  }, []);
  const signOut = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await post("/auth/logout");
      setUser(null);
      toast("You’re logged out.");
      router.push("/");
    } catch (error: any) {
      toast(error.message, "error");
    } finally {
      setSigningOut(false);
    }
  }, [router, signingOut, toast]);
  const refreshCatalog = useCallback(async () => {
    const d = await api("/catalog");
    setCatalog(d);
  }, []);
  const boot = useCallback(async () => {
    setError("");
    try {
      await Promise.all([
        refreshUser(),
        refreshCatalog(),
        api("/config").then(setConfig),
      ]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAuthReady(true);
    }
  }, [refreshUser, refreshCatalog]);
  useEffect(() => {
    void boot();
  }, [boot]);
  useEffect(() => {
    setNavigation((url) => router.push(url));
    // Old order emails and saved bookmarks still reach their new Next.js route.
    if (location.hash.startsWith("#/"))
      router.replace(normalizeRoute(location.hash));
    return () => setNavigation();
  }, [router]);
  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        authReady,
        signOut,
        signingOut,
        catalog,
        config,
        refreshUser,
        refreshCatalog,
        toast,
      }}
    >
      {catalog && config ? (
        children
      ) : (
        <main className="shell section bootstrap-state">
          <h1>Your print studio</h1>
          {error ? (
            <>
              <ErrorBox message={error} retry={boot} />
              <p>Check that the API server is running, then try again.</p>
            </>
          ) : (
            <Loading text="Opening the print studio…" />
          )}
        </main>
      )}
      <div className="toast-stack" role="status" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={"toast " + m.type}>
            {m.type === "error" ? (
              <AlertCircle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
            <span>{m.text}</span>
            <button
              aria-label="Dismiss notification"
              onClick={() => setMessages((x) => x.filter((n) => n.id !== m.id))}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
