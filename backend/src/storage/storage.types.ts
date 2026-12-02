export interface LocalAsset {
  provider: "local";
  key: string;
  mime: string;
}
export interface SupabaseAsset {
  provider: "supabase";
  key: string;
  mime: string;
}
export interface CloudinaryAsset {
  provider: "cloudinary";
  key: string;
  mime: string;
  assetId: string;
  publicId: string;
  resourceType: "image" | "raw";
  deliveryType: "authenticated";
  version: number;
  format?: string;
}
export type StoredAsset = LocalAsset | SupabaseAsset | CloudinaryAsset;
