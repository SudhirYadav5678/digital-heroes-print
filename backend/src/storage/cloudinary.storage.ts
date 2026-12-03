import type { UploadApiOptions } from "cloudinary";
import { cloudinary } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";
import type { CloudinaryAsset } from "./storage.types.js";

interface UploadResult {
  asset_id: string;
  public_id: string;
  resource_type: string;
  type: string;
  version: number;
  format?: string;
}
export interface CloudinaryDependencies {
  upload: (
    bytes: Uint8Array,
    options: UploadApiOptions,
  ) => Promise<UploadResult>;
  signedUrl: (asset: CloudinaryAsset) => string;
  request: typeof fetch;
}
const defaults: CloudinaryDependencies = {
  upload: (bytes, options) =>
    new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error || !result)
            return reject(error || new Error("No upload result"));
          resolve({
            asset_id: String(Reflect.get(result, "asset_id") || ""),
            public_id: result.public_id,
            resource_type: result.resource_type,
            type: String(Reflect.get(result, "type") || ""),
            version: result.version,
            format: result.format,
          });
        },
      );
      stream.on("error", reject);
      stream.end(Buffer.from(bytes));
    }),
  signedUrl: (asset) =>
    cloudinary.url(asset.publicId, {
      resource_type: asset.resourceType,
      type: asset.deliveryType,
      version: asset.version,
      ...(asset.resourceType === "image"
        ? { format: asset.format || "png" }
        : {}),
      secure: true,
      sign_url: true,
    }),
  request: (...args) => fetch(...args),
};


//uplod file in cloudinary and return the asset metadata, including the public ID, resource type, and version
export async function uploadCloudinary(
  key: string,
  bytes: Uint8Array,
  mime: string,
  dependencies = defaults,
): Promise<CloudinaryAsset> {
  const resourceType =
    mime === "image/png" && key.startsWith("uploads/") ? "image" : "raw";
  // Raw IDs retain extensions (CSV/PDF); image IDs use Cloudinary's separate format field.
  const publicId =
    env.CLOUDINARY_FOLDER +
    "/" +
    (resourceType === "image" ? key.replace(/\.png$/i, "") : key);
  try {
    const result = await dependencies.upload(bytes, {
      public_id: publicId,
      resource_type: resourceType,
      type: "authenticated",
      overwrite: key.startsWith("orders/"),
      invalidate: true,
      unique_filename: false,
      use_filename: false,
      ...(resourceType === "image" ? { format: "png" } : {}),
    });
    if (
      !result.asset_id ||
      result.public_id !== publicId ||
      result.type !== "authenticated" ||
      result.resource_type !== resourceType ||
      !Number.isFinite(result.version)
    )
      throw new Error("Unexpected upload metadata");
    return {
      provider: "cloudinary",
      key,
      mime,
      assetId: result.asset_id,
      publicId: result.public_id,
      resourceType,
      deliveryType: "authenticated",
      version: result.version,
      format: result.format,
    };
  } catch {
    throw new AppError(
      "Cloudinary could not store this file. Please check the storage configuration and try again.",
      503,
    );
  }
}

//download a file from Cloudinary, returning its contents as a Buffer
export async function downloadCloudinary(
  asset: CloudinaryAsset,
  dependencies = defaults,
): Promise<Buffer> {
  try {
    const url = dependencies.signedUrl(asset);
    const parsed = new URL(url);
    if (
      parsed.protocol !== "https:" ||
      parsed.hostname !== "res.cloudinary.com"
    )
      throw new Error("Unexpected delivery host");
    const response = await dependencies.request(url, {
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    });
    if (!response.ok) throw new Error("Download failed");
    return Buffer.from(await response.arrayBuffer());
  } catch {
    throw new AppError(
      "The Cloudinary file is temporarily unavailable. Please try again.",
      503,
    );
  }
}
