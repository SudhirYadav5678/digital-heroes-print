"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import {
  LoaderCircle,
  AlertCircle,
  X,
  Check,
  ChevronRight,
} from "lucide-react";
import NextLink from "next/link";

export const AppContext = createContext<any>(null);
export const useApp = () => useContext(AppContext);
export async function api(url: string, options: any = {}) {
  const res = await fetch("/api/v1" + url, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let result: any;
  try {
    result = await res.json();
  } catch {
    throw new Error("The server returned an unexpected response.");
  }
  if (!res.ok) throw new Error(result.error || "Something went wrong.");
  return result;
}
export const post = (url: string, body: any = {}) =>
  api(url, { method: "POST", body });
let navigate: ((url: string) => void) | undefined;
export function setNavigation(handler?: (url: string) => void) {
  navigate = handler;
}
export function normalizeRoute(url: string) {
  return url.replace(/^\/?#\//, "/");
}
export const go = (url: string) => {
  const target = normalizeRoute(url);
  if (navigate) navigate(target);
  else window.location.assign(target);
};
export function Link({ to, children, className = "", ...rest }: any) {
  return (
    <NextLink href={normalizeRoute(to)} className={className} {...rest}>
      {children}
    </NextLink>
  );
}
export function useLoad<T = any>(url: string, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    api(url)
      .then((d) => {
        if (live) setData(d);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [url, ...deps, tick]);
  return { data, error, loading, reload: () => setTick((t) => t + 1), setData };
}
export const cash = (n: number, currency = "gbp") =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(n || 0);
export const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
export function Badge({ status }: any) {
  return (
    <span className={"badge " + String(status).toLowerCase()}>
      {title(String(status))}
    </span>
  );
}
export function Loading({ text = "Loading your workspace…" }: any) {
  return (
    <div className="loading">
      <LoaderCircle className="spin" size={22} />
      <span>{text}</span>
    </div>
  );
}
export function ErrorBox({ message, retry }: any) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <AlertCircle size={19} />
      <span>{message}</span>
      {retry && (
        <button className="text-button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Empty({ icon: Icon, title: heading, text, action }: any) {
  return (
    <div className="empty">
      {Icon && <Icon size={34} />}
      <h3>{heading}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
export function Button({ busy, children, disabled, ...rest }: any) {
  return (
    <button disabled={disabled || busy} {...rest}>
      {busy && <LoaderCircle size={17} className="spin" />}
      {children}
    </button>
  );
}
export function Modal({
  title: heading,
  onClose,
  children,
  wide = false,
}: any) {
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const targets = () =>
      Array.from(
        dialog.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
        ) || [],
      );
    targets()[0]?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const nodes = targets(),
          first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        ref={dialog}
        className={"modal " + (wide ? "wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <h2>{heading}</h2>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, children, hint }: any) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function ProofImage({ svg, className = "" }: any) {
  return (
    <img
      className={"proof-image " + className}
      src={
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(svg || '<svg xmlns="http://www.w3.org/2000/svg"/>')
      }
      alt="Artwork proof"
    />
  );
}
export function PageHeading({ eyebrow, title: heading, text, action }: any) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{heading}</h1>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  );
}
export function Steps({ status }: any) {
  const stages = [
      "QUOTE",
      "ORDER",
      "ARTWORK",
      "PROOF",
      "PRODUCTION",
      "COMPLETED",
    ],
    idx = stages.indexOf(status);
  return (
    <div className="steps">
      {stages.map((s, i) => (
        <div key={s} className={i <= idx ? "reached" : ""}>
          <span>{i < idx ? <Check size={13} /> : i + 1}</span>
          <small>{title(s)}</small>
          {i < stages.length - 1 && <i />}
        </div>
      ))}
    </div>
  );
}

async function sendUpload(file: File, endpoint: string, orderId?: string) {
  const config = await api("/config");
  const limit = endpoint.endsWith("/csv") ? 1 : config.maxUploadMb || 12;
  if (file.size > limit * 1024 * 1024)
    throw new Error(`Choose a file smaller than ${limit} MB.`);
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Unable to read this file."));
    reader.readAsDataURL(file);
  });
  return post(endpoint, { name: file.name, base64, orderId });
}
export function upload(file: File, orderId?: string) {
  return sendUpload(file, "/uploads/images", orderId);
}
export function uploadCsv(file: File, orderId?: string) {
  return sendUpload(file, "/uploads/csv", orderId);
}

export function DraftLink({
  product,
  design,
  configuration,
  csv,
  children,
  ...props
}: any) {
  return (
    <button
      {...props}
      onClick={() => {
        sessionStorage.setItem(
          "dh-draft-" + product.slug,
          JSON.stringify({ productId: product.id, design, configuration, csv }),
        );
        go("/studio/" + product.slug);
      }}
    >
      {children}
    </button>
  );
}
