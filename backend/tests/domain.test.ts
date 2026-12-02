process.env.STORAGE_DRIVER = "local";
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.JWT_SECRET = "domain-test-secret-at-least-32-characters";


const { calculatePrice } = await import("../src/pricing/pricing.service");
const { normalizeDesign, parseVariableCsv, validateFitting, fitText } =
  await import("../src/designer/design.utils");
const product = {
  minWidthMm: 20,
  maxWidthMm: 450,
  minHeightMm: 20,
  maxHeightMm: 450,
  baseSetupFee: 12,
  ratePerSqCm: 0.01,
  materialsJson: JSON.stringify([
    { id: "paper", name: "Paper", multiplier: 1 },
  ]),
  finishesJson: JSON.stringify([
    { id: "matte", name: "Matte", flatFee: 0, perUnitFee: 0.02 },
  ]),
  volumeTiersJson: JSON.stringify([
    { minQty: 100, discountPct: 10 },
    { minQty: 250, discountPct: 20 },
  ]),
  supportsVariableData: true,
};
const config = {
  widthMm: 100,
  heightMm: 70,
  quantity: 100,
  materialId: "paper",
  finishId: "matte",
};
const element = {
  id: "name",
  type: "text" as const,
  label: "Name",
  xMm: 10,
  yMm: 10,
  widthMm: 80,
  heightMm: 20,
  text: "ALEX",
  fontSizePt: 24,
  variableKey: "name",
  fittingRules: {
    shrinkToFit: true,
    minFontSize: 6,
    maxFontSize: 36,
    maxTracking: 0.2,
  },
};
const design = { backgroundColor: "#ffffff", elements: [element] };
test("pricing includes setup, automatic discount, finish and VAT with deterministic rounding", () => {
  const p = calculatePrice(product, config).pricing;
  assert.equal(p.volumeDiscount, 7);
  assert.equal(p.printing, 63);
  assert.equal(p.finishing, 2);
  assert.equal(p.subtotal, 77);
  assert.equal(p.vat, 15.4);
  assert.equal(p.total, 92.4);
  assert.equal(p.unitPrice, 0.92);
});
test("discount floor and highest eligible volume tier are respected", () => {
  assert.equal(
    calculatePrice(product, { ...config, quantity: 99 }).pricing.discountPct,
    0,
  );
  assert.equal(
    calculatePrice(product, { ...config, quantity: 100 }).pricing.discountPct,
    10,
  );
  assert.equal(
    calculatePrice(product, { ...config, quantity: 250 }).pricing.discountPct,
    20,
  );
});
test("client-provided totals and discounts cannot alter authoritative prices", () => {
  assert.equal(
    calculatePrice(product, { ...config, total: 0.01, discountPct: 100 })
      .pricing.total,
    92.4,
  );
});
test("invalid dimensions, quantities and unavailable options are rejected", () => {
  for (const patch of [
    { widthMm: 0 },
    { heightMm: 451 },
    { quantity: 0 },
    { quantity: 1.5 },
    { quantity: Infinity },
    { materialId: "other" },
    { finishId: "other" },
  ])
    assert.throws(() => calculatePrice(product, { ...config, ...patch }));
});
test("rotated elements must remain inside the safe print zone", () => {
  assert.throws(() =>
    normalizeDesign(
      { elements: [{ ...element, xMm: 3, rotation: 45 }] },
      config,
      5,
    ),
  );
  assert.equal(normalizeDesign(design, config, 5).elements.length, 1);
});
test("shrink-to-fit handles long variable values and reports unresolvable overflow", () => {
  const e = { ...element, widthMm: 25 };
  const fit = fitText(e, { name: "ALEXANDRA MORGAN" });
  assert.ok(fit.size < 24);
  assert.ok(fit.fits);
  assert.ok(
    validateFitting(
      {
        ...design,
        elements: [
          {
            ...e,
            widthMm: 10,
            fittingRules: { ...e.fittingRules, minFontSize: 24 },
          },
        ],
      },
      [{ name: "A VERY LONG NAME THAT CANNOT FIT" }],
    ).warnings.length > 0,
  );
});
test("CSV handles quoted commas and validates mappings, limits and product support", () => {
  const rows = parseVariableCsv(
    'name,number\n"Morgan, Alex",0042',
    design,
    product,
    100,
  );
  assert.equal(rows[0].name, "Morgan, Alex");
  assert.throws(() =>
    parseVariableCsv("participant\nAlex", design, product, 100),
  );
  assert.throws(() => parseVariableCsv("name\nAlex\nSam", design, product, 1));
  assert.throws(() =>
    parseVariableCsv(
      "name\nAlex",
      design,
      { supportsVariableData: false },
      100,
    ),
  );
});

test("all six starter templates fit their default product dimensions", async () => {
  const { starterElements } = await import("../src/catalog/default-templates");
  for (const [slug, width, height] of [
    ["labels-stickers", 100, 70],
    ["race-event-numbers", 150, 210],
    ["mtb-boards", 200, 150],
    ["stamps", 60, 30],
    ["trophies", 100, 150],
    ["laser-cut-work", 150, 100],
  ] as const) {
    const draft = normalizeDesign(
      {
        backgroundColor: "#ffffff",
        elements: starterElements(slug, width, height),
      },
      { widthMm: width, heightMm: height },
      5,
    );
    assert.equal(
      validateFitting(draft, [{ name: "Alex Morgan", number: "0248" }]).warnings
        .length,
      0,
      slug,
    );
  }
});
