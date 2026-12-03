"use client";
import React, { useState, useEffect } from "react";
import {
  Check,
  ShieldCheck,
  SlidersHorizontal,
  Layers,
  Package,
  Clock,
  FileCheck,
  Download,
  Copy,
  Palette,
  UserRound,
  Mail,
  Plus,
  Trash2,
  Receipt,
  RefreshCw,
  LockKeyhole,
  CheckCircle2,
  CreditCard,
  Printer,
  Search,
  ChevronRight,
  Sparkles,
  LogIn,
} from "lucide-react";
import {
  api,
  post,
  useApp,
  useLoad,
  cash,
  date,
  title,
  Link,
  go,
  Button,
  Field,
  Loading,
  ErrorBox,
  Empty,
  PageHeading,
  Badge,
  ProofImage,
  Steps,
  DraftLink,
  Modal,
} from "./core";
import { ProductArt } from "./art";
import { LogoutButton } from "./components/logout-button";
import {
  ManualUpiPayment,
  ManualUpiReview,
} from "./features/payments/manual-upi";
export function GalleryCard({ g, i }: any) {
  return (
    <article className="gallery-card">
      {g.imageUploadId ? (
        <img src={"/api/v1/catalog/gallery/" + g.id + "/image"} alt={g.title} />
      ) : (
        <ProductArt kind={i} color={g.accentHex} />
      )}
      <div>
        <small>
          {g.clientName === "Studio sample" ? "STUDIO SAMPLE" : g.clientName}
        </small>
        <h3>{g.title}</h3>
        <p>{g.specsSummary}</p>
        <span>
          {g.materialUsed} × {g.quantityProduced} produced
        </span>
      </div>
    </article>
  );
}
export function Products() {
  const { catalog } = useApp();
  const [q, setQ] = useState(""),
    [division, setDivision] = useState("");
  const products = catalog.products.filter(
    (p: any) =>
      (!division || p.divisionId === division) &&
      p.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <main className="shell section">
      <PageHeading
        eyebrow="THE PRINT SHOP"
        title="Find your next great print."
        text="Choose a product. Make it your own. See exactly what it costs."
      />
      <div className="filter-row">
        <div className="search-field">
          <Search size={18} />
          <input
            aria-label="Search products"
            placeholder="Search the print shop"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by division"
          value={division}
          onChange={(e) => setDivision(e.target.value)}
        >
          <option value="">All divisions</option>
          {catalog.divisions.map((d: any) => (
            <option value={d.id} key={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="product-grid">
        {products.map((p: any) => {
          const d = catalog.divisions.find((d: any) => d.id === p.divisionId),
            i = catalog.divisions.findIndex((d: any) => d.id === p.divisionId);
          return (
            <Link
              to={"/products/" + p.slug}
              className="product-card"
              key={p.id}
            >
              <ProductArt kind={i} color={d?.accentColor} />
              <div className="product-card-content">
                <small>{d?.name}</small>
                <h3>
                  {p.name}
                  <Plus size={18} />
                </h3>
                <p>{p.description}</p>
                <span>Configure your print</span>
              </div>
            </Link>
          );
        })}
      </div>
      {!products.length && (
        <Empty
          icon={Search}
          title="No prints found"
          text="Try another search or division."
        />
      )}
    </main>
  );
}
export function Gallery() {
  const { catalog } = useApp();
  const [filter, setFilter] = useState("");
  return (
    <main className="shell section">
      <PageHeading
        eyebrow="THE STUDIO WALL"
        title="Made with a little more purpose."
        text="Explore our print capabilities, materials and finishing details."
      />
      <div className="tab-list">
        <button
          className={!filter ? "active" : ""}
          onClick={() => setFilter("")}
        >
          All work
        </button>
        {catalog.divisions.map((d: any) => (
          <button
            key={d.id}
            className={filter === d.id ? "active" : ""}
            onClick={() => setFilter(d.id)}
          >
            {d.name}
          </button>
        ))}
      </div>
      <div className="gallery-grid">
        {catalog.galleryItems
          .filter((g: any) => !filter || g.divisionId === filter)
          .map((g: any) => (
            <GalleryCard
              key={g.id}
              g={g}
              i={catalog.divisions.findIndex((d: any) => d.id === g.divisionId)}
            />
          ))}
      </div>
      <p className="muted gallery-note">
        Items labelled “Studio sample” demonstrate the range. Published client
        work appears here as the studio adds it.
      </p>
    </main>
  );
}
export function ConfigFields({ product, config, setConfig }: any) {
  return (
    <>
      <div className="form-grid">
        <Field label="Width (mm)">
          <input
            type="number"
            min={product.minWidthMm}
            max={product.maxWidthMm}
            step="0.1"
            value={config.widthMm}
            onChange={(e) =>
              setConfig({ ...config, widthMm: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Height (mm)">
          <input
            type="number"
            min={product.minHeightMm}
            max={product.maxHeightMm}
            step="0.1"
            value={config.heightMm}
            onChange={(e) =>
              setConfig({ ...config, heightMm: Number(e.target.value) })
            }
          />
        </Field>
      </div>
      <div className="preset-row">
        {product.sizePresets.map((p: any) => (
          <button
            key={p.id}
            onClick={() =>
              setConfig({ ...config, widthMm: p.widthMm, heightMm: p.heightMm })
            }
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() =>
            setConfig({
              ...config,
              widthMm: config.heightMm,
              heightMm: config.widthMm,
            })
          }
        >
          Swap orientation
        </button>
      </div>
      <Field label="Material">
        <select
          value={config.materialId}
          onChange={(e) => setConfig({ ...config, materialId: e.target.value })}
        >
          {product.materials.map((m: any) => (
            <option key={m.id} value={m.id}>
              {m.name} × {m.thickness}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Finish">
        <select
          value={config.finishId}
          onChange={(e) => setConfig({ ...config, finishId: e.target.value })}
        >
          {product.finishes.map((f: any) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Quantity">
        <input
          type="number"
          min="1"
          max="100000"
          step="1"
          value={config.quantity}
          onChange={(e) =>
            setConfig({ ...config, quantity: Number(e.target.value) })
          }
        />
      </Field>
      <div className="quantity-options">
        {[50, 100, 250, 500].map((n) => (
          <button
            key={n}
            className={config.quantity === n ? "selected" : ""}
            onClick={() => setConfig({ ...config, quantity: n })}
          >
            {n}
          </button>
        ))}
      </div>
    </>
  );
}
export const defaultConfig = (p: any) => ({
  widthMm: p.defaultWidthMm,
  heightMm: p.defaultHeightMm,
  quantity: 100,
  materialId: p.materials[0]?.id,
  finishId: p.finishes[0]?.id,
});
export function usePrice(product: any, config: any) {
  const [pricing, setPricing] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    setBusy(true);
    setPricing(null);
    const timer = setTimeout(
      () =>
        post("/pricing", { productId: product.id, configuration: config })
          .then((d) => {
            if (live) {
              setPricing(d.pricing);
              setError("");
            }
          })
          .catch((e) => {
            if (live) setError(e.message);
          })
          .finally(() => {
            if (live) setBusy(false);
          }),
      250,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [product.id, JSON.stringify(config)]);
  return { pricing, error, busy };
}
export function PriceSummary({ pricing, busy }: any) {
  return (
    <div className="price-summary">
      {busy ? (
        <Loading text="Calculating your price…" />
      ) : pricing ? (
        <>
          <div className="price-line">
            <span>Setup</span>
            <span>{cash(pricing.setupFee, pricing.currency)}</span>
          </div>
          <div className="price-line">
            <span>Printing</span>
            <span>{cash(pricing.printing, pricing.currency)}</span>
          </div>
          <div className="price-line">
            <span>Finishing</span>
            <span>{cash(pricing.finishing, pricing.currency)}</span>
          </div>
          {pricing.discountPct > 0 && (
            <div className="price-line discount">
              <span>{pricing.discountPct}% volume saving</span>
              <span>−{cash(pricing.volumeDiscount, pricing.currency)}</span>
            </div>
          )}
          <div className="price-line">
            <span>VAT ({Math.round(pricing.vatRate * 100)}%)</span>
            <span>{cash(pricing.vat, pricing.currency)}</span>
          </div>
          <div className="price-total">
            <div>
              <span>Total, including VAT</span>
              <strong>{cash(pricing.total, pricing.currency)}</strong>
            </div>
            <small>{cash(pricing.unitPrice, pricing.currency)} per unit</small>
          </div>
        </>
      ) : null}
    </div>
  );
}
export function Product({ slug }: any) {
  const { catalog } = useApp();
  const p = catalog.products.find((p: any) => p.slug === slug);
  if (!p) return <NotFound />;
  return <ProductInner key={p.id} product={p} />;
}
function ProductInner({ product: p }: any) {
  const { catalog } = useApp(),
    [config, setConfig] = useState(defaultConfig(p));
  const { pricing, error, busy } = usePrice(p, config),
    d = catalog.divisions.find((d: any) => d.id === p.divisionId),
    i = catalog.divisions.indexOf(d);
  return (
    <main className="shell section">
      <div className="breadcrumbs">
        <Link to="/products">Print shop</Link>
        <ChevronRight size={14} />
        <span>{d?.name}</span>
      </div>
      <div className="product-detail">
        <div>
          <ProductArt kind={i} color={d?.accentColor} large />
          <div className="product-detail-notes">
            <span>
              <ShieldCheck />
              Proof before production
            </span>
            <span>
              <Layers />
              {p.bleedMm} mm bleed · {p.dpi} DPI output
            </span>
          </div>
          <h2>Built around your idea.</h2>
          <p>{p.description}</p>
          <div className="material-swatches">
            {p.materials.map((m: any) => (
              <div key={m.id}>
                <i />
                <strong>{m.name}</strong>
                <span>{m.thickness}</span>
              </div>
            ))}
          </div>
        </div>
        <section className="configure-card">
          <p className="eyebrow">{d?.name}</p>
          <h1>{p.name}</h1>
          <p>Make it fit. Get your price. Then make it yours.</p>
          <ConfigFields product={p} config={config} setConfig={setConfig} />
          <ErrorBox message={error} />
          <PriceSummary pricing={pricing} busy={busy} />
          <Button
            className="button primary full"
            disabled={!pricing || busy}
            onClick={() => {
              sessionStorage.setItem(
                "dh-draft-" + p.slug,
                JSON.stringify({ configuration: config }),
              );
              go("/studio/" + p.slug);
            }}
          >
            Design your print <Palette size={18} />
          </Button>
          <div className="secure-note">
            <Check size={15} />
            No payment until you’re ready.
          </div>
        </section>
      </div>
    </main>
  );
}
export function Auth({ signup = false }: any) {
  const { refreshUser, config: appConfig, toast } = useApp();
  const [form, setForm] = useState({
      email: "",
      password: "",
      fullName: "",
      company: "",
      phone: "",
    }),
    [phase, setPhase] = useState("details"),
    [otp, setOtp] = useState(""),
    [demoOtp, setDemoOtp] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const submit = async (e: any) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (phase === "details") {
        const d = await post("/auth/" + (signup ? "register" : "login"), form);
        setPhase("otp");
        setDemoOtp(d.demoOtp || "");
        setSeconds(60);
      } else {
        const d = await post(
          "/auth/" + (signup ? "register" : "login") + "/verify-otp",
          { email: form.email, otp },
        );
        await refreshUser();
        toast("You’re signed in.");
        const next = sessionStorage.getItem("dh-next");
        sessionStorage.removeItem("dh-next");
        go(next || (d.user.role === "ADMIN" ? "/admin" : "/account"));
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const fill = (admin: boolean) => {
    setForm({
      ...form,
      email: admin ? "admin@digitalheroes.test" : "customer@digitalheroes.test",
      password: admin ? "AdminDemo2026!" : "CustomerDemo2026!",
    });
    setError("");
  };
  return (
    <main className="auth-layout shell">
      <div className="auth-story">
        <p className="eyebrow">YOUR IDEAS LIVE HERE</p>
        <h1>
          A little more
          <br />
          you. In every
          <br />
          <em>impression.</em>
        </h1>
        <ProductArt kind={0} color="#d7f4a0" />
        <p>
          Keep your designs, proofs and print projects together. Pick up exactly
          where you left off.
        </p>
      </div>
      <section className="auth-card">
        <span className="auth-symbol">
          <UserRound size={26} />
        </span>
        <h2>
          {phase === "otp"
            ? "Check your inbox"
            : signup
              ? "Make yourself at home."
              : "Welcome back."}
        </h2>
        <p>
          {phase === "otp"
            ? `We sent a 6-digit code to ${form.email}.`
            : signup
              ? "Create your account and bring your ideas to life."
              : "Your next great print starts here."}
        </p>
        <form onSubmit={submit}>
          {phase === "details" ? (
            <>
              {signup && (
                <>
                  <Field label="Full name">
                    <input
                      autoComplete="name"
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Company (optional)">
                    <input
                      autoComplete="organization"
                      value={form.company}
                      onChange={(e) =>
                        setForm({ ...form, company: e.target.value })
                      }
                    />
                  </Field>
                </>
              )}
              <Field label="Email address">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
              <Field
                label="Password"
                hint={signup ? "At least 6 characters." : ""}
              >
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={signup ? "new-password" : "current-password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Verification code">
                <input
                  className="otp-input"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
              {demoOtp && (
                <div className="demo-code">
                  Local demo code: <strong>{demoOtp}</strong>
                  <button type="button" onClick={() => setOtp(demoOtp)}>
                    Use code
                  </button>
                </div>
              )}
            </>
          )}
          <ErrorBox message={error} />
          <Button busy={busy} className="button primary full" type="submit">
            {phase === "otp"
              ? "Verify & continue"
              : signup
                ? "Create account"
                : "Sign in"}
            <LogIn size={17} />
          </Button>
        </form>
        {phase === "otp" ? (
          <div className="auth-links">
            <button
              className="text-button"
              disabled={seconds > 0 || busy}
              onClick={async () => {
                try {
                  const d = await post("/auth/otp/resend", {
                    email: form.email,
                    purpose: signup ? "register" : "login",
                  });
                  setDemoOtp(d.demoOtp || "");
                  setSeconds(60);
                  toast("A new verification code is ready.");
                } catch (e: any) {
                  setError(e.message);
                }
              }}
            >
              {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
            </button>
            <button
              className="text-button"
              onClick={() => {
                setPhase("details");
                setError("");
              }}
            >
              Change details
            </button>
          </div>
        ) : (
          <p className="auth-switch">
            {signup ? "Already have an account?" : "New to the studio?"}{" "}
            <Link to={signup ? "/login" : "/signup"}>
              {signup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        )}
        {appConfig.demo && !signup && phase === "details" && (
          <div className="demo-accounts">
            <span>EXPLORE THE LOCAL DEMO</span>
            <div>
              <button onClick={() => fill(false)}>Customer account</button>
              <button onClick={() => fill(true)}>Admin account</button>
            </div>
            <small>
              Sample accounts use a local verification code. No real payment is
              taken.
            </small>
          </div>
        )}
      </section>
    </main>
  );
}
export function Account() {
  const { user, catalog, toast, refreshUser } = useApp();
  const [tab, setTab] = useState("orders"),
    orders = useLoad("/orders"),
    designs = useLoad("/designs"),
    notes = useLoad("/notifications");
  if (!user) return <SignIn />;
  const data = orders.data?.orders || [];
  const edit = (d: any) => {
    const p = catalog.products.find((p: any) => p.id === d.productId);
    if (!p) {
      toast("This product is unavailable.", "error");
      return;
    }
    sessionStorage.setItem(
      "dh-draft-" + p.slug,
      JSON.stringify({
        design: d.design,
        configuration: d.configuration,
        csv: d.configuration.variableData?.length
          ? csvFromRows(d.configuration.variableData)
          : "",
      }),
    );
    go("/studio/" + p.slug);
  };
  return (
    <main className="shell section">
      <PageHeading
        eyebrow="YOUR PRINT STUDIO"
        title={`Hello, ${user.fullName.split(" ")[0]}.`}
        text="Your ideas, your artwork, your next great print."
        action={
          <div className="button-row">
            <Link to="/products" className="button primary">
              <Plus size={17} />
              New print project
            </Link>
            <LogoutButton className="button secondary" />
          </div>
        }
      />
      <div className="metric-grid three">
        <Metric icon={Package} label="Your orders" value={data.length} />
        <Metric
          icon={FileCheck}
          label="Proofs to review"
          value={
            data.filter((o: any) =>
              o.proofVersions?.some(
                (p: any) =>
                  p.version === o.activeProofVersion && p.status === "PENDING",
              ),
            ).length
          }
        />
        <Metric
          icon={Palette}
          label="Saved designs"
          value={designs.data?.designs?.length || 0}
        />
      </div>
      <div className="tab-list">
        {[
          ["orders", "Orders"],
          ["designs", "Saved designs"],
          ["profile", "Profile"],
          ["notifications", "Updates"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "orders" &&
        (orders.loading ? (
          <Loading />
        ) : (
          <>
            <ErrorBox message={orders.error} retry={orders.reload} />
            {data.length ? (
              <div className="order-cards">
                {data.map((o: any) => (
                  <article className="order-card" key={o.id}>
                    <div className="order-card-top">
                      <span className="order-icon">
                        <Package />
                      </span>
                      <div>
                        <Link to={"/orders/" + o.id}>
                          <strong>{o.orderNumber}</strong>
                        </Link>
                        <small>{date(o.createdAt)}</small>
                      </div>
                      <Badge status={o.status} />
                    </div>
                    <h3>{o.productName}</h3>
                    <p>
                      {o.configuration.widthMm} × {o.configuration.heightMm} mm
                      · {o.configuration.quantity} units ·{" "}
                      {o.pricing.materialName}
                    </p>
                    <div className="order-card-bottom">
                      <strong>
                        {cash(o.pricing.total, o.pricing.currency)}
                      </strong>
                      <Link
                        to={"/orders/" + o.id}
                        className="button secondary small"
                      >
                        View order
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty
                icon={Package}
                title="Your first great print is waiting."
                text="Choose a product and start making something that’s yours."
                action={
                  <Link to="/products" className="button primary">
                    Explore the print shop
                  </Link>
                }
              />
            )}
          </>
        ))}
      {tab === "designs" &&
        (designs.loading ? (
          <Loading />
        ) : (
          <>
            <ErrorBox message={designs.error} />
            <div className="saved-grid">
              {designs.data?.designs?.map((d: any) => (
                <article className="saved-card" key={d.id}>
                  <div className="saved-preview">
                    <DesignThumb
                      design={d.design}
                      configuration={d.configuration}
                    />
                  </div>
                  <div>
                    <Badge status={"SCORE " + d.fitScore} />
                    <h3>{d.name}</h3>
                    <p>
                      {d.product.name} × {d.configuration.widthMm} ×{" "}
                      {d.configuration.heightMm} mm
                    </p>
                    <div className="button-row">
                      <button
                        className="button primary small"
                        onClick={() => edit(d)}
                      >
                        <Palette size={15} />
                        Use design
                      </button>
                      <button
                        className="icon-button"
                        aria-label={"Delete " + d.name}
                        onClick={async () => {
                          try {
                            await api("/designs/" + d.id, { method: "DELETE" });
                            designs.reload();
                            toast("Design deleted.");
                          } catch (e: any) {
                            toast(e.message, "error");
                          }
                        }}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {!designs.data?.designs?.length && (
              <Empty
                icon={Palette}
                title="Keep a good idea close."
                text="Save a design from the artwork studio and reuse it here."
              />
            )}
          </>
        ))}
      {tab === "profile" && <Profile user={user} refresh={refreshUser} />}{" "}
      {tab === "notifications" && (
        <div className="panel">
          {notes.loading ? (
            <Loading />
          ) : notes.data?.notifications?.length ? (
            notes.data.notifications.map((n: any) => (
              <div className="notification-row" key={n.id}>
                <Mail size={20} />
                <div>
                  <strong>{n.subject}</strong>
                  <p>{n.body.split("\n")[0]}</p>
                  <small>{date(n.createdAt)}</small>
                </div>
              </div>
            ))
          ) : (
            <Empty
              icon={Mail}
              title="You’re up to date."
              text="Order and proof updates will appear here."
            />
          )}
        </div>
      )}
    </main>
  );
}
export function Metric({ icon: Icon, label, value, hint }: any) {
  return (
    <div className="metric">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {hint && <small>{hint}</small>}
      </div>
      <span className="metric-icon">
        <Icon size={22} />
      </span>
    </div>
  );
}
function Profile({ user, refresh }: any) {
  const { toast } = useApp(),
    [form, setForm] = useState({
      fullName: user.fullName,
      company: user.company || "",
      phone: user.phone || "",
    }),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="panel profile-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api("/auth/me", { method: "PATCH", body: form });
          await refresh();
          toast("Profile updated.");
        } catch (e: any) {
          toast(e.message, "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Your details</h2>
      <Field label="Full name">
        <input
          required
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
        />
      </Field>
      <Field label="Email">
        <input disabled value={user.email} />
      </Field>
      <div className="form-grid">
        <Field label="Company">
          <input
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
        </Field>
        <Field label="Phone">
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
      </div>
      <Button className="button primary" busy={busy}>
        Save profile
      </Button>
    </form>
  );
}
export function SignIn() {
  return (
    <main className="shell section">
      <Empty
        icon={LockKeyhole}
        title="Your studio is one sign-in away."
        text="Sign in to view your projects, proofs and print history."
        action={
          <Link className="button primary" to="/login">
            Sign in
          </Link>
        }
      />
    </main>
  );
}
export function DesignThumb({ design, configuration }: any) {
  const c = configuration;
  return (
    <svg
      viewBox={`0 0 ${c.widthMm} ${c.heightMm}`}
      style={{ background: design.backgroundColor || "#fff" }}
      aria-label="Saved design preview"
    >
      {design.artworkUploadId ? (
        <image
          href={"/api/v1/uploads/" + design.artworkUploadId}
          width={c.widthMm}
          height={c.heightMm}
          preserveAspectRatio="none"
        />
      ) : (
        design.elements.map((e: any) =>
          e.type === "shape" ? (
            <rect
              key={e.id}
              x={e.xMm}
              y={e.yMm}
              width={e.widthMm}
              height={e.heightMm}
              fill={e.fill}
            />
          ) : e.type === "image" ? (
            <image
              key={e.id}
              x={e.xMm}
              y={e.yMm}
              width={e.widthMm}
              height={e.heightMm}
              href={"/api/v1/uploads/" + e.uploadId}
            />
          ) : (
            <text
              key={e.id}
              x={e.xMm}
              y={e.yMm + e.heightMm * 0.65}
              fontSize={Math.min(
                ((e.fontSizePt || 18) * 25.4) / 72,
                (e.widthMm / Math.max(1, e.text?.length)) * 1.6,
              )}
              fill={e.color}
              fontFamily={e.fontFamily}
            >
              {e.text}
            </text>
          ),
        )
      )}
    </svg>
  );
}
export function csvFromRows(rows: any[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]),
    quote = (s: any) => '"' + String(s ?? "").replace(/"/g, '""') + '"';
  return [
    keys.map(quote).join(","),
    ...rows.map((r) => keys.map((k) => quote(r[k])).join(",")),
  ].join("\n");
}
export function OrderDetail({ id, admin = false }: any) {
  const { user, catalog, toast, config: appConfig } = useApp();
  const { data, error, loading, reload } = useLoad("/orders/" + id);
  const [busy, setBusy] = useState(""),
    [selected, setSelected] = useState<number | null>(null),
    [note, setNote] = useState(""),
    [checked, setChecked] = useState(false),
    [change, setChange] = useState(false),
    [stage, setStage] = useState("");
  if (!user) return <SignIn />;
  if (loading && !data) return <Loading />;
  if (error)
    return (
      <main className="shell section">
        <ErrorBox message={error} retry={reload} />
      </main>
    );
  const o = data?.order;
  if (!o) return null;
  const proof = o.proofVersions?.find(
      (p: any) => p.version === (selected ?? o.activeProofVersion),
    ),
    active = o.proofVersions?.find(
      (p: any) => p.version === o.activeProofVersion,
    ),
    isAdmin = admin && user.role === "ADMIN";
  const act = async (key: string, fn: () => Promise<any>, success: string) => {
    setBusy(key);
    try {
      const d = await fn();
      toast(success);
      reload();
      return d;
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };
  return (
    <main className="shell section">
      <PageHeading
        eyebrow={isAdmin ? "PRODUCTION JOB" : "YOUR PRINT PROJECT"}
        title={o.orderNumber}
        text={`${o.productName} · Placed ${date(o.createdAt)}`}
        action={
          <div className="button-row">
            <Link
              className="button secondary"
              to={isAdmin ? "/admin" : "/account"}
            >
              Back to {isAdmin ? "production" : "your studio"}
            </Link>
            <a
              className="button secondary"
              href={"/api/v1/orders/" + id + "/invoice"}
            >
              <Download size={17} />
              Invoice
            </a>
          </div>
        }
      />
      {isAdmin && (
        <ManualUpiReview
          key={o.id + ":" + o.upiPayment?.reference}
          order={o}
          reload={reload}
        />
      )}
      <Steps status={o.status} />
      <div className="order-detail-grid">
        <div>
          <section className="panel proof-panel">
            <div className="panel-heading">
              <div>
                <h2>Artwork proof</h2>
                <p>The version you approve is the version we produce.</p>
              </div>
              <Badge status={active?.status || "PENDING"} />
            </div>
            <div className="proof-tabs">
              {o.proofVersions.map((p: any) => (
                <button
                  key={p.id}
                  className={proof?.version === p.version ? "active" : ""}
                  onClick={() => {
                    setSelected(p.version);
                    setChecked(false);
                  }}
                >
                  v{p.version}
                  {p.version === o.activeProofVersion ? " · Latest" : ""}
                </button>
              ))}
            </div>
            <div className="proof-canvas">
              <ProofImage svg={proof?.previewSvg} />
            </div>
            <div className="proof-meta">
              <span>
                Version {proof?.version} ×{" "}
                {date(proof?.createdAt || o.createdAt)}
              </span>
              <Badge status={proof?.status || "PENDING"} />
            </div>
            {proof?.reviewedAt && (
              <p className="muted">
                {proof.status === "APPROVED" ? "Approved" : "Changes requested"}{" "}
                by {proof.reviewedByEmail} on {date(proof.reviewedAt)}.
              </p>
            )}
            {proof?.changeRequestNote && (
              <div className="note-block">
                <strong>Requested changes</strong>
                <p>{proof.changeRequestNote}</p>
              </div>
            )}
            {!isAdmin &&
              active?.status === "PENDING" &&
              proof?.version === o.activeProofVersion && (
                <div className="approval-box">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setChecked(e.target.checked)}
                    />
                    <span>
                      I’ve checked the spelling, content and layout. This
                      artwork is ready to print.
                    </span>
                  </label>
                  <div className="button-row">
                    <Button
                      className="button primary"
                      disabled={!checked}
                      busy={busy === "approve"}
                      onClick={() =>
                        act(
                          "approve",
                          () =>
                            post("/orders/" + id + "/proof/review", {
                              version: o.activeProofVersion,
                              action: "APPROVE",
                            }),
                          "Proof approved.",
                        )
                      }
                    >
                      <CheckCircle2 size={17} />
                      Approve this version
                    </Button>
                    <button
                      className="button secondary"
                      onClick={() => setChange(!change)}
                    >
                      Request changes
                    </button>
                  </div>
                  {change && (
                    <form
                      className="change-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        act(
                          "changes",
                          () =>
                            post("/orders/" + id + "/proof/review", {
                              version: o.activeProofVersion,
                              action: "CHANGES",
                              note,
                            }),
                          "Change request sent.",
                        );
                      }}
                    >
                      <Field label="What would you like us to change?">
                        <textarea
                          rows={3}
                          required
                          maxLength={2000}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </Field>
                      <Button
                        className="button secondary"
                        busy={busy === "changes"}
                      >
                        Send change request
                      </Button>
                    </form>
                  )}
                </div>
              )}
          </section>
          {isAdmin && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Production controls</h2>
                  <p>Payment and current-proof approval are required.</p>
                </div>
                <Printer />
              </div>
              <div className="production-gates">
                <span className={o.paymentStatus === "PAID" ? "met" : ""}>
                  <CheckCircle2 />
                  Payment received
                </span>
                <span
                  className={
                    o.approvedProofVersion === o.activeProofVersion ? "met" : ""
                  }
                >
                  <FileCheck />
                  Latest proof approved
                </span>
                <span className={o.readyForProduction ? "met" : ""}>
                  <Printer />
                  Files generated
                </span>
              </div>
              <div className="button-row">
                <Button
                  className="button primary"
                  busy={busy === "generate"}
                  disabled={
                    o.paymentStatus !== "PAID" || active?.status !== "APPROVED"
                  }
                  onClick={() =>
                    act(
                      "generate",
                      () => post("/admin/orders/" + id + "/generate"),
                      "Production files generated.",
                    )
                  }
                >
                  <Printer size={17} />
                  {o.readyForProduction
                    ? "Regenerate files"
                    : "Generate print files"}
                </Button>
                {!["PRODUCTION", "COMPLETED"].includes(o.status) && (
                  <button
                    className="button secondary"
                    onClick={() => {
                      const p = catalog.products.find(
                        (p: any) => p.id === o.productId,
                      );
                      if (!p)
                        return toast(
                          "Reactivate this product before editing.",
                          "error",
                        );
                      sessionStorage.setItem(
                        "dh-draft-" + p.slug,
                        JSON.stringify({
                          configuration: o.configuration,
                          design: o.design,
                          revisionOrderId: o.id,
                          revisionVersion: o.activeProofVersion + 1,
                          csv: o.configuration.variableData?.length
                            ? csvFromRows(o.configuration.variableData)
                            : "",
                        }),
                      );
                      go("/studio/" + p.slug);
                    }}
                  >
                    <Palette size={17} />
                    Create revised proof
                  </button>
                )}
                {o.readyForProduction && (
                  <a
                    className="button secondary"
                    href={"/api/v1/admin/orders/" + id + "/files"}
                  >
                    <Download size={17} />
                    Download all files
                  </a>
                )}
              </div>
              {o.printFiles?.length > 0 && (
                <div className="file-list">
                  {o.printFiles.map((f: any) => (
                    <a
                      key={f.name}
                      href={
                        "/api/v1/admin/orders/" +
                        id +
                        "/files?name=" +
                        encodeURIComponent(f.name)
                      }
                    >
                      <FileCheck size={17} />
                      <span>{f.name}</span>
                      <Download size={16} />
                    </a>
                  ))}
                </div>
              )}
              <form
                className="pipeline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    "stage",
                    () =>
                      api("/admin/orders/" + id + "/status", {
                        method: "PATCH",
                        body: { status: stage || o.status },
                      }),
                    "Pipeline updated.",
                  );
                }}
              >
                <Field label="Pipeline stage">
                  <select
                    disabled={o.status === "COMPLETED"}
                    value={stage || o.status}
                    onChange={(e) => setStage(e.target.value)}
                  >
                    {[
                      "QUOTE",
                      "ORDER",
                      "ARTWORK",
                      "PROOF",
                      "PRODUCTION",
                      "COMPLETED",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <Button
                  className="button secondary"
                  busy={busy === "stage"}
                  disabled={o.status === "COMPLETED"}
                >
                  Update stage
                </Button>
              </form>
            </section>
          )}
        </div>
        <aside>
          <section className="panel">
            <div className="panel-heading">
              <h2>Order summary</h2>
              <Badge status={o.paymentStatus} />
            </div>
            <h3>{o.productName}</h3>
            <dl className="spec-list">
              <div>
                <dt>Size</dt>
                <dd>
                  {o.configuration.widthMm} × {o.configuration.heightMm} mm
                </dd>
              </div>
              <div>
                <dt>Quantity</dt>
                <dd>{o.configuration.quantity}</dd>
              </div>
              <div>
                <dt>Material</dt>
                <dd>{o.pricing.materialName}</dd>
              </div>
              <div>
                <dt>Finish</dt>
                <dd>{o.pricing.finishName}</dd>
              </div>
              {o.configuration.variableData?.length > 0 && (
                <div>
                  <dt>Variable artwork</dt>
                  <dd>{o.configuration.variableData.length} rows</dd>
                </div>
              )}
            </dl>
            {o.configuration.csvUploadId && (
              <a
                className="button secondary small"
                href={"/api/v1/uploads/" + o.configuration.csvUploadId}
              >
                <Download size={16} />
                Download CSV source
              </a>
            )}
            <PriceSummary pricing={o.pricing} />
            {!isAdmin && <ManualUpiPayment order={o} reload={reload} />}
            {!isAdmin && (
              <Button
                className="button secondary full reorder-button"
                busy={busy === "reorder"}
                onClick={async () => {
                  const d = await act(
                    "reorder",
                    () => post("/orders/" + id + "/reorder"),
                    "New order created at current prices.",
                  );
                  if (d) go("/orders/" + d.order.id);
                }}
              >
                <RefreshCw size={17} />
                Reorder this print
              </Button>
            )}
          </section>
          <section className="panel">
            <h3>{isAdmin ? "Customer" : "Delivery details"}</h3>
            <p>
              {o.customerName}
              <br />
              {o.customerEmail}
            </p>
            {Object.values(o.shippingAddress || {})
              .filter(Boolean)
              .map((line: any, i: number) => (
                <p className="address-line" key={i}>
                  {line}
                </p>
              ))}
            {o.notes && <p className="note-block">{o.notes}</p>}
          </section>
          {!isAdmin && (
            <div className="assurance-note">
              <ShieldCheck size={23} />
              <p>
                Your production artwork stays private. Only the studio can
                access the print-ready files.
              </p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

export function NotFound() {
  return (
    <main className="shell section">
      <Empty
        icon={Search}
        title="We couldn’t find that page."
        text="Head back to the print shop and find your next project."
        action={
          <Link to="/products" className="button primary">
            Visit the print shop
          </Link>
        }
      />
    </main>
  );
}
