import fs from 'fs';
import path from 'path';
import { store } from './store.ts';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

/** Перевіряє «магічні байти»: файл справді є PNG, JPEG або WebP, а не довільними даними. */
export function looksLikeImage(buffer: Buffer, ext: string): boolean {
  if (ext === 'png') {
    return buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (ext === 'jpg') {
    return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === 'webp') {
    return (
      buffer.length > 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/** Шлях до файлу для URL виду /uploads/<uuid>.<ext> або null для будь-чого іншого. */
function filePathFromUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith('/uploads/')) return null;
  const name = url.slice('/uploads/'.length);
  if (!/^[A-Za-z0-9-]+\.(png|jpg|webp)$/.test(name)) return null;
  return path.join(UPLOADS_DIR, name);
}

/** Видаляє завантажене фото, якщо на нього більше не посилається жоден рецепт. */
export async function removeUploadIfUnused(url: string | null | undefined): Promise<void> {
  const file = filePathFromUrl(url);
  if (!file) return;
  const recipes = await store.listRecipes();
  if (recipes.some((r) => r.imageUrl === url)) return;
  await fs.promises.unlink(file).catch(() => {});
}

/**
 * Прибирає «осиротілі» фото: завантажені, але не збережені в жодному рецепті.
 * Файли, молодші за maxAgeMs, не чіпаємо — користувач може ще заповнювати форму.
 */
export async function cleanupOrphanUploads(maxAgeMs = 24 * 60 * 60 * 1000): Promise<number> {
  if (!fs.existsSync(UPLOADS_DIR)) return 0;
  const recipes = await store.listRecipes();
  const used = new Set(recipes.map((r) => r.imageUrl).filter((u) => u.startsWith('/uploads/')));
  let removed = 0;
  for (const name of await fs.promises.readdir(UPLOADS_DIR)) {
    if (used.has(`/uploads/${name}`)) continue;
    const file = path.join(UPLOADS_DIR, name);
    try {
      const stat = await fs.promises.stat(file);
      if (!stat.isFile() || Date.now() - stat.mtimeMs < maxAgeMs) continue;
      await fs.promises.unlink(file);
      removed += 1;
    } catch {
      /* файл могли вже видалити */
    }
  }
  return removed;
}
