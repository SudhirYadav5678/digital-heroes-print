import { starterElements } from "../src/catalog/default-templates";
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const definitions = [
  [
    "labels-stickers",
    "Labels & stickers",
    "Small details. Big impressions.",
    "From independent coffee roasters to growing brands. Custom labels that stick with people.",
    "#d7f4a0",
    "Custom product labels",
    100,
    70,
    false,
    0.012,
  ],
  [
    "race-event-numbers",
    "Race & event numbers",
    "Every number has a story.",
    "Race bibs and event numbers built for the start line, with personalisation at any scale.",
    "#f8ad91",
    "Personalised race bibs",
    150,
    210,
    true,
    0.006,
  ],
  [
    "mtb-boards",
    "MTB boards",
    "Built for the trail.",
    "Tough, weather-ready number boards with unmistakable course-side visibility.",
    "#b9d9f6",
    "Trail number boards",
    200,
    150,
    true,
    0.008,
  ],
  [
    "stamps",
    "Stamps",
    "Leave your mark.",
    "Precise impressions for packaging, stationery and everyday business.",
    "#ebc9ef",
    "Custom business stamps",
    60,
    30,
    false,
    0.03,
  ],
  [
    "trophies",
    "Trophies",
    "Make their moment.",
    "Thoughtful awards and keepsakes, finished with care and made to be kept.",
    "#f7dc8a",
    "Personalised acrylic awards",
    100,
    150,
    true,
    0.018,
  ],
  [
    "laser-cut-work",
    "Laser-cut work",
    "Precision, in every edge.",
    "Made-to-measure signs, components and creative pieces with a clean, precise finish.",
    "#b9ded2",
    "Custom laser-cut signs",
    150,
    100,
    false,
    0.015,
  ],
] as const;
async function main() {
  for (const [idx, d] of definitions.entries()) {
    const [
      slug,
      name,
      tagline,
      description,
      accentColor,
      productName,
      width,
      height,
      vdp,
      rate,
    ] = d;
    const division = await db.division.upsert({
      where: { slug },
      update: {},
      create: {
        id: "div-" + slug,
        slug,
        name,
        tagline,
        description,
        accentColor,
        sortOrder: idx,
      },
    });
    const materials = [
      {
        id: "standard",
        name:
          slug === "labels-stickers"
            ? "Premium paper"
            : slug === "stamps"
              ? "Rubber impression"
              : slug === "trophies"
                ? "Clear acrylic"
                : "Standard durable stock",
        multiplier: 1,
        thickness: slug === "trophies" ? "5 mm" : "250 micron",
      },
      {
        id: "premium",
        name:
          slug === "labels-stickers"
            ? "Weatherproof vinyl"
            : "Premium reinforced stock",
        multiplier: 1.35,
        thickness: "350 micron",
      },
    ];
    const product = await db.product.upsert({
      where: { slug },
      update: {},
      create: {
        id: "prod-" + slug,
        divisionId: division.id,
        slug,
        name: productName,
        description,
        minWidthMm: 20,
        maxWidthMm: 450,
        minHeightMm: 20,
        maxHeightMm: 450,
        defaultWidthMm: width,
        defaultHeightMm: height,
        baseSetupFee: 12,
        ratePerSqCm: rate,
        materialsJson: JSON.stringify(materials),
        finishesJson: JSON.stringify([
          { id: "matte", name: "Matte finish", flatFee: 0, perUnitFee: 0.02 },
          {
            id: "gloss",
            name: "Gloss protection",
            flatFee: 5,
            perUnitFee: 0.05,
          },
        ]),
        volumeTiersJson: JSON.stringify([
          { minQty: 100, discountPct: 10 },
          { minQty: 250, discountPct: 18 },
          { minQty: 500, discountPct: 25 },
        ]),
        sizePresetsJson: JSON.stringify([
          {
            id: "standard",
            label: `${width} ? ${height} mm`,
            widthMm: width,
            heightMm: height,
          },
        ]),
        supportsVariableData: vdp,
        xeroAccountCode: String(200 + idx),
      },
    });
    const elements = starterElements(slug, width, height);
    await db.template.upsert({
      where: { id: "tpl-" + slug },
      update: {},
      create: {
        id: "tpl-" + slug,
        productId: product.id,
        divisionId: division.id,
        name: vdp ? "Personalised event" : "Studio essentials",
        description: "An editable starting point. Make it your own.",
        backgroundColor: slug === "labels-stickers" ? "#f1f5df" : "#ffffff",
        elementsJson: JSON.stringify(elements),
      },
    });
    await db.galleryItem.upsert({
      where: { id: "gallery-" + slug },
      update: {},
      create: {
        id: "gallery-" + slug,
        divisionId: division.id,
        divisionSlug: slug,
        title: [
          "Field Notes / Brand labels",
          "The Sunday Run / Race bibs",
          "Peak Series / Trail boards",
          "Studio Supply / Packaging stamp",
          "Good Company / Team awards",
          "Form & Function / Signage",
        ][idx],
        clientName: "Studio sample",
        specsSummary: `${width} × ${height} mm · ${vdp ? "Variable data" : "Custom artwork"}`,
        materialUsed: materials[0].name,
        quantityProduced: [250, 500, 100, 10, 50, 25][idx],
        accentHex: accentColor,
      },
    });
  }
  console.log(
    "Six divisions, products, templates and sample gallery items are ready.",
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
