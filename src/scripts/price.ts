import { matchesPriceSearch, priceSearchIndex, priceSearchTerms } from '@/lib/price-search';

const root = document.querySelector<HTMLElement>('.prices')!;
const menu = root.querySelector<HTMLDetailsElement>('.price-menu')!;
const filters = root.querySelector<HTMLElement>('.price-filters')!;
const search = filters.querySelector<HTMLInputElement>('[type=search]')!;
const clear = filters.querySelector<HTMLButtonElement>('.price-clear')!;
const quantity = filters.querySelector<HTMLInputElement>('[type=number]')!;
const status = root.querySelector<HTMLElement>('.price-status')!;
const results = root.querySelector<HTMLDetailsElement>('.price-results')!;
const empty = root.querySelector<HTMLElement>('.price-empty')!;
const toolbar = root.querySelector<HTMLElement>('.price-tools')!;
const list = root.querySelector<HTMLElement>('.price-content')!;
const entries = Array.from(root.querySelectorAll<HTMLElement>('.price-list section'), section => {
  const title = section.querySelector('h2')!.textContent ?? '';
  const more = section.querySelector<HTMLDetailsElement>('.price-more');
  const index = root.querySelector<HTMLAnchorElement>('.price-index a[href="#' + section.id + '"]')!;
  const result = results.querySelector<HTMLAnchorElement>('a[href="#' + section.id + '"]')!;
  const fields = Array.from(section.querySelectorAll('h3, tbody th, .price-note'));
  const primaryText = [title, section.dataset.tags, ...fields
    .filter(field => !more?.contains(field)).map(field => field.textContent)].join(' ');
  const primary = priceSearchIndex(primaryText);
  return {
    section, index, result, more, primary,
    full: more ? priceSearchIndex([primaryText, more.querySelector('summary')?.textContent,
      ...fields.filter(field => more.contains(field)).map(field => field.textContent)].join(' ')) : primary,
  };
});
let isSearching = false;

function filter(keepToolbarInView = false) {
  const terms = priceSearchTerms(search.value);
  isSearching = terms.length > 0;
  clear.hidden = !search.value;
  for (const { section, index, result, primary, full, more } of entries) {
    const visible = matchesPriceSearch(terms, full);
    section.hidden = index.hidden = result.hidden = !visible;
    if (more && isSearching) {
      more.dataset.filtered ??= more.open ? 'open' : 'closed';
      more.open = visible && (more.dataset.filtered === 'open' || !matchesPriceSearch(terms, primary));
    } else if (more?.hasAttribute('data-filtered')) {
      more.open = more.dataset.filtered === 'open';
      delete more.dataset.filtered;
    }
  }
  for (const group of root.querySelectorAll<HTMLElement>('.price-index div')) {
    group.hidden = !group.querySelector('a:not([hidden])');
  }
  updateStatus();
  if (keepToolbarInView && toolbar.getBoundingClientRect().top <= 0) toolbar.scrollIntoView({ behavior: 'instant' });
}

function updateStatus() {
  const visible = entries.filter(entry => !entry.section.hidden);
  list.hidden = !visible.length;
  empty.hidden = visible.length > 0;
  results.hidden = !isSearching || !visible.length;
  if (results.hidden) results.open = false;
  if (!visible.length) {
    status.textContent = 'Ничего не нашли.';
    return;
  }
  const messages = isSearching ? ['Найдено разделов — ' + visible.length] : [];
  if (!quantity.validity.valid) {
    messages.push('Укажите тираж целым числом от 1.');
  } else if (quantity.value && visible.length === 1) {
    const section = visible[0].section;
    if (section.querySelector('th[data-min], tr[data-run]') && !section.querySelector('.price-match')) {
      messages.push('Такого тиража в таблице нет. Уточните стоимость в мастерской.');
    }
  }
  status.textContent = messages.join(' · ');
}

function highlight() {
  const qty = quantity.valueAsNumber;
  const matches: HTMLTableCellElement[] = [];
  for (const cell of root.querySelectorAll('.price-match')) cell.classList.remove('price-match');
  if (Number.isInteger(qty)) {
    for (const cell of root.querySelectorAll<HTMLTableCellElement>('th[data-min]')) {
      if (qty < Number(cell.dataset.min) || qty > Number(cell.dataset.max)) continue;
      const table = cell.closest('table')!;
      for (const row of table.rows) row.cells[cell.cellIndex].classList.add('price-match');
      matches.push(cell);
    }
    for (const row of root.querySelectorAll<HTMLTableRowElement>('tr[data-run]')) {
      if (qty === Number(row.dataset.run)) for (const cell of row.cells) cell.classList.add('price-match');
    }
  }
  updateStatus();
  scrollToMatches(matches);
}

function scrollToMatches(matches: HTMLTableCellElement[]) {
  for (const column of matches) {
    const table = column.closest('table')!;
    const scroller = table.parentElement!;
    if (scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = column.offsetLeft - table.rows[0].cells[0].offsetWidth;
    }
  }
}

filters.hidden = false;
function updateSearch() {
  filter(true);
  scrollToMatches(Array.from(root.querySelectorAll('thead .price-match')));
}
function clearSearch() {
  search.value = '';
  updateSearch();
  search.focus({ preventScroll: true });
}
search.addEventListener('input', updateSearch);
clear.addEventListener('click', clearSearch);
search.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape' && search.value) {
    event.preventDefault();
    clearSearch();
  }
  if (event.key === 'Enter' && isSearching) {
    event.preventDefault();
    entries.find(entry => !entry.section.hidden)?.result.click();
  }
});
results.addEventListener('click', event => {
  const entry = entries.find(({ result }) => result === (event.target as Element).closest('a'));
  if (!entry || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  results.open = false;
  entry.section.focus({ preventScroll: true });
});
results.addEventListener('keydown', event => {
  if (event.key === 'Escape' && results.open) {
    event.preventDefault();
    results.open = false;
    results.querySelector('summary')!.focus();
  }
});
quantity.addEventListener('input', highlight);
root.querySelectorAll('details.price-more').forEach(details => details.addEventListener('toggle', () => {
  scrollToMatches(Array.from(details.querySelectorAll('thead .price-match')));
}));
menu.addEventListener('click', event => {
  if ((event.target as Element).closest('a')) {
    menu.open = false;
    search.value = '';
    filter();
    highlight();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target as Node)) menu.open = false;
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu.open = false;
    menu.querySelector('summary')!.focus();
  }
});
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.hidden && list.contains(target)) {
    search.value = '';
    filter();
    target.scrollIntoView();
  }
});
if (search.value) filter();
if (quantity.value) highlight();
