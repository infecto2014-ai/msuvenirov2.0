import { useEffect, useRef, useState } from 'preact/hooks';
import { layout, printMm, sheet } from '@/lib/dtf-layout';
import { defaultSelection, rub, type Product } from '@/data/pricing';
import './SheetPlanner.css';

export default function SheetPlanner({ product, apply }: { product: Product; apply: (qty: number) => void }) {
  const [values, setValues] = useState(['5', '5', '100', '5']);
  const [opened, setOpened] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const direct = () => {
      if (location.hash === '#raskladka' && panel.current) panel.current.open = true;
    };
    direct();
    window.addEventListener('hashchange', direct);
    return () => window.removeEventListener('hashchange', direct);
  }, []);
  const [width, height, copies, spacing] = values;
  const w = printMm(width);
  const h = printMm(height);
  const run = /^\d+$/.test(copies) ? Number(copies) : NaN;
  const gap = /^\d+$/.test(spacing) ? Number(spacing) : NaN;
  const result = layout(w, h, gap, run);
  const quote = result && result.sheets <= product.qty.max ?
    product.quote({ ...defaultSelection(product), qty:result.sheets }) : undefined;
  const error = !(w >= 10 && h >= 10 && w <= sheet.h && h <= sheet.h) ? 'Укажите стороны от 1 до 38 см с точностью до 0,1 см.' :
    !(run >= 1 && run <= 100000) ? 'Введите целое число принтов от 1 до 100 000.' :
    !(gap >= 0 && gap <= 30) ? 'Зазор должен быть от 0 до 30 мм, целым числом.' :
    'Принт не помещается на поле 28 × 38 см. Уменьшите одну сторону до 28 см.';
  const capacity = result?.boxes.length ?? 0;
  return <details ref={panel} class="sheet-plan" id="raskladka" onToggle={e => setOpened(e.currentTarget.open)}>
    <summary>Сколько листов понадобится для моих принтов?</summary>
    {opened && <div class="sheet-inside">
      <div class="sheet-body">
        <p>Укажите размер одного рисунка и сколько копий нужно. Зазор между принтами можно изменить.</p>
        <div class="sheet-fields">
          {['Ширина, см', 'Высота, см', 'Принтов, шт.', 'Зазор, мм'].map((title,i) =>
            <label key={title}>{title}
              <input value={values[i]} inputMode={i<2?'decimal':'numeric'} maxLength={i===2?6:5} aria-describedby="sheet-result"
                onInput={e => setValues(values.map((v,k) => i===k ? e.currentTarget.value : v))} />
            </label>)}
        </div>
        <div id="sheet-result" role="status" aria-atomic="true">
          {result ? <>
            <strong>Листов — {result.sheets.toLocaleString('ru-RU')} · {quote ? rub(quote.total) : 'цена по запросу'}</strong>
            <p>На одном листе помещается {capacity} шт. На последнем будет {result.last} шт.
              {quote && <> В среднем {rub(quote.total / run)} за принт без переноса на ткань.</>}</p>
          </> : <p>{error}</p>}
        </div>
        {result && <button type="button" onClick={() => {
          if (panel.current) panel.current.open = false;
          apply(result.sheets);
        }}>Использовать в расчёте · {result.sheets} л. ↓</button>}
        <small>Это пример для одинаковых прямоугольников с поворотом на 90°. В калькулятор попадёт число листов. Приложите макет и укажите размеры в заявке, чтобы мы проверили раскладку.</small>
      </div>
      {result && <figure>
        <svg viewBox={'0 0 ' + sheet.w + ' ' + sheet.h} role="img" aria-label={'Пример раскладки на одном листе, до ' + capacity + ' шт.'}>
          {result.boxes.map(({x,y,w,h},i) =>
            <rect x={x+.5} y={y+.5} width={w-1} height={h-1} fill={i < Math.min(capacity, run) ? 'var(--merch-lime)' : '#deded8'} stroke="#101010" stroke-width="1" />)}
        </svg>
        <figcaption>Первый лист · 28 × 38 см</figcaption>
      </figure>}
    </div>}
  </details>;
}
