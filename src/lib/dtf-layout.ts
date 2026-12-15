// Integer millimetres. Try each mixture of normal and rotated rows in both sheet orientations.
// This is a feasible layout for identical rectangular prints, not an optimal nesting guarantee.
export const sheet = { w: 280, h: 380 };
export type Box = { x: number; y: number; w: number; h: number };

export function layout(width: number, height: number, gap: number, run: number) {
  if (![width, height, gap, run].every(Number.isSafeInteger) ||
    Math.min(width, height) < 10 || Math.max(width, height) > sheet.h ||
    gap < 0 || gap > 30 || run < 1 || run > 100000) return;
  let boxes: Box[] = [];
  const count = (span: number, size: number) => Math.floor((span + gap) / (size + gap));
  for (const transpose of [false, true]) {
    const w = transpose ? sheet.h : sheet.w;
    const h = transpose ? sheet.w : sheet.h;
    const across = count(w, width);
    const rotated = count(w, height);
    for (let rows = count(h, height); rows >= 0; rows--) {
      const remaining = h - rows * (height + gap);
      const turnedRows = count(remaining, width);
      if (across * rows + rotated * turnedRows <= boxes.length) continue;
      const next: Box[] = [];
      for (let row = 0; row < rows + turnedRows; row++) {
        const turn = row >= rows;
        const cw = turn ? height : width;
        const ch = turn ? width : height;
        const y = Math.min(row, rows) * (height + gap) + Math.max(0, row - rows) * (width + gap);
        for (let col = 0; col < (turn ? rotated : across); col++) {
          const x = col * (cw + gap);
          next.push(transpose ? { x:y, y:x, w:ch, h:cw } : { x, y, w:cw, h:ch });
        }
      }
      boxes = next;
    }
  }
  if (!boxes.length) return;
  const sheets = Math.ceil(run / boxes.length);
  return { boxes, sheets, last: run - (sheets - 1) * boxes.length };
}

export function printMm(value: string) {
  if (!/^\d{1,2}([,.]\d)?$/.test(value.trim())) return NaN;
  return Math.round(Number(value.replace(',', '.')) * 10);
}
