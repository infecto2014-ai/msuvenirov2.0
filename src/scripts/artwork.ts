import { inspectSize, printWidth, requiredPixels, targetDpi } from '@/lib/artwork-size';
import { fileExtension, validateFiles } from '@/lib/order-files';

const root = document.querySelector<HTMLElement>('.art-tool')!;
const drop = root.querySelector<HTMLElement>('.art-drop')!;
const picker = drop.querySelector<HTMLInputElement>('input')!;
const clear = drop.querySelector<HTMLButtonElement>('.art-clear')!;
const preview = drop.querySelector<HTMLImageElement>('img')!;
const error = drop.querySelector<HTMLElement>('.art-error')!;
const width = root.querySelector<HTMLInputElement>('#art-width')!;
const result = root.querySelector<HTMLElement>('#art-result')!;
const formats = root.querySelectorAll<HTMLButtonElement>('[data-width]');
const cm = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
let objectUrl = '';
let dimensions: [number, number] | undefined;
function show(title: string, text: string, status = '') {
  const heading = document.createElement('strong');
  heading.textContent = title;
  const detail = document.createElement('span');
  detail.textContent = text;
  result.dataset.status = status;
  result.replaceChildren(heading, detail);
}
function refresh() {
  const size = printWidth(width.value);
  formats.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.width) === size)));
  width.setAttribute('aria-invalid', String(!size));
  if (!size) return show('Проверьте ширину', 'От 0,1 до 100 см. Можно указать один знак после запятой.');
  if (!dimensions) return show('От ' + requiredPixels(size) + ' пикселей', 'Такая ширина файла нужна для печати на ' + cm(size) + ' см при ' + targetDpi + ' dpi.');
  const info = inspectSize(...dimensions, size)!;
  const actual = 'При ширине ' + cm(size) + ' см высота составит ' + (info.height < .1 ? 'меньше 0,1' : cm(info.height)) + ' см. ';
  const advice = info.enough ? 'Пикселей достаточно для ' + targetDpi + ' dpi.' :
    info.maxWidth >= .1 ? 'Для ' + targetDpi + ' dpi уменьшите ширину до ' + cm(info.maxWidth) + ' см или выберите оригинал большего размера.' :
    'Для печати понадобится файл большего размера.';
  show((info.dpi || '< 1') + ' dpi', dimensions.join(' × ') + ' пикс. ' + actual + advice, info.enough ? 'ok' : 'low');
}
function reset() {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = '';
  dimensions = undefined;
  preview.hidden = clear.hidden = true;
  preview.removeAttribute('src');
  picker.value = '';
  drop.querySelector('label span')!.textContent = 'Выбрать файл';
  error.textContent = '';
  refresh();
}
async function inspect(files: FileList | null) {
  if (!files?.length) return;
  const file = files[0];
  const count = files.length;
  reset();
  if (count !== 1 || !['.png','.jpg','.jpeg','.webp'].includes(fileExtension(file.name)) ||
    !['image/png','image/jpeg','image/webp'].includes(file.type)) {
    error.textContent = 'Выберите один файл JPG, PNG или WebP.';
    return;
  }
  const problem = validateFiles([file], true);
  if (problem) { error.textContent = problem; return; }
  const url = URL.createObjectURL(file);
  objectUrl = url;
  preview.src = url;
  clear.hidden = false;
  try {
    await preview.decode();
    if (url !== objectUrl) return;
    if (!preview.naturalWidth || !preview.naturalHeight) throw new Error();
    dimensions = [preview.naturalWidth, preview.naturalHeight];
    preview.hidden = false;
    drop.querySelector('label span')!.textContent = 'Заменить файл';
    refresh();
  } catch {
    if (url !== objectUrl) return;
    reset();
    error.textContent = 'Не удалось прочитать изображение. Выберите другой файл.';
  }
}
root.hidden = false;
picker.addEventListener('change', () => inspect(picker.files));
clear.addEventListener('click', () => { reset(); picker.focus(); });
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('art-drag'); });
drop.addEventListener('dragleave', () => drop.classList.remove('art-drag'));
drop.addEventListener('drop', e => {
  e.preventDefault();
  drop.classList.remove('art-drag');
  void inspect(e.dataTransfer?.files ?? null);
});
formats.forEach(b => b.addEventListener('click', () => { width.value = b.dataset.width!; refresh(); }));
width.addEventListener('input', refresh);
window.addEventListener('pagehide', reset);
refresh();
