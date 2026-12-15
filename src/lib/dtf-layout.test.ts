import { expect, test } from 'vitest';
import { layout, printMm, sheet } from './dtf-layout';

test('рабочее поле, поворот листа, остаток и зазор', () => {
  expect(layout(280, 380, 5, 1)?.boxes.length).toBe(1);
  expect(layout(380, 280, 5, 3)?.sheets).toBe(3);
  expect(layout(281, 281, 5, 1)).toBeUndefined();
  const labels = layout(50, 50, 5, 65)!;
  expect(labels.boxes).toHaveLength(35);
  expect(labels.sheets).toBe(2);
  expect(labels.last).toBe(30);
  // A 10 cm column holds two portraits next to a 15 cm column with three landscapes.
  const mixed = layout(100, 150, 5, 8)!;
  expect(mixed.boxes.filter(box => box.w === 100)).toHaveLength(2);
  expect(mixed.boxes.filter(box => box.w === 150)).toHaveLength(3);
  expect(mixed.last).toBe(3);
  expect(layout(140, 190, 0, 4)?.sheets).toBe(1);
  expect(layout(140, 190, 1, 4)!.sheets).toBeGreaterThan(1);
});

test('прямоугольники не выходят за поле и не перекрываются', () => {
  for (const w of [11, 50, 77, 100, 141, 229, 380]) for (const h of [32, 90, 144, 280]) {
    for (const gap of [0,5,12]) {
      const result = layout(w,h,gap,247)!;
      const expected = Math.max(
        Math.floor((sheet.w+gap)/(w+gap)) * Math.floor((sheet.h+gap)/(h+gap)),
        Math.floor((sheet.w+gap)/(h+gap)) * Math.floor((sheet.h+gap)/(w+gap)));
      expect(result.boxes.length).toBeGreaterThanOrEqual(expected);
      expect(result.last + (result.sheets-1)*result.boxes.length).toBe(247);
      expect(result.boxes.every((b,i) => b.x >= 0 && b.y >= 0 && b.x+b.w <= sheet.w && b.y+b.h <= sheet.h &&
        b.w*b.h===w*h && result.boxes.slice(i+1).every(a =>
          b.x+b.w+gap <= a.x || b.y+b.h+gap <= a.y || a.x+a.w+gap <= b.x || a.y+a.h+gap <= b.y
        ))).toBe(true);
    }
  }
});
test('дробные сантиметры, неверные и слишком большие значения', () => {
  expect(printMm(' 12,5 ')).toBe(125);
  expect(printMm('1.2')).toBe(12);
  for (const bad of ['1.55','0,001','3e2','-2','']) expect(printMm(bad)).toBeNaN();
  for (const bad of [NaN,0,-1,100001,1.5,Infinity]) expect(layout(50,50,5,bad)).toBeUndefined();
  expect(layout(9,50,5,1)).toBeUndefined();
  expect(layout(10,10,-1,1)).toBeUndefined();
});
