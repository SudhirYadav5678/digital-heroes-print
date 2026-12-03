"use client";
import React, { useState, useEffect, useRef } from "react";
import Papa from "papaparse";
import {
  Type,
  Square,
  ImagePlus,
  Upload,
  MousePointer2,
  Check,
  Save,
  Eye,
  Trash2,
  Copy,
  RotateCw,
  Grip,
  FileSpreadsheet,
  ShieldCheck,
  ChevronLeft,
  Layers,
  ZoomIn,
  CheckCircle2,
  ShoppingBag,
  FileCheck,
} from "lucide-react";
import {
  useApp,
  Link,
  go,
  post,
  api,
  Button,
  Field,
  Modal,
  ErrorBox,
  ProofImage,
  upload,
  uploadCsv,
} from "./core";
import {
  ConfigFields,
  defaultConfig,
  usePrice,
  PriceSummary,
  NotFound,
} from "./pages";
function clamp(e: any, c: any, margin = 5) {
  const m = Math.min(margin, c.widthMm / 8, c.heightMm / 8),
    theta = ((e.rotation || 0) * Math.PI) / 180;
  let w = Math.max(1, Math.min(e.widthMm, c.widthMm - 2 * m)),
    h = Math.max(1, Math.min(e.heightMm, c.heightMm - 2 * m));
  let rw = Math.abs(w * Math.cos(theta)) + Math.abs(h * Math.sin(theta)),
    rh = Math.abs(w * Math.sin(theta)) + Math.abs(h * Math.cos(theta));
  const scale = Math.min(
    1,
    (c.widthMm - 2 * m) / rw,
    (c.heightMm - 2 * m) / rh,
  );
  w *= scale;
  h *= scale;
  rw *= scale;
  rh *= scale;
  const centerX = Math.max(
      m + rw / 2,
      Math.min(c.widthMm - m - rw / 2, e.xMm + w / 2),
    ),
    centerY = Math.max(
      m + rh / 2,
      Math.min(c.heightMm - m - rh / 2, e.yMm + h / 2),
    );
  return {
    ...e,
    widthMm: w,
    heightMm: h,
    xMm: centerX - w / 2,
    yMm: centerY - h / 2,
  };
}
const canvasContext = document.createElement("canvas").getContext("2d")!;
function fit(e: any, row: any) {
  const text =
      e.variableKey && row?.[e.variableKey] !== undefined
        ? String(row[e.variableKey])
        : e.text || "",
    r = e.fittingRules || {},
    max = (e.widthMm * 72) / 25.4;
  let size = Math.min(e.fontSizePt || 18, r.maxFontSize || 250);
  canvasContext.font = `${size}px "${e.fontFamily || "Liberation Sans"}"`;
  const width = canvasContext.measureText(text).width;
  if (r.shrinkToFit !== false)
    size = Math.max(
      r.minFontSize || 6,
      size *
        Math.min(
          1,
          max / Math.max(1, width),
          (e.heightMm * 72) / 25.4 / (size * 1.2),
        ),
    );
  canvasContext.font = `${size}px "${e.fontFamily || "Liberation Sans"}"`;
  const measured = canvasContext.measureText(text).width,
    tracking =
      measured > max && text.length > 1
        ? -Math.min(r.maxTracking || 0, (measured - max) / (text.length - 1))
        : 0;
  return { text, size, tracking };
}
export function Studio({ slug }: any) {
  const { catalog } = useApp(),
    p = catalog.products.find((p: any) => p.slug === slug);
  if (!p) return <NotFound />;
  return <StudioInner key={p.id} product={p} />;
}
function StudioInner({ product: p }: any) {
  const { catalog, user, toast, config: appConfig, refreshCatalog } = useApp(),
    templates = catalog.templates.filter((t: any) => t.productId === p.id);
  const initial = useRef<any>(
    (() => {
      try {
        return JSON.parse(sessionStorage.getItem("dh-draft-" + p.slug) || "{}");
      } catch {
        return {};
      }
    })(),
  ).current;
  const [config, setConfig] = useState(
      initial.configuration || defaultConfig(p),
    ),
    [design, setDesign] = useState<any>(
      initial.design || {
        backgroundColor: templates[0]?.backgroundColor || "#ffffff",
        elements: structuredClone(templates[0]?.elements || []),
      },
    ),
    [selected, setSelected] = useState<string | null>(null),
    [csv, setCsv] = useState(initial.csv || ""),
    [tab, setTab] = useState("elements"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [proof, setProof] = useState(""),
    [modal, setModal] = useState(""),
    [name, setName] = useState("My print design"),
    [guide, setGuide] = useState(true),
    [shipping, setShipping] = useState({
      name: user?.fullName || "",
      street: "",
      city: "",
      postcode: "",
      country: "United Kingdom",
    }),
    [notes, setNotes] = useState("");
  const { pricing, error: priceError, busy: priceBusy } = usePrice(p, config),
    svgRef = useRef<SVGSVGElement>(null),
    sidebarRef = useRef<HTMLElement>(null),
    revision = initial.revisionOrderId;
  const openBulkOrder = () => {
    setTab("csv");
    sidebarRef.current?.scrollIntoView({ block: "start" });
  };
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    Promise.all(
      ["Liberation Sans", "Liberation Serif", "Liberation Mono"].map((f) =>
        document.fonts.load(`16px "${f}"`),
      ),
    )
      .then(() => setFontsReady(true))
      .catch(() =>
        setError("Print fonts could not load. Refresh before continuing."),
      );
  }, []);
  const parsed = React.useMemo(
      () =>
        csv
          ? Papa.parse<any>(csv, {
              header: true,
              skipEmptyLines: "greedy",
              transformHeader: (h) => h.trim(),
            })
          : null,
      [csv],
    ),
    row = parsed?.data?.[0],
    fields = parsed?.meta?.fields || [];
  useEffect(() => {
    setProof("");
  }, [config, design, csv]);
  const el = design.elements.find((e: any) => e.id === selected),
    margin = Math.min(p.safeMarginMm, config.widthMm / 8, config.heightMm / 8);
  const update = (patch: any) =>
    setDesign((d: any) => ({
      ...d,
      elements: d.elements.map((e: any) =>
        e.id === selected
          ? clamp({ ...e, ...patch }, config, p.safeMarginMm)
          : e,
      ),
    }));
  const requireUser = () => {
    if (user) return true;
    sessionStorage.setItem("dh-next", "/studio/" + p.slug);
    go("/login");
    return false;
  };
  const run = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    setError("");
    try {
      return await fn();
    } catch (e: any) {
      setError(e.message);
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };

  const csvAsset = useRef({
    id: initial.csvUploadId || "",
    text: initial.uploadedCsvText || "",
  });
  const [csvUploadId, setCsvUploadId] = useState<string>(csvAsset.current.id);
  const rememberCsv = (asset: any) => {
    csvAsset.current = { id: asset.id, text: asset.text };
    setCsvUploadId(asset.id);
  };
  const payload = async () => {
    const text = csv.replace(/^\uFEFF/, "");
    let id: string | undefined;
    if (text.trim()) {
      if (!csvAsset.current.id || csvAsset.current.text !== text) {
        const asset = await uploadCsv(
          new File([text], "variable-data.csv", { type: "text/csv" }),
          revision,
        );
        rememberCsv(asset);
      }
      id = csvAsset.current.id;
    }
    return {
      productId: p.id,
      configuration: config,
      design,
      csv: text,
      csvUploadId: id,
      revisionOrderId: revision,
    };
  };
  const takeCsvFile = async (file: File) =>
    run("csvupload", async () => {
      if (file.size > 1024 * 1024) throw new Error("CSV must be under 1 MB.");
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true })
          .decode(await file.arrayBuffer())
          .replace(/^\uFEFF/, "");
      } catch {
        throw new Error("Choose a UTF-8 CSV file.");
      }
      let count = Papa.parse(text, { header: true, skipEmptyLines: "greedy" })
        .data.length;
      if (user) {
        const asset = await uploadCsv(file, revision);
        rememberCsv(asset);
        text = asset.text;
        count = asset.rowCount;
        toast("CSV file uploaded.");
      } else toast("CSV is ready. Sign in when you save or order.");
      setCsv(text);
      if (!revision && count > config.quantity)
        setConfig({ ...config, quantity: count });
    });
  useEffect(() => {
    sessionStorage.setItem(
      "dh-draft-" + p.slug,
      JSON.stringify({
        configuration: config,
        design,
        csv,
        csvUploadId,
        uploadedCsvText: csvAsset.current.text,
        revisionOrderId: revision,
        revisionVersion: initial.revisionVersion,
      }),
    );
  }, [config, design, csv, csvUploadId]);

  const preview = async () => {
    if (!requireUser()) return;
    await run("preview", async () => {
      const d = await post("/designer/preview", await payload());
      setProof(d.svg);
      toast("Artwork and variable data passed the print checks.");
      setModal("proof");
    });
  };
  const setConfiguration = (next: any) => {
    if (revision) return;
    const sx = next.widthMm / Math.max(1, config.widthMm),
      sy = next.heightMm / Math.max(1, config.heightMm);
    if (
      Number.isFinite(sx) &&
      Number.isFinite(sy) &&
      next.widthMm >= p.minWidthMm &&
      next.heightMm >= p.minHeightMm
    )
      setDesign((d: any) => ({
        ...d,
        elements: d.elements.map((e: any) =>
          clamp(
            {
              ...e,
              xMm: e.xMm * sx,
              yMm: e.yMm * sy,
              widthMm: e.widthMm * sx,
              heightMm: e.heightMm * sy,
            },
            next,
            p.safeMarginMm,
          ),
        ),
      }));
    setConfig(next);
  };
  const add = (type: string) => {
    if (design.artworkUploadId) {
      toast("Remove the finished artwork before adding elements.", "error");
      return;
    }
    const e = clamp(
      {
        id: crypto.randomUUID(),
        type,
        label:
          type === "text"
            ? "New text"
            : type === "shape"
              ? "Colour block"
              : "Logo",
        xMm: margin + 2,
        yMm: margin + 2,
        widthMm: Math.min(60, config.widthMm - 2 * margin - 4),
        heightMm:
          type === "text"
            ? Math.min(15, config.heightMm - 2 * margin - 4)
            : Math.min(30, config.heightMm - 2 * margin - 4),
        text: "YOUR TEXT",
        fontSizePt: 18,
        fontFamily: "Liberation Sans",
        color: "#103e38",
        fill: "#103e38",
        rotation: 0,
        fittingRules: {
          shrinkToFit: true,
          minFontSize: 6,
          maxFontSize: 48,
          maxTracking: 0.3,
        },
      },
      config,
      p.safeMarginMm,
    );
    setDesign((d: any) => ({ ...d, elements: [...d.elements, e] }));
    setSelected(e.id);
    setTab("elements");
  };
  const takeUpload = async (file: File, finished = false) => {
    if (!requireUser()) return;
    await run("upload", async () => {
      const u = await upload(file, revision);
      if (finished) {
        setDesign({
          backgroundColor: "#ffffff",
          elements: [],
          artworkUploadId: u.id,
        });
        setSelected(null);
      } else {
        const e = clamp(
          {
            id: crypto.randomUUID(),
            type: "image",
            label: file.name,
            uploadId: u.id,
            xMm: margin + 2,
            yMm: margin + 2,
            widthMm: Math.min(40, config.widthMm - 2 * margin),
            heightMm: Math.min(30, config.heightMm - 2 * margin),
            rotation: 0,
          },
          config,
          p.safeMarginMm,
        );
        setDesign((d: any) => ({
          ...d,
          artworkUploadId: undefined,
          elements: [...d.elements, e],
        }));
        setSelected(e.id);
      }
      toast("Artwork uploaded and checked.");
    });
  };
  const onDrag = (event: React.PointerEvent, e: any) => {
    event.stopPropagation();
    event.preventDefault();
    setSelected(e.id);
    const box = svgRef.current!.getBoundingClientRect(),
      startX = event.clientX,
      startY = event.clientY,
      start = { ...e };
    const move = (ev: PointerEvent) =>
      setDesign((d: any) => ({
        ...d,
        elements: d.elements.map((x: any) =>
          x.id === e.id
            ? clamp(
                {
                  ...start,
                  xMm:
                    start.xMm +
                    ((ev.clientX - startX) / box.width) * config.widthMm,
                  yMm:
                    start.yMm +
                    ((ev.clientY - startY) / box.height) * config.heightMm,
                },
                config,
                p.safeMarginMm,
              )
            : x,
        ),
      }));
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end, { once: true });
    window.addEventListener("pointercancel", end, { once: true });
  };
  const remove = () => {
    setDesign({
      ...design,
      elements: design.elements.filter((e: any) => e.id !== selected),
    });
    setSelected(null);
  };
  const save = () => {
    if (!requireUser()) return;
    setName("My " + p.name.toLowerCase());
    setModal("save");
  };
  const create = async (quote = false) => {
    if (!requireUser()) return;
    await run("order", async () => {
      if (revision) {
        await post("/admin/orders/" + revision + "/revisions", await payload());
        sessionStorage.removeItem("dh-draft-" + p.slug);
        toast("Revised proof published.");
        go("/admin/jobs/" + revision);
        return;
      }
      const d = await post("/orders", {
        ...(await payload()),
        shippingAddress: shipping,
        notes,
        quote,
      });
      sessionStorage.removeItem("dh-draft-" + p.slug);
      toast(
        quote
          ? "Quote saved to your account."
          : "Your order is ready for review.",
      );
      go("/orders/" + d.order.id);
    });
  };
  return (
    <main className="studio-page">
      <div className="studio-heading shell">
        <div>
          <Link to={"/products/" + p.slug} className="back-link">
            <ChevronLeft size={16} />
            Back to product
          </Link>
          <h1>
            {revision
              ? `Revise proof · v${initial.revisionVersion}`
              : "Make it yours."}
          </h1>
          <p>
            {p.name} × {config.widthMm} × {config.heightMm} mm
          </p>
        </div>
        <div className="button-row">
          <button className="button secondary" onClick={openBulkOrder}>
            <FileSpreadsheet size={17} />
            Bulk order / CSV
          </button>
          {!revision && (
            <Button
              className="button secondary"
              disabled={!!busy}
              onClick={save}
            >
              <Save size={17} />
              Save design
            </Button>
          )}
          <Button
            className="button secondary"
            busy={busy === "preview"}
            disabled={!!busy || !fontsReady}
            onClick={preview}
          >
            <Eye size={17} />
            Preview proof
          </Button>
          {revision ? (
            <Button
              className="button primary"
              busy={busy === "order"}
              onClick={() => create()}
            >
              Publish revised proof
            </Button>
          ) : (
            <Button
              className="button primary"
              disabled={!!busy || !fontsReady || !pricing || priceBusy}
              onClick={() => {
                if (requireUser()) setModal("checkout");
              }}
            >
              <ShoppingBag size={17} />
              Continue to order
            </Button>
          )}
        </div>
      </div>
      <ErrorBox message={error} />
      <div className="studio-layout">
        <aside
          className="studio-sidebar"
          ref={sidebarRef}
          aria-label="Artwork tools"
        >
          <div className="tab-list studio-tabs">
            {[
              ["elements", "Design"],
              ["templates", "Templates"],
              ["uploads", "Uploads"],
              ["csv", "Bulk / CSV"],
            ].map(([key, label]) => (
              <button
                key={key}
                className={tab === key ? "active" : ""}
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "elements" && (
            <>
              <div className="tool-buttons">
                <button onClick={() => add("text")}>
                  <Type />
                  Add text
                </button>
                <button onClick={() => add("shape")}>
                  <Square />
                  Add shape
                </button>
                <label>
                  <ImagePlus />
                  Add logo
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.ai"
                    hidden
                    disabled={busy === "upload"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) takeUpload(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <Field label="Background colour">
                <input
                  className="colour-input"
                  type="color"
                  value={design.backgroundColor}
                  onChange={(e) =>
                    setDesign({ ...design, backgroundColor: e.target.value })
                  }
                />
              </Field>
              <div className="panel-label">
                LAYERS <span>{design.elements.length}</span>
              </div>
              <div className="layer-list">
                {design.elements.map((e: any) => (
                  <button
                    className={selected === e.id ? "selected" : ""}
                    key={e.id}
                    onClick={() => setSelected(e.id)}
                  >
                    {e.type === "text" ? (
                      <Type size={16} />
                    ) : e.type === "shape" ? (
                      <Square size={16} />
                    ) : (
                      <ImagePlus size={16} />
                    )}
                    <span>{e.label || e.type}</span>
                    <Grip size={15} />
                  </button>
                ))}
              </div>
              {el ? (
                <div className="element-settings">
                  <div className="panel-label">
                    EDIT {el.type.toUpperCase()}
                    <button
                      className="icon-button"
                      aria-label="Delete selected element"
                      onClick={remove}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <Field label="Layer name">
                    <input
                      value={el.label || ""}
                      maxLength={100}
                      onChange={(e) => update({ label: e.target.value })}
                    />
                  </Field>
                  {el.type === "text" && (
                    <>
                      <Field label="Text">
                        <textarea
                          rows={2}
                          value={el.text || ""}
                          maxLength={2000}
                          onChange={(e) => update({ text: e.target.value })}
                        />
                      </Field>
                      <div className="form-grid">
                        <Field label="Font">
                          <select
                            value={el.fontFamily || "Liberation Sans"}
                            onChange={(e) =>
                              update({ fontFamily: e.target.value })
                            }
                          >
                            <option value="Liberation Sans">Sans</option>
                            <option value="Liberation Serif">Serif</option>
                            <option value="Liberation Mono">Mono</option>
                          </select>
                        </Field>
                        <Field label="Size (pt)">
                          <input
                            type="number"
                            min="4"
                            max="250"
                            value={el.fontSizePt || 18}
                            onChange={(e) =>
                              update({ fontSizePt: Number(e.target.value) })
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Text colour">
                        <input
                          className="colour-input"
                          type="color"
                          value={el.color || "#103e38"}
                          onChange={(e) => update({ color: e.target.value })}
                        />
                      </Field>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={el.fittingRules?.shrinkToFit !== false}
                          onChange={(e) =>
                            update({
                              fittingRules: {
                                ...el.fittingRules,
                                shrinkToFit: e.target.checked,
                              },
                            })
                          }
                        />
                        Shrink text to fit
                      </label>
                      <div className="form-grid">
                        <Field label="Minimum font (pt)">
                          <input
                            type="number"
                            min="4"
                            max="100"
                            value={el.fittingRules?.minFontSize || 6}
                            onChange={(e) =>
                              update({
                                fittingRules: {
                                  ...el.fittingRules,
                                  minFontSize: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Maximum font (pt)">
                          <input
                            type="number"
                            min="4"
                            max="250"
                            value={el.fittingRules?.maxFontSize || 48}
                            onChange={(e) =>
                              update({
                                fittingRules: {
                                  ...el.fittingRules,
                                  maxFontSize: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Maximum tracking adjustment (pt)">
                        <input
                          type="number"
                          min="0"
                          max="3"
                          step="0.1"
                          value={el.fittingRules?.maxTracking || 0}
                          onChange={(e) =>
                            update({
                              fittingRules: {
                                ...el.fittingRules,
                                maxTracking: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </Field>
                      {p.supportsVariableData && (
                        <Field label="CSV column">
                          <select
                            aria-label="CSV column"
                            value={el.variableKey || ""}
                            onChange={(e) =>
                              update({
                                variableKey: e.target.value || undefined,
                              })
                            }
                          >
                            <option value="">Use fixed text</option>
                            {Array.from(
                              new Set([
                                ...fields,
                                ...(el.variableKey ? [el.variableKey] : []),
                              ]),
                            ).map((f: any) => (
                              <option key={f}>{f}</option>
                            ))}
                          </select>
                        </Field>
                      )}
                    </>
                  )}
                  {el.type === "shape" && (
                    <Field label="Fill colour">
                      <input
                        className="colour-input"
                        type="color"
                        value={el.fill || "#103e38"}
                        onChange={(e) => update({ fill: e.target.value })}
                      />
                    </Field>
                  )}
                  <div className="form-grid">
                    {[
                      ["xMm", "Left (mm)"],
                      ["yMm", "Top (mm)"],
                      ["widthMm", "Width (mm)"],
                      ["heightMm", "Height (mm)"],
                    ].map(([key, label]) => (
                      <Field label={label} key={key}>
                        <input
                          type="number"
                          step="0.1"
                          value={Math.round(el[key] * 10) / 10}
                          onChange={(e) =>
                            update({ [key]: Number(e.target.value) })
                          }
                        />
                      </Field>
                    ))}
                  </div>
                  <Field label="Rotation (degrees)">
                    <input
                      type="number"
                      min="-180"
                      max="180"
                      value={el.rotation || 0}
                      onChange={(e) =>
                        update({ rotation: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <div className="button-row">
                    <button
                      className="button secondary small"
                      onClick={() => {
                        const copy = {
                          ...el,
                          id: crypto.randomUUID(),
                          label: (el.label || "Layer") + " copy",
                        };
                        setDesign({
                          ...design,
                          elements: [...design.elements, copy],
                        });
                        setSelected(copy.id);
                      }}
                    >
                      <Copy size={15} />
                      Duplicate
                    </button>
                    <button
                      className="button secondary small"
                      onClick={() =>
                        setDesign({
                          ...design,
                          elements: [
                            ...design.elements.filter(
                              (e: any) => e.id !== selected,
                            ),
                            el,
                          ],
                        })
                      }
                    >
                      <Layers size={15} />
                      Bring to front
                    </button>
                  </div>
                </div>
              ) : (
                <div className="editor-hint">
                  <MousePointer2 size={23} />
                  <p>
                    Select a layer to edit. Drag artwork on the canvas to
                    position it.
                  </p>
                </div>
              )}
            </>
          )}
          {tab === "templates" && (
            <>
              <p className="muted">
                A starting point for your next great idea.
              </p>
              {templates.map((t: any) => (
                <button
                  className="template-option"
                  key={t.id}
                  onClick={() => {
                    const sx = config.widthMm / p.defaultWidthMm,
                      sy = config.heightMm / p.defaultHeightMm;
                    setDesign({
                      backgroundColor: t.backgroundColor,
                      elements: structuredClone(t.elements).map((e: any) =>
                        clamp(
                          {
                            ...e,
                            xMm: e.xMm * sx,
                            yMm: e.yMm * sy,
                            widthMm: e.widthMm * sx,
                            heightMm: e.heightMm * sy,
                          },
                          config,
                          p.safeMarginMm,
                        ),
                      ),
                    });
                    setSelected(null);
                    toast("Template applied.");
                  }}
                >
                  <span>
                    <Layers size={22} />
                  </span>
                  <strong>{t.name}</strong>
                  <small>{t.description}</small>
                </button>
              ))}
              {!templates.length && (
                <p>
                  No templates yet. Add text and shapes to start your own
                  design.
                </p>
              )}
              {user?.role === "ADMIN" && !revision && (
                <button
                  className="button secondary full"
                  onClick={() => {
                    setName("New studio template");
                    setModal("template");
                  }}
                >
                  <PlusIcon />
                  Save current as template
                </button>
              )}
            </>
          )}
          {tab === "uploads" && (
            <>
              <label className="upload-zone">
                <Upload size={30} />
                <strong>
                  {busy === "upload"
                    ? "Checking your artwork…"
                    : "Upload finished artwork"}
                </strong>
                <span>PNG, JPG, WebP, SVG, PDF or PDF-compatible AI</span>
                <small>
                  Single page · Up to {appConfig.maxUploadMb || 12} MB
                </small>
                <input
                  type="file"
                  hidden
                  disabled={busy === "upload"}
                  accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.ai"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) takeUpload(f, true);
                    e.target.value = "";
                  }}
                />
              </label>
              <p className="muted">
                Finished artwork fills the trim area. Its proof is generated by
                the same server engine used for production.
              </p>
              {design.artworkUploadId && (
                <>
                  <img
                    className="upload-preview"
                    src={"/api/v1/uploads/" + design.artworkUploadId}
                    alt="Uploaded artwork"
                  />
                  <button
                    className="button secondary full"
                    onClick={() =>
                      setDesign({ backgroundColor: "#ffffff", elements: [] })
                    }
                  >
                    <Trash2 size={16} />
                    Remove finished artwork
                  </button>
                </>
              )}
            </>
          )}
          {tab === "csv" && !p.supportsVariableData && (
            <div className="studio-bulk-panel">
              <FileSpreadsheet size={28} />
              <h3>Bulk orders for this product</h3>
              <p className="muted">
                For identical prints, set your quantity in the order details.
                CSV personalisation isn’t enabled for this product.
              </p>
              {user?.role === "ADMIN" && (
                <Link to="/admin" className="text-button">
                  Manage products &amp; CSV settings
                </Link>
              )}
              {catalog.products.some(
                (product: any) => product.supportsVariableData,
              ) && (
                <>
                  <h4>Products with CSV personalisation</h4>
                  <div className="studio-bulk-links">
                    {catalog.products
                      .filter((product: any) => product.supportsVariableData)
                      .map((product: any) => (
                        <Link
                          key={product.id}
                          to={"/products/" + product.slug}
                          className="text-button"
                        >
                          {product.name}
                        </Link>
                      ))}
                  </div>
                </>
              )}
            </div>
          )}
          {tab === "csv" && p.supportsVariableData && (
            <div className="studio-bulk-panel">
              <FileSpreadsheet size={28} />
              <h3>Bulk order with CSV</h3>
              <p className="muted">
                Upload a CSV with a header row. Select each text layer and map
                it to a column.
              </p>
              <div className="studio-csv-upload">
                <label htmlFor="studio-csv-file">Upload CSV file</label>
                <small>CSV with column headers · Up to 1 MB</small>
                <input
                  id="studio-csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  disabled={!!busy}
                  onChange={async (e) => {
                    const input = e.currentTarget;
                    const file = input.files?.[0];
                    if (file) await takeCsvFile(file);
                    input.value = "";
                  }}
                />
                {busy === "csvupload" && (
                  <p role="status">Uploading your CSV…</p>
                )}
              </div>
              <Field
                label="CSV data"
                hint="Up to 1,000 rows. Each row produces its own PDF and PNG."
              >
                <textarea
                  rows={8}
                  disabled={!!busy}
                  value={csv}
                  onChange={(e) => setCsv(e.target.value)}
                  placeholder={"name,number\nAlex Morgan,0248\nSam Taylor,0249"}
                />
              </Field>
              {csvUploadId && (
                <div className="success-note">
                  <FileCheck size={18} />
                  <div>
                    <span>
                      {csvAsset.current.text === csv.replace(/^\uFEFF/, "")
                        ? "CSV file uploaded."
                        : "Edited data will upload when you continue."}
                    </span>
                    <br />
                    <a
                      className="text-button"
                      href={"/api/v1/uploads/" + csvUploadId}
                    >
                      Download saved CSV
                    </a>
                  </div>
                </div>
              )}
              {parsed && (
                <div className="csv-status">
                  <strong>
                    {parsed.data.length} rows · {fields.length} columns
                  </strong>
                  <p>{fields.join(" · ")}</p>
                  {parsed.errors.length > 0 && (
                    <ErrorBox message={parsed.errors[0].message} />
                  )}
                </div>
              )}
              <button
                className="text-button"
                onClick={() => {
                  setCsv(
                    "name,number\nAlex Morgan,0248\nSam Taylor,0249\nJordan Ellis,0250",
                  );
                  setConfig({
                    ...config,
                    quantity: revision
                      ? config.quantity
                      : Math.max(3, config.quantity),
                  });
                }}
              >
                Use example data
              </button>
              <p className="muted">
                The canvas previews the first row. Server validation checks
                every row before the job is accepted.
              </p>
            </div>
          )}
        </aside>
        <section className="studio-workspace">
          <div className="canvas-toolbar">
            <span>
              <MousePointer2 size={16} />
              Drag to position
            </span>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={guide}
                onChange={(e) => setGuide(e.target.checked)}
              />
              Safe-area guides
            </label>
          </div>
          <div className="canvas-stage">
            <div className="canvas-size top">{config.widthMm} mm</div>
            <div
              className="artboard-wrap"
              style={{
                aspectRatio: config.widthMm / config.heightMm,
                maxWidth:
                  config.widthMm / config.heightMm < 0.8 ? "420px" : "100%",
              }}
            >
              <svg
                ref={svgRef}
                className="artboard"
                viewBox={`0 0 ${config.widthMm} ${config.heightMm}`}
                onPointerDown={() => setSelected(null)}
                style={{ background: design.backgroundColor }}
                role="img"
                aria-label="Editable artwork canvas"
              >
                {design.artworkUploadId ? (
                  <image
                    href={"/api/v1/uploads/" + design.artworkUploadId}
                    width={config.widthMm}
                    height={config.heightMm}
                    preserveAspectRatio="none"
                  />
                ) : (
                  design.elements.map((e: any) => {
                    const f = e.type === "text" ? fit(e, row) : null;
                    return (
                      <g
                        key={e.id}
                        transform={`rotate(${e.rotation || 0} ${e.xMm + e.widthMm / 2} ${e.yMm + e.heightMm / 2})`}
                        onPointerDown={(event) => onDrag(event, e)}
                        className="canvas-element"
                      >
                        {e.type === "shape" ? (
                          <rect
                            x={e.xMm}
                            y={e.yMm}
                            width={e.widthMm}
                            height={e.heightMm}
                            rx={Math.min(2, e.heightMm / 5)}
                            fill={e.fill}
                          />
                        ) : e.type === "image" ? (
                          <image
                            x={e.xMm}
                            y={e.yMm}
                            width={e.widthMm}
                            height={e.heightMm}
                            href={"/api/v1/uploads/" + e.uploadId}
                            preserveAspectRatio="xMidYMid meet"
                          />
                        ) : (
                          <text
                            x={e.xMm}
                            y={e.yMm + e.heightMm / 2}
                            dominantBaseline="central"
                            fontFamily={e.fontFamily || "Liberation Sans"}
                            fontSize={(f!.size * 25.4) / 72}
                            letterSpacing={(f!.tracking * 25.4) / 72}
                            fill={e.color}
                          >
                            {f!.text}
                          </text>
                        )}
                        <rect
                          x={e.xMm}
                          y={e.yMm}
                          width={e.widthMm}
                          height={e.heightMm}
                          fill="transparent"
                          stroke={selected === e.id ? "#079b79" : "transparent"}
                          strokeWidth={Math.max(0.3, config.widthMm / 700)}
                          strokeDasharray={
                            selected === e.id ? "2 1" : undefined
                          }
                        />
                      </g>
                    );
                  })
                )}
                {guide && (
                  <rect
                    pointerEvents="none"
                    x={margin}
                    y={margin}
                    width={Math.max(0, config.widthMm - 2 * margin)}
                    height={Math.max(0, config.heightMm - 2 * margin)}
                    fill="none"
                    stroke="#cf7777"
                    strokeWidth={Math.max(0.2, config.widthMm / 900)}
                    strokeDasharray="2 2"
                  />
                )}
              </svg>
            </div>
            <div className="canvas-caption">
              Trim size {config.widthMm} × {config.heightMm} mm <span>•</span>{" "}
              {p.bleedMm} mm production bleed
            </div>
          </div>
          <div className="canvas-footer">
            <ShieldCheck size={20} />
            <p>
              Keep your content inside the dashed safe area. Production files
              are generated after you approve the proof.
            </p>
          </div>
        </section>
        <aside className="studio-summary">
          <div className="panel-label">YOUR PRINT SPECIFICATION</div>
          {revision ? (
            <dl className="spec-list">
              <div>
                <dt>Size</dt>
                <dd>
                  {config.widthMm} × {config.heightMm} mm
                </dd>
              </div>
              <div>
                <dt>Quantity</dt>
                <dd>{config.quantity}</dd>
              </div>
            </dl>
          ) : (
            <ConfigFields
              product={p}
              config={config}
              setConfig={setConfiguration}
            />
          )}
          <ErrorBox message={priceError} />
          <PriceSummary pricing={pricing} busy={priceBusy} />
          {!revision && (
            <>
              <Button
                className="button primary full"
                disabled={!!busy || !fontsReady || !pricing || priceBusy}
                onClick={() => {
                  if (requireUser()) setModal("checkout");
                }}
              >
                Continue to order
              </Button>
              <button
                className="text-button full"
                disabled={!!busy}
                onClick={() => {
                  if (requireUser()) create(true);
                }}
              >
                Save as a quote
              </button>
            </>
          )}
          <div className="studio-checks">
            <span>
              <Check size={16} />
              {p.dpi} DPI output
            </span>
            <span>
              <Check size={16} />
              Versioned proof approval
            </span>
            <span>
              <Check size={16} />
              Private, secure artwork
            </span>
          </div>
        </aside>
      </div>
      {modal === "proof" && (
        <Modal title="Your artwork proof" wide onClose={() => setModal("")}>
          <div className="modal-proof">
            <ProofImage svg={proof} />
          </div>
          <div className="success-note">
            <CheckCircle2 size={20} />
            Artwork passed the print-area and text-fitting checks
            {csv ? " for all CSV rows" : ""}.
          </div>
          <p className="muted">
            This preview shows the first variable-data row. A versioned proof is
            stored when you place your order.
          </p>
          <button className="button primary" onClick={() => setModal("")}>
            Back to design
          </button>
        </Modal>
      )}
      {["save", "template"].includes(modal) && (
        <Modal
          title={
            modal === "template" ? "Save studio template" : "Keep this design"
          }
          onClose={() => setModal("")}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("save", async () => {
                if (modal === "template") {
                  await post("/admin/catalog/templates", {
                    productId: p.id,
                    name,
                    design,
                  });
                  await refreshCatalog();
                } else await post("/designs", { ...(await payload()), name });
                toast(
                  modal === "template"
                    ? "Template saved."
                    : "Design saved to your account.",
                );
                setModal("");
              });
            }}
          >
            <Field
              label={modal === "template" ? "Template name" : "Design name"}
            >
              <input
                autoFocus
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Button className="button primary" busy={busy === "save"}>
              <Save size={17} />
              Save
            </Button>
          </form>
        </Modal>
      )}
      {modal === "checkout" && (
        <Modal title="One step closer to print." onClose={() => setModal("")}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create(false);
            }}
          >
            <p>
              Confirm your delivery details. You’ll review your proof and
              complete payment on the next page.
            </p>
            <Field label="Recipient name">
              <input
                required
                value={shipping.name}
                onChange={(e) =>
                  setShipping({ ...shipping, name: e.target.value })
                }
              />
            </Field>
            <Field label="Street address">
              <input
                required
                value={shipping.street}
                onChange={(e) =>
                  setShipping({ ...shipping, street: e.target.value })
                }
              />
            </Field>
            <div className="form-grid">
              <Field label="City">
                <input
                  required
                  value={shipping.city}
                  onChange={(e) =>
                    setShipping({ ...shipping, city: e.target.value })
                  }
                />
              </Field>
              <Field label="Postcode">
                <input
                  required
                  value={shipping.postcode}
                  onChange={(e) =>
                    setShipping({ ...shipping, postcode: e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Country">
              <input
                required
                value={shipping.country}
                onChange={(e) =>
                  setShipping({ ...shipping, country: e.target.value })
                }
              />
            </Field>
            <Field label="Order notes (optional)">
              <textarea
                rows={2}
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <PriceSummary pricing={pricing} />
            <ErrorBox message={error} />
            <Button className="button primary full" busy={busy === "order"}>
              <FileCheck size={17} />
              Create order & review proof
            </Button>
          </form>
        </Modal>
      )}
    </main>
  );
}
function PlusIcon() {
  return <span aria-hidden="true">+</span>;
}
