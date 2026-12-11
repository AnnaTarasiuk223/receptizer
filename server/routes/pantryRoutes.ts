import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../auth.ts';
import { store } from '../store.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await store.getPantry(req.authUser!.id);
    res.json({ items });
  } catch (err) {
    console.error('Get pantry error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити продукти з комори.' });
  }
});

router.put('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rawItems = req.body?.items;
    if (!Array.isArray(rawItems)) {
      res.status(400).json({ error: 'Очікується список продуктів.' });
      return;
    }

    const sanitized = rawItems
      .filter((item: unknown): item is string => typeof item === 'string')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0 && item.length <= 60)
      .slice(0, 80);

    const saved = await store.setPantry(req.authUser!.id, sanitized);
    res.json({ items: saved });
  } catch (err) {
    console.error('Update pantry error:', err);
    res.status(500).json({ error: 'Не вдалося зберегти список продуктів.' });
  }
});

export default router;
