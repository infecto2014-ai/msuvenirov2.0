import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Make small candidates from the originals. Never touch files in public/ or the full-size lightbox.
export function cardImages() {
  return {
    name: 'workshop-card-images',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const output = fileURLToPath(dir);
        for (const [source, target, widths] of [
          ['img/price', 'img/price', [160, 320]],
          ['portfolio/small', 'portfolio', [240]],
        ]) {
          const files = (await readdir(join(output, source)))
            .filter(name => name.endsWith('.webp') && !name.startsWith('cover-'));
          for (const width of widths) {
            const dest = join(output, target, String(width));
            await mkdir(dest, {recursive:true});
            // Small batches limit memory on the build host.
            for (let i = 0; i < files.length; i += 4) {
              await Promise.all(files.slice(i, i + 4).map(file =>
                sharp(join(output, target, file)).resize({ width, withoutEnlargement: true })
                  .webp({quality:84}).toFile(join(dest, file))));
            }
          }
        }
      },
    },
  };
}
