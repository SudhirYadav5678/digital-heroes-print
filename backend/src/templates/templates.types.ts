import type { Design } from "../designer/designer.types";
export interface CreateTemplateInput {
  productId: string;
  name: string;
  description?: string;
  design: Design;
}
