import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { PWA_BRAND_COLOR } from '../src/config/pwa-brand.ts';

const MARK_WIDTH = 110;
const PUBLIC_DIR = join(import.meta.dirname, '..', 'public');

interface IconSpec {
  file: string;
  size: number;
  markRatio: number;
  flat?: boolean;
}

const ICONS: readonly IconSpec[] = [
  { file: 'icon-192.png', size: 192, markRatio: 0.62 },
  { file: 'icon-512.png', size: 512, markRatio: 0.62 },
  { file: 'icon-maskable-512.png', size: 512, markRatio: 0.56 },
  { file: 'apple-touch-icon.png', size: 180, markRatio: 0.62 },
  { file: 'badge-96.png', size: 96, markRatio: 0.84, flat: true },
];

const withoutOpacity = (svg: string) => svg.replaceAll(/ fill-opacity="[^"]*"/g, '');

async function render(source: string, { file, size, markRatio, flat = false }: IconSpec): Promise<void> {
  const markSize = Math.round(size * markRatio);
  const mark = await sharp(Buffer.from(flat ? withoutOpacity(source) : source), {
    density: Math.ceil((72 * markSize * 2) / MARK_WIDTH),
  })
    .resize({ width: markSize })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: flat ? '#00000000' : PWA_BRAND_COLOR },
  })
    .composite([{ input: mark, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(join(PUBLIC_DIR, file));
}

const source = await readFile(join(PUBLIC_DIR, 'mark.svg'), 'utf8');
await Promise.all(ICONS.map((spec) => render(source, spec)));
