import type { StoredAsset } from "../storage/storage.types";
export interface PrintFile {
  name: string;
  path: string;
  mime: string;
  storage?: StoredAsset;
}
