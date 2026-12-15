import { useEffect, useState } from 'preact/hooks';
import { site } from '@/data/site';
import { priceSrcset } from '@/lib/price-image';
import { rub } from '@/data/pricing';
import { appendCalculation } from '@/lib/estimate';
import { maxRun } from '@/lib/merch-picks';
import { examples, initialKit, kitEstimate, kitHash, parseKit, suggestions } from '@/lib/kit';

export default function KitBuilder() {
  const [count, setCount] = useState(String(initialKit.qty));
  const [limit, setLimit] = useState('');
  const [keys, setKeys] = useState(initialKit.keys);
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const qty = Number(count);
  const budget = Number(limit);
  const goodCount = /^\d+$/.test(count) && qty > 0 && qty <= maxRun;
  const goodLimit = !limit || (/^\d+$/.test(limit) && budget > 0 && budget <= 9999999);
  const { available, rows, valid, unit, total } = kitEstimate(goodCount ? qty : 0, keys);
  const alternatives = goodCount && goodLimit ? suggestions(qty, budget, keys) : [];
  const difference = budget - unit;
  const selected = available.filter(x => keys.includes(x.p.key));
  const problems = selected.filter(x => !x.row);
  const current = examples.find(ex => ex.keys.length === keys.length && ex.keys.every(k => keys.includes(k)));
  const reset = () => { setMessage(''); setLink(''); };
  function choose(next: string[]) { reset(); setKeys(next); }

  useEffect(() => {
    const restore = () => {
      setSaving(false);
      if (!location.hash.startsWith('#kit=')) return;
      const kit = parseKit(location.hash);
      if (!kit) { setMessage('Не удалось открыть состав по ссылке. Выберите изделия заново.'); return; }
      setCount(String(kit.qty));
      choose(kit.keys);
    };
    restore();
    setReady(true);
    const sample = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest<HTMLAnchorElement>('[data-kit-sample]');
      if (!link || !parseKit(link.hash)) return;
      event.preventDefault();
      history.replaceState(history.state, '', link.hash);
      restore();
      document.querySelector<HTMLInputElement>('.kb-form input')?.focus();
      document.querySelector('.kits')?.scrollIntoView();
    };
    document.addEventListener('click', sample);
    window.addEventListener('hashchange', restore);
    const back = () => setSaving(false);
    window.addEventListener('pageshow', back);
    return () => {
      document.removeEventListener('click', sample);
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('pageshow', back);
    };
  }, []);

  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.hash = kitHash(qty, keys);
    try {
      await navigator.clipboard.writeText(url.href);
      setMessage('Ссылка скопирована. В ней только состав и тираж.');
    } catch { setLink(url.href); setMessage('Скопируйте ссылку на состав и тираж.'); }
  }

  function add() {
    if (!ready || !valid || saving) return;
    try {
      setSaving(true);
      appendCalculation(rows, 'kit');
      location.assign('/smeta');
    } catch (e) {
      setSaving(false);
      setMessage(e instanceof Error ? e.message : 'Не удалось обновить корзину.');
    }
  }

  return <div class="kb" data-merch-calculator>
    <div class="kb-main">
      <div class="kb-form">
        <label>Сколько человек?
          <input type="text" inputMode="numeric" maxLength={5} value={count} disabled={!ready}
            aria-invalid={!goodCount} aria-describedby="kb-count" onInput={e => { reset(); setCount(e.currentTarget.value); }} />
        </label>
        <label>На человека, ₽
          <input type="text" inputMode="numeric" maxLength={7} placeholder="Без лимита" value={limit} disabled={!ready}
            aria-invalid={!goodLimit} aria-describedby="kb-count" onInput={e => { reset(); setLimit(e.currentTarget.value); }} />
        </label>
      </div>
      <p class="kb-note" id="kb-count" role="status">
        {!goodCount ? <>Укажите от 1 до {maxRun} человек. <a href="#custom-kit">Другой тираж ↗</a></> :
          !goodLimit ? 'Введите сумму в целых рублях или очистите поле.' :
          <>По одному экземпляру каждого изделия на человека. <a href="#custom-kit">Больше {maxRun} человек?</a></>}
      </p>
      {goodCount && goodLimit && budget > 0 && <div class="kb-matches">
        <h3>До {rub(budget)} на человека</h3>
        {valid && <p class={difference >= 0 ? 'kb-good' : 'kb-over'} role="status">
          Выбрано на {rub(unit)} {difference >= 0 ? '· в пределах бюджета' : '· выше на ' + rub(-difference)}
        </p>}
        {alternatives.length ? alternatives.map(alt => <button type="button" onClick={() => choose(alt.keys)}>
          <span>{alt.name}</span><b>{rub(alt.unit)} ↗</b></button>) :
          <p>Других вариантов в этой подборке нет. <a href="#custom-kit">Обсудить с мастерской</a></p>}
      </div>}
      <div class="kb-ideas" role="group" aria-label="Готовые сочетания">
        {examples.map(ex => <button type="button" disabled={!ready || !goodCount || !kitEstimate(qty, ex.keys).valid}
          aria-pressed={current === ex} onClick={() => choose(ex.keys)}>{ex.title}</button>)}
      </div>
      <div class="kb-list" role="group" aria-label="Состав одного набора">
        {available.map(({p,row}) => {
          const checked = keys.includes(p.key);
          return <button type="button" class="kb-item" key={p.key} aria-pressed={checked}
            disabled={!ready || (!row && !checked)}
            onClick={() => choose(checked ? keys.filter(k => k !== p.key) : [...keys, p.key])}>
            <img src={p.photo} srcSet={priceSrcset(p.photo)} sizes="(max-width:52rem) 45vw, (max-width:70rem) 27vw, (min-width:100rem) 18rem, 18vw" width="540" height="540" alt="" decoding="async" />
            <span class="kb-flag" aria-hidden="true">{checked ? '✓' : '+'}</span>
            <span class="kb-item-text"><b>{p.label}</b><small>{p.details}</small>
              <strong>{row ? rub(row.unitPrice) : goodCount ? 'От 2 шт.' : '—'}</strong>
            </span>
          </button>;
        })}
      </div>
      {ready && <a class="kb-jump" href="#kit-check">{valid ? 'К расчёту · ' + rub(total) : 'Проверить набор'} ↓</a>}
    </div>
    <aside class="kb-receipt" aria-labelledby="kit-check">
      <h2 id="kit-check">В вашем наборе</h2>
      <div aria-live="polite" aria-atomic="true">
        {goodCount && selected.map(({p,row}) => <div class="kb-line" key={p.key}>
          <span>{p.label}</span><b>{row ? rub(row.unitPrice) : 'от 2 шт.'}</b>
          <button type="button" onClick={() => choose(keys.filter(k => k !== p.key))} disabled={!ready} aria-label={'Убрать из набора — ' + p.label}>×</button>
        </div>)}
        {!goodCount ? <p>Проверьте количество человек.</p> : !keys.length ? <p>Выберите хотя бы одно изделие.</p> :
          problems.length > 0 ? <p>Минимальный тираж значков — 2 шт. Уберите значок или увеличьте тираж.</p> :
          <div class="kb-amount">
            <span>{rub(unit)} на человека × {qty}</span>
            <strong>{rub(total)}</strong>
            {!!budget && goodLimit && <p class={difference >= 0 ? 'kb-good' : 'kb-over'}>{difference === 0 ? 'Ровно в бюджет' :
              (difference > 0 ? 'В запасе ' : 'Сверх бюджета ') + rub(Math.abs(difference)) + ' на человека'}</p>}
          </div>}
      </div>
      <button type="button" class="kb-buy" disabled={!ready || !valid || saving} onClick={add}>Добавить в корзину ↗</button>
      <button type="button" class="kb-copy" disabled={!ready || !valid} onClick={share}>Скопировать ссылку на набор</button>
      <button type="button" class="kb-pdf" disabled={!ready || !valid} onClick={() => window.print()}>
        {alternatives.length ? 'Печать набора и вариантов / PDF' : 'Печать набора / PDF'}
      </button>
      <div role="status">{message}</div>
      {link && <input readOnly aria-label="Ссылка на набор" value={link} onFocus={e => e.currentTarget.select()} />}
      <p class="kb-terms">Включены изделия и печать. Без упаковки и доставки. В корзине можно изменить каждую позицию и приложить макет.</p>

    </aside>
    {valid && <div class="kb-print">
      <div class="kb-print-title">Подарочные наборы с печатью</div>
      <p>{site.name} · {site.address.city} · {site.phone} · {site.email}</p>
      <h2>Выбранный набор · {qty} шт.</h2>
      {selected.map(({ p, row }) => <div class="kb-print-line">
        <div><b>{p.label}</b><br/>{p.details}</div>
        <span>{qty} × {rub(row!.unitPrice)}</span><b>{rub(row!.total)}</b>
      </div>)}
      <div class="kb-print-line"><b>Итого</b><span>{rub(unit)} за набор</span><b>{rub(total)}</b></div>
      {alternatives.length > 0 && <>
        <h2>Другие варианты на тот же тираж</h2>
        {alternatives.map(alt => <div class="kb-print-line">
          <div><b>{alt.name}</b>{available.filter(({p}) => alt.keys.includes(p.key)).map(({p}) =>
            <div>{p.label} · {p.details}</div>)}</div>
          <span>{rub(alt.unit)} за набор</span><b>{rub(kitEstimate(qty, alt.keys).total)}</b>
        </div>)}
      </>}
      <p>Предварительный расчёт по текущему прайсу. Включены изделия и печать. Упаковка и доставка не учтены. Стоимость и срок подтвердит мастер.</p>
    </div>}

  </div>;
}
