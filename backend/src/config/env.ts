const production = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET || "";
if (jwtSecret.length < 32)
  throw new Error(
    "JWT_SECRET must contain at least 32 characters. Run npm run setup for local configuration.",
  );
if (production && process.env.DEMO_MODE === "true")
  throw new Error("DEMO_MODE must be disabled in production.");
export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 4100),
  HOST: process.env.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
  MAX_UPLOAD_BYTES: process.env.VERCEL ? 3 * 1024 * 1024 : 12 * 1024 * 1024,
  MAX_GENERATION_PIXELS: Number(
    process.env.MAX_GENERATION_PIXELS ||
      (process.env.VERCEL ? 100000000 : 400000000),
  ),
  STORAGE_DRIVER:
    process.env.STORAGE_DRIVER ||
    (process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
      ? "cloudinary"
      : "local"),
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
  CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER || "digital-heroes",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  SUPABASE_STORAGE_BUCKET:
    process.env.SUPABASE_STORAGE_BUCKET || "print-artwork",
  JWT_SECRET: jwtSecret,
  DEMO_MODE: !production && process.env.DEMO_MODE === "true",
  APP_URL: process.env.APP_URL || "http://127.0.0.1:3000",
  CORS_ORIGIN:
    process.env.CORS_ORIGIN || process.env.APP_URL || "http://127.0.0.1:3000",
  SESSION_COOKIE_NAME: "dh_token",
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || "",
  SMTP_FROM: process.env.SMTP_FROM || "",
  UPI_ID: (process.env.UPI_ID || "").trim().toLowerCase(),
  UPI_PAYEE_NAME: (process.env.UPI_PAYEE_NAME || "Digital Heroes").trim(),
  VAT_RATE: Number(process.env.VAT_RATE || 0.2),
  CURRENCY: (process.env.CURRENCY || "inr").toLowerCase(),
} as const;
if (
  production &&
  (!env.APP_URL.startsWith("https://") ||
    !env.SMTP_HOST ||
    !env.UPI_ID ||
    !env.UPI_PAYEE_NAME)
)
  throw new Error(
    "Production requires HTTPS APP_URL, SMTP and manual UPI configuration.",
  );

if (
  env.STORAGE_DRIVER === "supabase" &&
  (!env.SUPABASE_URL.startsWith("https://") || !env.SUPABASE_SERVICE_ROLE_KEY)
)
  throw new Error(
    "Supabase storage requires SUPABASE_URL and a server-side service role key.",
  );
if (!["local", "cloudinary", "supabase"].includes(env.STORAGE_DRIVER))
  throw new Error("STORAGE_DRIVER must be local, cloudinary, or supabase.");
if (
  env.STORAGE_DRIVER === "cloudinary" &&
  (!env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET)
)
  throw new Error(
    "Cloudinary requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
  );
if (!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(env.CLOUDINARY_FOLDER))
  throw new Error("CLOUDINARY_FOLDER must contain safe folder names.");
if (production && !["cloudinary", "supabase"].includes(env.STORAGE_DRIVER))
  throw new Error("Production requires authenticated cloud storage.");
