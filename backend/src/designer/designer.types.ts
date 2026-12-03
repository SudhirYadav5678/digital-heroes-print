export type Element = {
  id: string;
  type: "text" | "shape" | "image";
  label?: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  text?: string;
  fontSizePt?: number;
  fontFamily?: string;
  color?: string;
  fill?: string;
  rotation?: number;
  variableKey?: string;
  uploadId?: string;
  fittingRules?: {
    shrinkToFit: boolean;
    minFontSize: number;
    maxFontSize: number;
    maxTracking: number;
  };
};
export type Design = {
  backgroundColor: string;
  elements: Element[];
  artworkUploadId?: string;
};

import type { Configuration } from "../pricing/pricing.types.js";
export interface DesignInput {
  productId: string;
  configuration: Configuration;
  design: Design;
  csv?: string;
  csvUploadId?: string;
  revisionOrderId?: string;
}
