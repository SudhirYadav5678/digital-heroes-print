export const safeName = (value: string) =>
  value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 90);
