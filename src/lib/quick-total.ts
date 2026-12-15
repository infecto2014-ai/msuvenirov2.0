/** Round the full run, keeping fractional unit prices (e.g. badges). */
export function quickTotal(unit: number, qty: number) {
  return Math.round(unit * qty);
}
