export const targetDpi = 300;
const cmPerInch = 2.54;
export const requiredPixels = (cm: number) => Math.ceil(cm * targetDpi / cmPerInch);

export function inspectSize(pxWidth: number, pxHeight: number, cmWidth: number) {
  if (![pxWidth, pxHeight].every(n => Number.isSafeInteger(n) && n > 0) ||
    !Number.isFinite(cmWidth) || cmWidth <= 0 || cmWidth > 100) return;
  const dpi = pxWidth * cmPerInch / cmWidth;
  return {
    height: pxHeight * cmWidth / pxWidth,
    dpi: Math.floor(dpi),
    enough: pxWidth >= requiredPixels(cmWidth),
    maxWidth: Math.floor(pxWidth * cmPerInch / targetDpi * 10) / 10,
    maxHeight: Math.floor(pxHeight * cmPerInch / targetDpi * 10) / 10,
  };
}

export function printWidth(value: string) {
  const clean = value.trim().replace(',', '.');
  if (!/^\d{1,3}(?:\.\d)?$/.test(clean)) return;
  const width = Number(clean);
  if (width > 0 && width <= 100) return width;
}
