export function validCssValue(property: string, value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== '' &&
    (typeof CSS === 'undefined' || CSS.supports(property, value));
}

export function assertCssValue(name: string, property: string, value: unknown, format: string): void {
  if (!validCssValue(property, value)) throw new Error(`${name} is invalid. Expected ${format}.`);
}
