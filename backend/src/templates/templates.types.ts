import type { Design } from "../designer/designer.types.js";
export interface CreateTemplateInput {
  productId: string;
  name: string;
  description?: string;
  design: Design;
}
