import fs from 'fs';
import path from 'path';
import { slugifyTitle } from './photoSlug.ts';
import { store } from './store.ts';

const PHOTOS_DIR = path.resolve(process.cwd(), 'public', 'recipe-photos');
const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

/**
 * Підключає фото стартових рецептів: якщо в public/recipe-photos є файл з ім'ям
 * «<транслітерована-назва>.jpg» (повний список імен — у recipe-photo-prompts.md),
 * він автоматично стає фото рецепта. Виконується при кожному запуску сервера.
 */
export async function attachSeedPhotos(): Promise<void> {
  const recipes = await store.listRecipes();
  let attached = 0;
  let missing = 0;

  for (const r of recipes) {
    if (r.authorId !== null) continue;
    const slug = slugifyTitle(r.title);
    const ext = EXTENSIONS.find((e) => fs.existsSync(path.join(PHOTOS_DIR, `${slug}.${e}`)));
    if (ext) {
      const url = `/recipe-photos/${slug}.${ext}`;
      if (r.imageUrl !== url) {
        await store.setRecipeImage(r.id, url);
        attached += 1;
      }
    } else if (!r.imageUrl) {
      missing += 1;
    }
  }

  if (attached > 0) console.log(`[photos] Підключено нових фото: ${attached}.`);
  if (missing > 0) {
    console.log(
      `[photos] Рецептів без фото: ${missing}. Додайте файли в public/recipe-photos (імена — у recipe-photo-prompts.md) і перезапустіть сервер.`
    );
  }
}
