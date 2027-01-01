
const SUFFIX = "@OData.Community.Display.V1.FormattedValue";

export function getFormattedValue(
  row: Record<string, unknown>,
  fieldName: string
): string | undefined {
  const v = row[fieldName + SUFFIX];
  return typeof v === "string" ? v : undefined;
}

export function hasFormattedValue(
  row: Record<string, unknown>,
  fieldName: string
): boolean {
  return fieldName + SUFFIX in row;
}

export function isFormattedValueKey(key: string): boolean {
  return key.endsWith(SUFFIX);
}

export function stripAnnotationSuffix(key: string): string {
  return key.endsWith(SUFFIX) ? key.slice(0, -SUFFIX.length) : key;
}
