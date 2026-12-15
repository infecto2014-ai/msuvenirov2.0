import { findProduct, GARMENT_MAX, type Selection } from '@/data/pricing';
import { applyPreset } from './calc-preset';
import type { EstimateItem } from './estimate';
import { initialConfig, tshirtOrder } from './tshirt-order';

export const maxRun = GARMENT_MAX;
type Pick = {
  key: string; label: string; details: string; photo: string;
  cat: string; product: string; path: string; options: Selection['options'];
};
export const picks: Pick[] = [
  { key: 'shirt', label: 'Футболка', details: 'Белая взрослая, принт А6 на груди', photo: '/img/price/futbolki.webp',
    cat: 'textile', product: 'tshirt-unisex', path: '/pechat-na-futbolkah', options: { blank: 'ours', print1: 'a6', color: 'white' } },
  { key: 'mug', label: 'Кружка', details: 'Белая, 330 мл, без коробки', photo: '/img/price/kruzhki.webp',
    cat: 'mugs', product: 'mug', path: '/pechat-na-kruzhkah', options: { variant: 'white' } },
  { key: 'bag', label: 'Шоппер', details: 'Натуральный хлопок, принт А4 с одной стороны', photo: '/img/price/shoppery.webp',
    cat: 'textile', product: 'shopper', path: '/pechat-na-shopperah', options: { blank: 'ours', color: 'natural', print1: 'a4' } },
  { key: 'hoodie', label: 'Худи', details: 'Чёрное, принт А4 на груди', photo: '/img/price/hudi.webp',
    cat: 'textile', product: 'hoodie', path: '/pechat-na-hudi', options: { blank: 'ours', color: 'black', print1: 'a4' } },
  { key: 'own', label: 'Своя футболка', details: 'Только принт А6 на груди, надбавка учтена', photo: '/img/price/svoi.webp',
    cat: 'textile', product: 'tshirt-unisex', path: '/pechat-na-futbolkah', options: { blank: 'own', print1: 'a6' } },
  { key: 'pin', label: 'Значок', details: 'Закатной, 38 мм, на булавке', photo: '/img/price/znachki.webp',
    cat: 'badges', product: 'badge-roll', path: '/znachki', options: { variant: 'd38' } },
  { key: 'pad', label: 'Коврик для мыши', details: '20 × 24 см с печатью', photo: '/img/price/kovrik.webp',
    cat: 'gifts', product: 'mousepad', path: '/fotopodarki', options: {} },
  { key: 'puzzle', label: 'Пазл', details: 'Формат А5 с фото', photo: '/img/price/pazly.webp',
    cat: 'gifts', product: 'puzzle-a5', path: '/fotopodarki', options: {} },
  { key: 'ball', label: 'Ёлочный шар', details: '70 мм, двусторонняя вставка', photo: '/img/price/shary.webp',
    cat: 'gifts', product: 'ball', path: '/fotopodarki', options: {} },
];

export const kitPicks = picks.filter(p => p.key !== 'own');
export function pickMax(p: Pick) {
  const product = findProduct(p.cat, p.product);
  if (!product || product.id !== p.product) throw new Error('В прайсе нет ' + p.product);
  return product.qty.max;
}

export function pickRow(p: Pick, qty: number): Omit<EstimateItem, 'id'> | undefined {
  if (!Number.isSafeInteger(qty) || qty < 1 || qty > pickMax(p)) return;
  if (p.product === 'tshirt-unisex') {
    const { item } = tshirtOrder({ ...initialConfig, model: p.options.blank === 'own' ? 'own' : 'adult', qty });
    if (!item.note && item.qty === qty) return item;
    return;
  }
  const product = findProduct(p.cat, p.product);
  if (!product || product.id !== p.product) throw new Error('В прайсе нет ' + p.product);
  const sel = applyPreset(product, { options: p.options, qty });
  if (sel.qty !== qty) return;
  if (p.cat === 'textile') sel.options.place1 = 'front';
  const quote = product.quote(sel);
  if (quote.error || quote.from || !Number.isFinite(quote.total) || quote.total <= 0) return;
  return { title: product.name, details: p.details, qty, unitPrice: quote.unit, total: quote.total,
    calc: { cat: p.cat, product: product.id, sel } };
}

/** Only a single quoted line with a known recipient count makes a clear pairing. */
export function companion(items: Omit<EstimateItem, 'id'>[]) {
  if (items.length !== 1) return;
  const [item] = items;
  if (item.qty > maxRun || !item.calc || item.design || item.note || item.from || item.total <= 0) return;
  const key = item.calc.cat === 'mugs' ? 'bag' :
    ['textile', 'gifts'].includes(item.calc.cat) ? 'mug' : undefined;
  const pick = kitPicks.find(p => p.key === key);
  if (!pick) return;
  const row = pickRow(pick, item.qty);
  if (row) return { pick, row };
}

export function pickLink(p: Pick, qty: number) {
  const params = new URLSearchParams({ calc: p.cat + ':' + p.product, qty: String(qty) });
  for (const [key, value] of Object.entries(p.options)) if (typeof value === 'string') params.set(key, value);
  return p.path + '?' + params + (p.product === 'tshirt-unisex' ? '#tshirt-calc' : '#calc');
}

// Only the tier changes reach the homepage. No price engine or cart code in this island.
export function priceBreaks(p: Pick) {
  const steps: { qty: number; unit: number }[] = [];
  const max = pickMax(p);
  for (let qty = 1; qty <= max; qty++) {
    const row = pickRow(p, qty);
    if (!row) {
      if (steps.length) throw new Error('Пропущен тираж ' + p.key + ' ' + qty);
      continue;
    }
    if (steps.at(-1)?.unit !== row.unitPrice) steps.push({ qty, unit: row.unitPrice });
  }
  if (!steps.length) throw new Error('Нет цены ' + p.key);
  return steps;
}
