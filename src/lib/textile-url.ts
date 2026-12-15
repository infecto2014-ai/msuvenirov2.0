import { GARMENT_MAX } from '@/data/pricing';
import type { CalcApplyDetail } from './calc-preset';

// Only presets offered on the storefront. Cart edits and editor state take precedence.
export function textileUrlPreset(search: string): CalcApplyDetail | undefined {
  const params = new URLSearchParams(search);
  const [cat, product, rest] = params.get('calc')?.split(':') ?? [];
  if (cat !== 'textile' || rest !== undefined || !['tshirt-unisex', 'hoodie', 'shopper'].includes(product)) return;
  const raw = params.get('qty') ?? '';
  const qty = /^[1-9]\d*$/.test(raw) && Number(raw) <= GARMENT_MAX ? Number(raw) : 1;
  const options: CalcApplyDetail['options'] = {};
  if (product === 'tshirt-unisex') {
    options.blank = params.get('blank') === 'own' ? 'own' : 'ours';
    options.print1 = 'a6';
  } else {
    if (product === 'hoodie' && params.get('color') === 'black') options.color = 'black';
    if (product === 'shopper' && params.get('color') === 'natural') options.color = 'natural';
  }
  return { product, options, qty };
}
