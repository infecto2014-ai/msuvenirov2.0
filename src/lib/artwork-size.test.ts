import { test, expect } from 'vitest';
import { inspectSize, printWidth, requiredPixels } from './artwork-size';

test('порог 300 dpi и пропорции без обрезки', () => {
  expect(requiredPixels(21)).toBe(2481);
  expect(inspectSize(2480, 1240, 21)).toMatchObject({ enough:false, height:10.5, dpi:299 });
  expect(inspectSize(2481, 1200, 21)?.enough).toBe(true);
  expect(inspectSize(3000, 1500, 25.4)).toMatchObject({ enough:true, height:12.7, dpi:300, maxWidth:25.4, maxHeight:12.7 });
  expect(inspectSize(100, 300, 10)?.height).toBe(30);
});
test('ширина с запятой и проверка границ', () => {
  expect(printWidth(' 10,5 ')).toBe(10.5);
  expect(printWidth('0.1')).toBe(.1);
  expect(printWidth('100')).toBe(100);
  for (const raw of ['','0','-1','1e2','NaN','101','15 см']) expect(printWidth(raw)).toBeUndefined();
  for (const value of [0,-1,Infinity,NaN]) {
    expect(inspectSize(100, 200, value)).toBeUndefined();
    expect(inspectSize(0, value, 4)).toBeUndefined();
  }
});
