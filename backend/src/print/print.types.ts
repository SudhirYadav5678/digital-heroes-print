import type { StoredAsset } from "../storage/storage.types.js";
export interface PrintFile {
  name: string;
  path: string;
  mime: string;
  storage?: StoredAsset;
}
