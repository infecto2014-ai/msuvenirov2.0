// The static build adds these sizes. Dev serves the original from public/.
export function priceSrcset(src: string) {
  if (!import.meta.env.PROD) return;
  const offset = src.lastIndexOf('/') + 1;
  return [160, 320].map(w => src.slice(0, offset) + w + '/' + src.slice(offset) + ' ' + w + 'w')
    .concat(src + ' 540w').join(', ');
}
