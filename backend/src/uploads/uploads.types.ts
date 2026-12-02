export interface UploadInput {
  name: string;
  base64: string;
  orderId?: string;
  kind?: "image" | "csv";
}
export interface CsvDocument {
  text: string;
  headers: string[];
  rowCount: number;
}
