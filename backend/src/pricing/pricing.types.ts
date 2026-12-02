export type Configuration = {
  widthMm: number;
  heightMm: number;
  quantity: number;
  materialId: string;
  finishId: string;
  orientation: string;
  variableData?: Record<string, string>[];
  csvUploadId?: string;
};
