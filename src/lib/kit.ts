import { kitPicks, maxRun, pickRow } from './merch-picks';

export const examples = [
  { title: 'Для коллег', keys: ['mug', 'bag'] },
  { title: 'На мероприятие', keys: ['shirt', 'pin'] },
  { title: 'На Новый год', keys: ['ball', 'mug'] },
  { title: 'Для класса', keys: ['puzzle', 'pin'] },
];
export const initialKit = { qty: 10, keys: examples[0].keys };
export const kitHash = (qty: number, keys: string[]) => '#kit=' + [qty, ...keys].join('.');

export function parseKit(hash: string) {
  if (!hash.startsWith('#kit=') || hash.length > 100) return;
  const [raw, ...keys] = hash.slice(5).split('.');
  const qty = Number(raw);
  if (!/^[1-9]\d*$/.test(raw) || qty > maxRun || !keys.length || new Set(keys).size !== keys.length) return;
  if (keys.every(key => kitPicks.some(p => p.key === key && pickRow(p, qty)))) return { qty, keys };
}

export function kitEstimate(qty: number, keys: string[]) {
  const available = kitPicks.map(p => ({ p, row: qty <= maxRun ? pickRow(p, qty) : undefined }));
  const rows = available.flatMap(({ p, row }) => keys.includes(p.key) && row ? [row] : []);
  const valid = rows.length > 0 && rows.length === keys.length;
  const unit = valid ? rows.reduce((sum, row) => sum + row.unitPrice, 0) : 0;
  const total = valid ? rows.reduce((sum, row) => sum + row.total, 0) : 0;
  return { available, rows, valid, unit, total };
}

// Offer different combinations the customer can inspect. Never replace their selection silently.
export function suggestions(qty: number, budget: number, selected: string[]) {
  if (!Number.isSafeInteger(budget) || budget <= 0) return [];
  const eligible = kitEstimate(qty, []).available.flatMap(({ p, row }) =>
    row && row.unitPrice <= budget ? [{ key: p.key, cost: row.unitPrice, label: p.label }] : []);
  const candidates: { keys: string[]; unit: number; name: string; overlap: number }[] = [];
  function visit(index: number, items: typeof eligible, unit: number) {
    if (items.length) {
      const keys = items.map(i => i.key);
      const overlap = keys.filter(k => selected.includes(k)).length;
      if (overlap !== selected.length || keys.length !== selected.length)
        candidates.push({ keys, unit, name: items.map(i => i.label).join(' + '), overlap });
    }
    if (items.length === 3) return;
    for (let i = index; i < eligible.length; i++) {
      const cost = unit + eligible[i].cost;
      if (cost <= budget) visit(i + 1, [...items, eligible[i]], cost);
    }
  }
  visit(0, [], 0);
  // One inexpensive alternative, one close to the chosen set and one with more items.
  const bundles = candidates.filter(c => c.keys.length > 1);
  const pool = bundles.length ? bundles : candidates;
  const byPrice = [...pool].sort((a, b) => a.unit - b.unit);
  const nearest = pool.sort((a, b) => b.overlap - a.overlap || b.keys.length - a.keys.length || a.unit - b.unit);
  return [...new Set([byPrice[0], nearest[0], byPrice.at(-1), ...nearest])].filter(item => !!item).slice(0, 3).sort((a,b) => a.unit - b.unit);
}
