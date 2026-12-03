"use client";
import React, { useState, useDeferredValue } from "react";
import {
  LayoutDashboard,
  Package,
  BarChart3,
  Layers,
  Users,
  Mail,
  Search,
  Plus,
  Download,
  Printer,
  FileCheck,
  Palette,
  ImagePlus,
  Trash2,
  Pencil,
  Coins,
  CheckCircle2,
  Inbox,
  ShieldCheck,
} from "lucide-react";
import {
  useApp,
  useLoad,
  api,
  post,
  Link,
  go,
  cash,
  date,
  title,
  Button,
  Field,
  Modal,
  Badge,
  Loading,
  ErrorBox,
  Empty,
  PageHeading,
  upload,
} from "./core";
import { Metric, SignIn } from "./pages";
export function Admin() {
  const { user } = useApp();
  if (!user) return <SignIn />;
  if (user.role !== "ADMIN")
    return (
      <main className="shell section">
        <Empty
          icon={ShieldCheck}
          title="This workspace is for the studio team."
          text="Your projects are waiting in your customer dashboard."
          action={
            <Link to="/account" className="button primary">
              Your dashboard
            </Link>
          }
        />
      </main>
    );
  return <AdminWorkspace />;
}
function AdminWorkspace() {
  const [tab, setTab] = useState("jobs"),
    reports = useLoad("/admin/reports");
  const tabs = [
    ["jobs", "Production jobs", LayoutDashboard],
    ["reports", "Reports & accounting", BarChart3],
    ["catalog", "Products & divisions", Package],
    ["templates", "Design templates", Layers],
    ["gallery", "Studio gallery", ImagePlus],
    ["users", "Customers & access", Users],
    ["notifications", "Email outbox", Mail],
  ] as const;
  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="workspace-label">
          <span className="workspace-icon">
            <Printer />
          </span>
          <div>
            <strong>Studio workspace</strong>
            <small>PRODUCTION & OPERATIONS</small>
          </div>
        </div>
        <div className="mobile-workspace-nav">
          <select
            aria-label="Workspace section"
            value={tab}
            onChange={(event) => setTab(event.target.value)}
          >
            {tabs.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <nav aria-label="Studio workspace">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>
        <div className="admin-help">
          <ShieldCheck size={22} />
          <strong>Every detail accounted for.</strong>
          <p>Proofs stay versioned. Files stay private. Jobs stay on track.</p>
        </div>
      </aside>
      <div className="admin-main">
        <PageHeading
          eyebrow="DIGITAL HEROES / STUDIO"
          title={tabs.find((t) => t[0] === tab)?.[1]}
          text={
            tab === "jobs"
              ? "One clear view, from first quote to final finish."
              : "Keep your print studio running smoothly."
          }
          action={
            <Link className="button secondary" to="/products">
              View storefront
            </Link>
          }
        />
        <ErrorBox message={reports.error} retry={reports.reload} />
        {reports.data && ["jobs", "reports"].includes(tab) && (
          <div className="metric-grid">
            <Metric
              icon={Package}
              label="Total orders"
              value={reports.data.orders}
            />
            <Metric
              icon={Coins}
              label={
                "Paid revenue (" + reports.data.currency.toUpperCase() + ")"
              }
              value={cash(reports.data.revenue, reports.data.currency)}
            />
            <Metric
              icon={Printer}
              label="Active jobs"
              value={reports.data.active}
            />
            <Metric
              icon={CheckCircle2}
              label="Completed"
              value={reports.data.completed}
            />
          </div>
        )}
        {tab === "jobs" && <Jobs onChange={reports.reload} />}{" "}
        {tab === "reports" && <Reports report={reports.data} />}{" "}
        {tab === "catalog" && <CatalogAdmin />}
        {tab === "templates" && <TemplatesAdmin />}
        {tab === "gallery" && <GalleryAdmin />}
        {tab === "users" && <UsersAdmin />}
        {tab === "notifications" && <Outbox />}
      </div>
    </main>
  );
}
function Jobs({ onChange }: any) {
  const { catalog } = useApp();
  const [q, setQ] = useState(""),
    [status, setStatus] = useState(""),
    [division, setDivision] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [page, setPage] = useState(1);
  const search = useDeferredValue(q),
    params = new URLSearchParams({
      q: search,
      status,
      division,
      from,
      to,
      page: String(page),
    });
  const { data, error, loading, reload } = useLoad("/admin/jobs?" + params);
  const change = (setter: any, value: any) => {
    setter(value);
    setPage(1);
  };
  return (
    <>
      <div className="pipeline-overview">
        {["QUOTE", "ORDER", "ARTWORK", "PROOF", "PRODUCTION", "COMPLETED"].map(
          (s) => (
            <button
              className={status === s ? "active" : ""}
              key={s}
              onClick={() => change(setStatus, status === s ? "" : s)}
            >
              {title(s)}
            </button>
          ),
        )}
      </div>
      <section className="panel jobs-panel">
        <div className="filter-row">
          <div className="search-field">
            <Search size={18} />
            <input
              placeholder="Search job, customer or product"
              aria-label="Search jobs"
              value={q}
              onChange={(e) => change(setQ, e.target.value)}
            />
          </div>
          <select
            aria-label="Filter division"
            value={division}
            onChange={(e) => change(setDivision, e.target.value)}
          >
            <option value="">All product families</option>
            {catalog.divisions.map((d: any) => (
              <option key={d.id} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
          <button
            className="button secondary small"
            onClick={() => {
              reload();
              onChange();
            }}
          >
            Refresh
          </button>
        </div>
        <div className="date-filters">
          <label>
            From{" "}
            <input
              type="date"
              value={from}
              onChange={(e) => change(setFrom, e.target.value)}
            />
          </label>
          <label>
            To{" "}
            <input
              type="date"
              value={to}
              onChange={(e) => change(setTo, e.target.value)}
            />
          </label>
          {(from || to || q || status || division) && (
            <button
              className="text-button"
              onClick={() => {
                setQ("");
                setStatus("");
                setDivision("");
                setFrom("");
                setTo("");
                setPage(1);
              }}
            >
              Clear filters
            </button>
          )}
          <span>{data?.total || 0} jobs</span>
        </div>
        <ErrorBox message={error} retry={reload} />
        {loading ? (
          <Loading />
        ) : data?.jobs?.length ? (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Job / customer</th>
                    <th>Product / specification</th>
                    <th>Stage</th>
                    <th>Payment</th>
                    <th>Production</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobs.map((o: any) => (
                    <tr key={o.id} onClick={() => go("/admin/jobs/" + o.id)}>
                      <td>
                        <Link to={"/admin/jobs/" + o.id}>
                          <strong>{o.orderNumber}</strong>
                        </Link>
                        <small>{o.customerName}</small>
                        <small>{date(o.createdAt)}</small>
                      </td>
                      <td>
                        <strong>{o.productName}</strong>
                        <small>
                          {o.configuration.widthMm} × {o.configuration.heightMm}{" "}
                          mm · {o.configuration.quantity} units
                        </small>
                      </td>
                      <td>
                        <Badge status={o.status} />
                      </td>
                      <td>
                        <Badge status={o.paymentStatus} />
                      </td>
                      <td>
                        <span
                          className={
                            "readiness " + (o.readyForProduction ? "ready" : "")
                          }
                        >
                          <span />
                          {o.readyForProduction ? "Ready" : "Locked"}
                        </span>
                      </td>
                      <td>
                        <strong>
                          {cash(o.pricing.total, o.pricing.currency)}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button
                className="button secondary small"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {Math.max(1, Math.ceil(data.total / data.limit))}
              </span>
              <button
                className="button secondary small"
                disabled={page * data.limit >= data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <Empty
            icon={Inbox}
            title="A clear desk. A fresh start."
            text="New customer orders will arrive here with their artwork, payment and proof state attached."
            action={
              <Link to="/products" className="button primary">
                Start a print project
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}
function Reports({ report }: any) {
  const { catalog } = useApp();
  if (!report) return <Loading />;
  const max = Math.max(1, ...(Object.values(report.byStatus) as number[]));
  return (
    <div className="reports-grid">
      <section className="panel">
        <h2>Jobs through the studio</h2>
        <p className="muted">Current order distribution by stage.</p>
        <div className="report-bars">
          {Object.entries(report.byStatus).map(([s, n]: any) => (
            <div key={s}>
              <span>{title(s)}</span>
              <i>
                <b style={{ width: Math.max(1, (n / max) * 100) + "%" }} />
              </i>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Accounting, ready to go.</h2>
        <p>
          Export structured invoice data with customer details, account codes,
          VAT and payment status.
        </p>
        <a className="button primary" href="/api/v1/admin/accounting">
          <Download size={17} />
          Download accounting CSV
        </a>
        <p className="muted">
          Xero-ready columns. Direct Xero API synchronisation can be connected
          later.
        </p>
      </section>
      <section className="panel full-span">
        <h2>Performance by product family</h2>
        <p className="muted">
          Revenue is shown in {report.currency.toUpperCase()}. Each accounting
          export retains the order’s original currency.
        </p>
        {Object.keys(report.revenueByCurrency || {}).some(
          (currency) => currency !== report.currency,
        ) && (
          <div className="spec-list">
            {Object.entries(report.revenueByCurrency).map(
              ([currency, amount]: any) => (
                <div key={currency}>
                  <span>Paid revenue · {currency.toUpperCase()}</span>
                  <strong>{cash(amount, currency)}</strong>
                </div>
              ),
            )}
          </div>
        )}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Division</th>
                <th>Orders</th>
                <th>Completed</th>
                <th>Paid revenue</th>
              </tr>
            </thead>
            <tbody>
              {catalog.divisions.map((d: any) => {
                const row = report.byDivision[d.slug] || {};
                return (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.name}</strong>
                    </td>
                    <td>{row.orders || 0}</td>
                    <td>{row.completed || 0}</td>
                    <td>{cash(row.revenue || 0, report.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
const emptyProduct = {
  name: "",
  description: "",
  divisionId: "",
  baseSetupFee: 12,
  ratePerSqCm: 0.012,
  minWidthMm: 20,
  maxWidthMm: 450,
  minHeightMm: 20,
  maxHeightMm: 450,
  defaultWidthMm: 100,
  defaultHeightMm: 70,
  bleedMm: 3,
  safeMarginMm: 5,
  dpi: 300,
  supportsVariableData: false,
  xeroAccountCode: "200",
  materials: [
    {
      id: "standard",
      name: "Standard stock",
      multiplier: 1,
      thickness: "250 gsm",
    },
  ],
  finishes: [
    { id: "matte", name: "Matte finish", flatFee: 0, perUnitFee: 0.02 },
  ],
  volumeTiers: [
    { minQty: 100, discountPct: 10 },
    { minQty: 250, discountPct: 18 },
    { minQty: 500, discountPct: 25 },
  ],
};
function CatalogAdmin() {
  const { catalog, refreshCatalog, toast, config: appConfig } = useApp(),
    { data, loading, error, reload } = useLoad("/admin/catalog/products");
  const [edit, setEdit] = useState<any>(null),
    [division, setDivision] = useState(false),
    [form, setForm] = useState({ name: "", tagline: "", description: "" }),
    [busy, setBusy] = useState(false);
  return (
    <>
      <div className="section-heading compact">
        <p>
          {data?.products?.length || 0} parameter-driven products ·{" "}
          {catalog.divisions.length} divisions
        </p>
        <div className="button-row">
          <button
            className="button secondary"
            onClick={() => setDivision(true)}
          >
            <Plus size={17} />
            New division
          </button>
          <button
            className="button primary"
            onClick={() =>
              setEdit({
                ...structuredClone(emptyProduct),
                divisionId: catalog.divisions[0]?.id,
              })
            }
          >
            <Plus size={17} />
            New product
          </button>
        </div>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Dimensions</th>
                <th>Pricing</th>
                <th>Status</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {data?.products?.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <small>
                      {
                        catalog.divisions.find(
                          (d: any) => d.id === p.divisionId,
                        )?.name
                      }
                    </small>
                  </td>
                  <td>
                    {p.minWidthMm}?{p.maxWidthMm} × {p.minHeightMm}?
                    {p.maxHeightMm} mm
                    <small>
                      {p.dpi} DPI · {p.bleedMm} mm bleed
                    </small>
                  </td>
                  <td>
                    {cash(p.baseSetupFee, appConfig.currency)} setup
                    <small>
                      {cash(p.ratePerSqCm, appConfig.currency)} / cm?
                    </small>
                  </td>
                  <td>
                    <Badge status={p.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td>
                    <div className="button-row">
                      <button
                        className="button secondary small"
                        onClick={() => setEdit(p)}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>
                      <button
                        className="text-button"
                        onClick={async () => {
                          try {
                            await api("/catalog/admin/products/" + p.id, {
                              method: "PATCH",
                              body: { isActive: !p.isActive },
                            });
                            reload();
                            refreshCatalog();
                            toast(
                              p.isActive
                                ? "Product hidden from shop."
                                : "Product is live in the shop.",
                            );
                          } catch (e: any) {
                            toast(e.message, "error");
                          }
                        }}
                      >
                        {p.isActive ? "Hide" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && (
        <ProductForm
          value={edit}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            reload();
            refreshCatalog();
          }}
        />
      )}
      {division && (
        <Modal title="Add a print division" onClose={() => setDivision(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await post("/admin/catalog/divisions", form);
                await refreshCatalog();
                setDivision(false);
                setForm({ name: "", tagline: "", description: "" });
                toast("Division created. Add its first product next.");
              } catch (e: any) {
                toast(e.message, "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            {[
              ["name", "Division name"],
              ["tagline", "Tagline"],
              ["description", "Description"],
            ].map(([key, label]) => (
              <Field label={label} key={key}>
                <input
                  required
                  value={(form as any)[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </Field>
            ))}
            <Button busy={busy} className="button primary">
              Create division
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
function ProductForm({ value, onClose, onSaved }: any) {
  const { catalog, toast } = useApp(),
    [form, setForm] = useState(structuredClone(value)),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const set = (key: string, value: any) =>
    setForm((f: any) => ({ ...f, [key]: value }));
  const rowSet = (list: string, i: number, key: string, value: any) =>
    set(
      list,
      form[list].map((row: any, j: number) =>
        j === i ? { ...row, [key]: value } : row,
      ),
    );
  return (
    <Modal
      title={value.id ? "Edit product" : "Create a print product"}
      wide
      onClose={onClose}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api(
              "/catalog/admin/products" + (form.id ? "/" + form.id : ""),
              { method: form.id ? "PATCH" : "POST", body: form },
            );
            onSaved();
            toast("Product saved.");
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <Field label="Product name">
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </Field>
          <Field label="Division">
            <select
              disabled={!!form.id}
              value={form.divisionId}
              onChange={(e) => set("divisionId", e.target.value)}
            >
              {catalog.divisions.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Description">
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </Field>
        <h3>Dimensions & production</h3>
        <div className="form-grid four">
          {[
            ["minWidthMm", "Min width"],
            ["maxWidthMm", "Max width"],
            ["minHeightMm", "Min height"],
            ["maxHeightMm", "Max height"],
            ["defaultWidthMm", "Default width"],
            ["defaultHeightMm", "Default height"],
            ["bleedMm", "Bleed (mm)"],
            ["safeMarginMm", "Safe margin (mm)"],
            ["dpi", "Output DPI"],
            ["baseSetupFee", "Setup fee"],
            ["ratePerSqCm", "Rate / cm?"],
          ].map(([key, label]) => (
            <Field label={label} key={key}>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={form[key]}
                onChange={(e) => set(key, Number(e.target.value))}
              />
            </Field>
          ))}
          <Field label="Xero account code">
            <input
              required
              value={form.xeroAccountCode}
              onChange={(e) => set("xeroAccountCode", e.target.value)}
            />
          </Field>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={form.supportsVariableData}
            onChange={(e) => set("supportsVariableData", e.target.checked)}
          />
          Enable bulk CSV personalisation
        </label>
        <h3>Materials</h3>
        {form.materials.map((m: any, i: number) => (
          <div className="editable-row" key={i}>
            {[
              ["id", "ID"],
              ["name", "Name"],
              ["thickness", "Thickness"],
              ["multiplier", "Price multiplier"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <input
                  required
                  type={key === "multiplier" ? "number" : "text"}
                  min="0.01"
                  step="any"
                  value={m[key]}
                  onChange={(e) =>
                    rowSet(
                      "materials",
                      i,
                      key,
                      key === "multiplier"
                        ? Number(e.target.value)
                        : e.target.value,
                    )
                  }
                />
              </Field>
            ))}
            <button
              type="button"
              className="icon-button"
              aria-label="Remove material"
              disabled={form.materials.length === 1}
              onClick={() =>
                set(
                  "materials",
                  form.materials.filter((_: any, j: number) => j !== i),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() =>
            set("materials", [
              ...form.materials,
              {
                id: "material-" + (form.materials.length + 1),
                name: "New material",
                thickness: "250 gsm",
                multiplier: 1,
              },
            ])
          }
        >
          + Add material
        </button>
        <h3>Finishes</h3>
        {form.finishes.map((f: any, i: number) => (
          <div className="editable-row" key={i}>
            {[
              ["id", "ID"],
              ["name", "Name"],
              ["flatFee", "Setup fee"],
              ["perUnitFee", "Per unit"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <input
                  required
                  type={
                    ["flatFee", "perUnitFee"].includes(key) ? "number" : "text"
                  }
                  step="any"
                  min="0"
                  value={f[key]}
                  onChange={(e) =>
                    rowSet(
                      "finishes",
                      i,
                      key,
                      ["flatFee", "perUnitFee"].includes(key)
                        ? Number(e.target.value)
                        : e.target.value,
                    )
                  }
                />
              </Field>
            ))}
            <button
              type="button"
              className="icon-button"
              aria-label="Remove finish"
              disabled={form.finishes.length === 1}
              onClick={() =>
                set(
                  "finishes",
                  form.finishes.filter((_: any, j: number) => j !== i),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() =>
            set("finishes", [
              ...form.finishes,
              {
                id: "finish-" + (form.finishes.length + 1),
                name: "New finish",
                flatFee: 0,
                perUnitFee: 0,
              },
            ])
          }
        >
          + Add finish
        </button>
        <h3>Volume discounts</h3>
        {form.volumeTiers.map((t: any, i: number) => (
          <div className="editable-row tiers" key={i}>
            <Field label="From quantity">
              <input
                type="number"
                min="1"
                required
                value={t.minQty}
                onChange={(e) =>
                  rowSet("volumeTiers", i, "minQty", Number(e.target.value))
                }
              />
            </Field>
            <Field label="Discount (%)">
              <input
                type="number"
                min="0"
                max="80"
                required
                value={t.discountPct}
                onChange={(e) =>
                  rowSet(
                    "volumeTiers",
                    i,
                    "discountPct",
                    Number(e.target.value),
                  )
                }
              />
            </Field>
            <button
              type="button"
              className="icon-button"
              aria-label="Remove discount"
              onClick={() =>
                set(
                  "volumeTiers",
                  form.volumeTiers.filter((_: any, j: number) => j !== i),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() =>
            set("volumeTiers", [
              ...form.volumeTiers,
              { minQty: 1000, discountPct: 30 },
            ])
          }
        >
          + Add discount tier
        </button>
        <ErrorBox message={error} />
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <Button busy={busy} className="button primary">
            Save product
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function TemplatesAdmin() {
  const { catalog, refreshCatalog, toast } = useApp();
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Starting points, made reusable.</h2>
          <p>
            Open a product in the designer, then choose Templates then Save
            current as template.
          </p>
        </div>
        <Link className="button primary" to="/products">
          <Palette size={17} />
          Open designer
        </Link>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Template</th>
              <th>Product</th>
              <th>Layers</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {catalog.templates.map((t: any) => (
              <tr key={t.id}>
                <td>
                  <strong>{t.name}</strong>
                  <small>{t.description}</small>
                </td>
                <td>
                  {catalog.products.find((p: any) => p.id === t.productId)
                    ?.name || "Inactive product"}
                </td>
                <td>{t.elements.length}</td>
                <td>
                  <button
                    className="button secondary small"
                    onClick={async () => {
                      try {
                        await api("/admin/catalog/templates/" + t.id, {
                          method: "DELETE",
                        });
                        await refreshCatalog();
                        toast(
                          "Template removed. Saved customer designs are retained.",
                        );
                      } catch (e: any) {
                        toast(e.message, "error");
                      }
                    }}
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function GalleryAdmin() {
  const { catalog, refreshCatalog, toast } = useApp(),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [form, setForm] = useState({
      divisionId: catalog.divisions[0]?.id,
      title: "",
      clientName: "",
      specsSummary: "",
      materialUsed: "",
      quantityProduced: 1,
    });
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Put your best work on the wall.</h2>
          <p>
            Add real project images and production details to your public
            gallery.
          </p>
        </div>
        <button className="button primary" onClick={() => setShow(true)}>
          <Plus size={17} />
          Add gallery work
        </button>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Client</th>
              <th>Quantity</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {catalog.galleryItems.map((g: any) => (
              <tr key={g.id}>
                <td>
                  <strong>{g.title}</strong>
                  <small>{g.specsSummary}</small>
                </td>
                <td>{g.clientName}</td>
                <td>{g.quantityProduced}</td>
                <td>
                  <button
                    className="icon-button"
                    aria-label={"Remove " + g.title}
                    onClick={async () => {
                      try {
                        await api("/admin/catalog/gallery/" + g.id, {
                          method: "DELETE",
                        });
                        await refreshCatalog();
                        toast("Gallery work removed.");
                      } catch (e: any) {
                        toast(e.message, "error");
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show && (
        <Modal title="Add work to the gallery" onClose={() => setShow(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const image = file ? await upload(file) : null;
                await post("/admin/catalog/gallery", {
                  ...form,
                  imageUploadId: image?.id,
                });
                await refreshCatalog();
                setShow(false);
                setFile(null);
                toast("Gallery work published.");
              } catch (e: any) {
                toast(e.message, "error");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Division">
              <select
                value={form.divisionId}
                onChange={(e) =>
                  setForm({ ...form, divisionId: e.target.value })
                }
              >
                {catalog.divisions.map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            {[
              ["title", "Project title"],
              ["clientName", "Client name"],
              ["specsSummary", "Specifications"],
              ["materialUsed", "Material"],
            ].map(([key, label]) => (
              <Field label={label} key={key}>
                <input
                  required
                  value={(form as any)[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </Field>
            ))}
            <Field label="Quantity produced">
              <input
                type="number"
                min="1"
                value={form.quantityProduced}
                onChange={(e) =>
                  setForm({ ...form, quantityProduced: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Project image">
              <input
                type="file"
                required
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </Field>
            <Button busy={busy} className="button primary">
              Publish gallery work
            </Button>
          </form>
        </Modal>
      )}
    </section>
  );
}
function UsersAdmin() {
  const { user, toast } = useApp(),
    { data, error, loading, reload } = useLoad("/admin/users"),
    [q, setQ] = useState("");
  const patch = async (id: string, body: any) => {
    try {
      await api("/admin/users/" + id, { method: "PATCH", body });
      reload();
      toast("User updated.");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <section className="panel">
      <div className="filter-row">
        <div className="search-field">
          <Search size={18} />
          <input
            placeholder="Search customers"
            aria-label="Search customers"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Role</th>
                <th>Account</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {data?.users
                ?.filter((u: any) =>
                  (u.fullName + " " + u.email)
                    .toLowerCase()
                    .includes(q.toLowerCase()),
                )
                .map((u: any) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <small>{u.email}</small>
                    </td>
                    <td>{u.company || "?"}</td>
                    <td>
                      <select
                        aria-label={"Role for " + u.fullName}
                        disabled={u.id === user.id}
                        value={u.role}
                        onChange={(e) => patch(u.id, { role: e.target.value })}
                      >
                        <option>CUSTOMER</option>
                        <option>ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <Badge status={u.isActive ? "ACTIVE" : "SUSPENDED"} />
                    </td>
                    <td>
                      <button
                        className="button secondary small"
                        disabled={u.id === user.id}
                        onClick={() => patch(u.id, { isActive: !u.isActive })}
                      >
                        {u.isActive ? "Suspend" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function Outbox() {
  const { data, error, loading, reload } = useLoad("/admin/notifications");
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Every update, accounted for.</h2>
          <p>
            Local demo emails are logged here. Configured SMTP deliveries show
            their actual send state.
          </p>
        </div>
        <button className="button secondary" onClick={reload}>
          Refresh
        </button>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : data?.notifications?.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Message</th>
                <th>Recipient</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {data.notifications.map((n: any) => (
                <tr key={n.id}>
                  <td>
                    <strong>{n.subject}</strong>
                    <small>{title(n.eventType)}</small>
                  </td>
                  <td>{n.recipientEmail}</td>
                  <td>
                    <Badge status={n.deliveryStatus} />
                  </td>
                  <td>{date(n.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon={Mail}
          title="No updates yet."
          text="Order, proof and completion notifications will appear here."
        />
      )}
    </section>
  );
}
