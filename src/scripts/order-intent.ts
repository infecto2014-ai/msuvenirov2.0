import type { ClientDirective } from 'astro';

// Server-render the form as usual. On editorial pages wait to load the cart, editor and
// pricing modules until the customer approaches an order control. Keep the very first click.
const orderIntent: ClientDirective = (load, _, island) => {
  const events = new AbortController();
  const options = { signal: events.signal };
  const button = (e: Event) => e.target instanceof Element
    ? e.target.closest<HTMLElement>('[data-order]:not([data-cart-link])') : null;
  let started = false;
  let pending: HTMLElement | null | undefined;
  const notice = island.parentElement?.querySelector<HTMLElement>('[data-order-loading]');
  const start = async () => {
    if (started) return;
    started = true;
    try {
      const hydrate = await load();
      await hydrate();
    } catch {
      events.abort();
      if (notice && pending !== undefined) {
        notice.hidden = false;
        notice.textContent = 'Не удалось открыть форму. Обновите страницу или позвоните в мастерскую.';
      }
    }
  };
  const request = (target: HTMLElement | null) => {
    pending = target;
    if (notice) notice.hidden = false;
    void start();
  };
  window.addEventListener('order:ready', () => {
    events.abort();
    if (notice) notice.hidden = true;
    if (pending !== undefined) window.dispatchEvent(new CustomEvent('order:open', { detail: { opener: pending } }));
  }, options);
  for (const event of ['pointerover', 'focusin']) {
    document.addEventListener(event, e => { if (button(e)) void start(); }, options);
  }
  document.addEventListener('click', e => {
    const target = button(e);
    if (!target) return;
    e.preventDefault();
    request(target);
  }, options);
  window.addEventListener('order:open', () => request(null), options);
  if (location.hash === '#zakaz') void start();
};
export default orderIntent;
