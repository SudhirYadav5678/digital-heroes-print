export interface MaterialOption {
  id: string;
  name: string;
  multiplier: number;
  thickness: string;
}

export interface FinishOption {
  id: string;
  name: string;
  flatFee: number;
  perUnitFee: number;
}

export interface VolumeTier {
  minQty: number;
  discountPct: number;
}

export interface SizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export interface FittingRules {
  shrinkToFit: boolean;
  minFontSize: number;
  maxFontSize: number;
  maxTracking: number;
}

export interface TemplateElement {
  id: string;
  type: "text" | "shape" | "image";
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  text?: string;
  fontSizePt?: number;
  variableKey?: string;
  fittingRules?: FittingRules;
}

export interface ProductDto {
  id: string;
  divisionId: string;
  slug: string;
  name: string;
  description: string;
  baseSetupFee: number;
  ratePerSqCm: number;
  minWidthMm: number;
  maxWidthMm: number;
  minHeightMm: number;
  maxHeightMm: number;
  defaultWidthMm: number;
  defaultHeightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  supportsVariableData: boolean;
  supportsUpload: boolean;
  materials: MaterialOption[];
  finishes: FinishOption[];
  volumeTiers: VolumeTier[];
  sizePresets: SizePreset[];
  xeroAccountCode: string;
  isActive: boolean;
}
