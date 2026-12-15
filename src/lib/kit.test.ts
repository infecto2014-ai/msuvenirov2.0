import { quickTotal } from './quick-total';
import { expect, test } from 'vitest';
import { applyGarmentPreset } from '@/components/garment/garment-prints';
import { objectSelection, objectUrlPreset } from '@/components/objects/object-model';
import { findProduct } from '@/data/pricing';
import { examples, kitEstimate, kitHash, parseKit, suggestions } from './kit';
import { companion, picks, pickLink, pickRow, priceBreaks } from './merch-picks';
import { fromPreset, tshirtOrder } from './tshirt-order';
import { textileUrlPreset } from './textile-url';

test.each(picks)('$label — цена, тираж и настройки сохраняются при переходе из быстрого расчёта', p => {
  const product = findProduct(p.cat, p.product)!;
  const steps = priceBreaks(p);
  expect(pickRow(p, product.qty.max + 1)).toBeUndefined();
  for (let n = 1; n <= product.qty.max; n++) {
    const row = pickRow(p, n);
    if (n < product.qty.min) { expect(row).toBeUndefined(); continue; }
    expect(row?.qty).toBe(n);
    const step = steps.filter(x => x.qty <= n).pop()!;
    expect(quickTotal(step.unit, n)).toBe(row!.total);
    const url = new URL(pickLink(p, n), 'https://example.test');
    const preset = textileUrlPreset(url.search);
    if (p.product === 'tshirt-unisex') {
      expect(tshirtOrder(fromPreset(preset!)).item).toEqual(row);
    } else {
      const selection = p.cat === 'textile' ? applyGarmentPreset(p.product as 'hoodie' | 'shopper', product, preset!) :
        objectSelection(product, objectUrlPreset(url.search, p.cat, [product])!);
      expect(selection).toEqual(row!.calc!.sel);
      expect(product.quote(selection)).toMatchObject({ total: row!.total, unit: row!.unitPrice });
    }
  }
});

test('выборочное применение параметров витрины не допускает подмену товара и тиража', () => {
  expect(textileUrlPreset('?calc=textile:hoodie&qty=-1&color=red')).toMatchObject({ qty: 1, options: {} });
  expect(textileUrlPreset('?calc=textile:other&qty=1')).toBeUndefined();
  expect(textileUrlPreset('?calc=mugs:hoodie&qty=1')).toBeUndefined();
  expect(pickRow(picks.find(p => p.key === 'own')!, 1)?.unitPrice).toBe(690);
});

test.each(examples)('$title — набор сохраняет количество, цены и ссылку', ({keys}) => {
  for (const qty of [2, 4, 5, 9, 10, 19, 20, 49, 50]) {
    const kit = kitEstimate(qty, keys);
    expect(kit.valid).toBe(true);
    expect(kit.rows.length).toBe(keys.length);
    expect(kit.total).toBe(kit.unit * qty);
    expect(parseKit(kitHash(qty, keys))).toEqual({ qty, keys });
  }
});
test('пустой, частичный, дублирующийся и недоступный набор не сохраняется', () => {
  for (const hash of ['#kit=1.pin.mug','#kit=0.mug','#kit=51.bag','#kit=2.mug.mug','#kit=1.own','#kit=2.unknown','#kit=1.5.mug','#misc']) {
    expect(parseKit(hash)).toBeUndefined();
  }
  for (const keys of [[], ['pin', 'bag'], ['other'], ['bag', 'bag']]) {
    expect(kitEstimate(1, keys)).toMatchObject({ valid: false, total: 0 });
  }
});
test('дополнение к заказу сохраняет тираж, исключает повтор и индивидуальный расчёт', () => {
  const mug = pickRow(picks.find(p => p.key === 'mug')!, 12)!;
  const bag = companion([mug])!.row;
  expect(bag).toMatchObject({ qty: 12, calc: { product: 'shopper' } });
  expect(companion([bag])?.row).toEqual(mug);
  expect(companion([mug,bag])).toBeUndefined();
  expect(companion([{ ...mug, qty: 51 }])).toBeUndefined();
  expect(companion([{ ...mug, note: 'Запрос' }])).toBeUndefined();
});
test('подсказки не превышают бюджет и используют точный тираж', () => {
  for (const qty of [1, 2, 5, 10, 20, 50]) {
    for (const budget of [0, 100, 350, 850, 1500, 3000, 9000]) {
      const options = suggestions(qty, budget, ['mug']);
      expect(new Set(options.map(o => o.name)).size).toBe(options.length);
      expect(options.length).toBeLessThanOrEqual(3);
      if (budget >= 1500) expect(options.length).toBeGreaterThan(0);
      for (const option of options) {
        expect(option.unit).toBeLessThanOrEqual(budget);
        expect(kitEstimate(qty, option.keys)).toMatchObject({ valid:true, unit:option.unit, total:option.unit * qty });
      }
    }
  }
});
