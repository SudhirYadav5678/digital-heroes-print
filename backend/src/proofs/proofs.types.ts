import type { Design } from "../designer/designer.types";
export interface ReviewProofInput {
  version: number;
  action: "APPROVE" | "CHANGES";
  note?: string;
}
export interface RevisionInput {
  design: Design;
  csv?: string;
  csvUploadId?: string;
}
