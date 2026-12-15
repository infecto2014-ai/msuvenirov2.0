import { useState } from 'preact/hooks';
import { FREE_CITY_DELIVERY_ABOVE, rub } from '@/data/pricing';
import { site } from '@/data/site';
import { companion } from '@/lib/merch-picks';
import { priceSrcset } from '@/lib/price-image';
import { appendCalculation, clearEstimate, estimateAmount, estimateTotal, flyerRunError, openOrder, shopperRunError, type EstimateItem } from '@/lib/estimate';
import { pluralLines } from '@/lib/estimate-count';
import { encodeEstimate } from '@/lib/shared-estimate';
import { CartLines } from './CalculatorEstimate';
import EstimateTools from './EstimateTools';
import CartThumbnail from './CartThumbnail';
import CalculatorFiles from './CalculatorFiles';
import './CalculatorFiles.css';
import './Cart.css';

export default function Cart({ items, onSaved }: { items: EstimateItem[]; onSaved: () => void }) {
  const [confirm, setConfirm] = useState<EstimateItem[]>();
  const [error, setError] = useState('');
  const invalid = items.some(item => flyerRunError(item) || shopperRunError(item));
  const pending = items.filter(item => item.note).length;
  const code = encodeEstimate(items);
  const [added, setAdded] = useState('');
  const extra = !invalid && companion(items);
  const exact = !invalid && !pending && items.every(i => !i.from);
  const total = estimateTotal(items);
  function addExtra() {
    if (!extra) return;
    try {
      appendCalculation([extra.row], 'companion');
      setError('');
      setAdded(extra.pick.product);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить позицию.');
    }
  }

  function clear() {
    if (!confirm) return;
    try {
      clearEstimate(confirm, true);
      setConfirm(undefined);
      setError('');
      document.querySelector<HTMLElement>('.et-page h1')?.focus();
    } catch {
      setError('Не удалось очистить корзину. Проверьте свободное место в браузере.');
    }
  }

  if (!items.length) return <>
    <div class="cart-empty">
      <svg viewBox="0 0 48 48" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true">
        <path d="M7 16h34l2 27H5z" fill="var(--merch-lime)" /><path d="M16 22v-9a8 8 0 0 1 16 0v9" />
      </svg>
      <h2>В корзине пока пусто</h2>
      <p>Выберите изделие, настройте печать и нажмите «В корзину».</p>
      <a class="cart-cta" href="/#print-series">Перейти в каталог <span aria-hidden="true">↗</span></a>
      <a class="cart-more" href="/nabory">Подобрать набор по бюджету ↗</a>
    </div>
    <div class="cart-files cart-files-empty"><CalculatorFiles /></div>
  </>;

  return <div class="cart-layout">
    <div class="cart-content">
      <div class="order-print-head">
        <h2>Предварительный расчёт</h2>
        <p>{site.name} · {site.address.city} · {site.phone} · {site.email}</p>
      </div>
      <div class="cart-toolbar">
        <b>{items.length} {pluralLines(items.length)}</b>
        {confirm !== items && <button type="button" onClick={() => setConfirm(items)}>Очистить корзину</button>}
      </div>
      {confirm === items && <div class="cart-confirm" role="group" aria-label="Очистить корзину">
        <span>Удалить все позиции{items.some(i => i.design) && ' и их макеты из конструктора'}? Отдельно прикреплённые файлы останутся.</span>
        <button type="button" onClick={() => setConfirm(undefined)}>Отмена</button>
        <button type="button" onClick={clear}>Удалить всё</button>
      </div>}
      {error && <p role="alert">{error}</p>}
      <div class="calc-estimate cart-lines">
        <CartLines items={items} Thumbnail={CartThumbnail} />
      </div>
      <a class="cart-more" href="/#print-series"><span aria-hidden="true">＋</span> Добавить ещё изделие</a>
      {extra && <div class="cart-extra">
        <img src={extra.pick.photo} srcSet={priceSrcset(extra.pick.photo)} sizes="90px" width="90" height="90" loading="lazy" alt="" />
        <div>
          <strong>{extra.pick.label} с печатью</strong>
          <span>{extra.pick.details}. {extra.row.qty} × {rub(extra.row.unitPrice)}</span>
          <button type="button" onClick={addExtra}>Добавить за {rub(extra.row.total)}</button>
        </div>
      </div>}
      <div role="status">{added && items.length === 2 && items.some(i => i.calc?.product === added) ? 'Добавили в корзину. Итоговая сумма обновлена.' : ''}</div>
    </div>
    <aside class="cart-side" aria-label="Итого по заказу">
      <div class="cart-checkout">
        <div class="cart-amount" aria-live="polite">
          <span>{pending && pending < items.length ? 'Итого по рассчитанным позициям' : 'Итого'}</span>
          <strong>{estimateAmount(items, invalid)}</strong>
        </div>
        <p>{invalid ? 'Проверьте минимальный тираж перед отправкой заявки.' : pending
          ? 'Цену позиций по запросу и срок уточнит мастер.' : 'Мастер подтвердит стоимость и срок перед печатью.'}</p>
        {exact && total > 0 && <div class="cart-delivery">{total > FREE_CITY_DELIVERY_ABOVE ?
          'По Калининграду доставим бесплатно.' :
          'Доставка по Калининграду бесплатна при заказе дороже ' + rub(FREE_CITY_DELIVERY_ABOVE) + '.'}</div>}
        <button type="button" class="cart-cta" onClick={() => openOrder({ estimate: true })}>
          Оформить заявку <span aria-hidden="true">↗</span>
        </button>
      </div>
      <details class="et-toggle">
        <summary>Сохранить или поделиться</summary>
        <EstimateTools key={code ?? ''} code={code} preview onSaved={onSaved} />
      </details>
    </aside>
    <div class="cart-files"><CalculatorFiles /></div>
  </div>;
}
