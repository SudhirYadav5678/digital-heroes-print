import path from "node:path";
import fs from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import { uploadCloudinary, downloadCloudinary } from "./cloudinary.storage.js";
import type { StoredAsset } from "./storage.types.js";



export const dataDir = path.resolve(process.env.DATA_DIR || "data");
const legacySupabase =
  env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    : null;

// validate a storage key, ensuring it is a valid path and does not contain any directory traversal sequences
function validKey(value: string) {
  const normalized = value.replace(/\\/g, "/");
  if (
    !/^(uploads|orders)\/[A-Za-z0-9_./-]+$/.test(normalized) ||
    normalized.split("/").includes("..")
  )
    throw new AppError("Invalid storage path.", 400);
  return normalized;
}

// parse a JSON string into a StoredAsset object, or return undefined if the input is empty
export function parseStorageReference(value?: string): StoredAsset | undefined {
  if (!value || value === "{}") return undefined;
  try {
    const asset = JSON.parse(value);
    if (
      !["local", "cloudinary", "supabase"].includes(asset.provider) ||
      typeof asset.key !== "string"
    )
      throw new Error();
    return asset as StoredAsset;
  } catch {
    throw new AppError("File storage metadata is invalid.", 503);
  }
}

// write a file to the private storage, using the configured storage driver (local, Cloudinary, or Supabase)
export async function writePrivate(
  name: string,
  bytes: Uint8Array,
  mime: string,
): Promise<StoredAsset> {
  const key = validKey(name);
  if (env.STORAGE_DRIVER === "cloudinary")
    return uploadCloudinary(key, bytes, mime);
  if (env.STORAGE_DRIVER === "supabase") {
    if (!legacySupabase)
      throw new AppError("Supabase storage is not configured.", 503);
    const { error } = await legacySupabase.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .upload(key, bytes, { contentType: mime, upsert: true });
    if (error)
      throw new AppError("Unable to store the file. Please try again.", 503);
    return { provider: "supabase", key, mime };
  }
  const target = path.join(dataDir, key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, bytes);
  return { provider: "local", key, mime };
}

// read a file from Supabase storage, returning its contents as a Buffer
async function readSupabase(key: string): Promise<Buffer> {
  if (!legacySupabase)
    throw new AppError("The legacy storage provider is not configured.", 503);
  const { data, error } = await legacySupabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .download(key);
  if (error || !data)
    throw new AppError("The file is temporarily unavailable.", 503);
  return Buffer.from(await data.arrayBuffer());
}

// read a file from the private storage, using the configured storage driver (local, Cloudinary, or Supabase)
export async function readPrivate(
  name: string,
  asset?: StoredAsset,
): Promise<Buffer> {
  const key = validKey(name);
  if (asset && validKey(asset.key) !== key)
    throw new AppError("File storage metadata does not match this file.", 503);
  if (asset?.provider === "cloudinary") return downloadCloudinary(asset);
  if (asset?.provider === "supabase") return readSupabase(key);
  // Existing local uploads remain readable after selecting Cloudinary for new uploads.
  try {
    return await fs.readFile(path.join(dataDir, key));
  } catch (error: any) {
    if (error.code === "ENOENT" && !asset && legacySupabase)
      return readSupabase(key);
    throw new AppError("The file is temporarily unavailable.", 503);
  }
}

// read a file from the private storage, using the configured storage driver (local, Cloudinary, or Supabase)
export function readStoredUpload(upload: {
  path: string;
  storageJson?: string;
}) {
  return readPrivate(
    "uploads/" + upload.path,
    parseStorageReference(upload.storageJson),
  );
}
