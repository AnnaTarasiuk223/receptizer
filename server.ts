import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import adminRoutes from './server/routes/adminRoutes.ts';
import authRoutes from './server/routes/authRoutes.ts';
import exportRoutes from './server/routes/exportRoutes.ts';
import mealPlanRoutes from './server/routes/mealPlanRoutes.ts';
import pantryRoutes from './server/routes/pantryRoutes.ts';
import profileRoutes from './server/routes/profileRoutes.ts';
import recipeRoutes from './server/routes/recipeRoutes.ts';
import { isMailConfigured } from './server/mailer.ts';
import { attachSeedPhotos } from './server/seedPhotos.ts';
import { ensureSeedAccount } from './server/seedAccount.ts';
import { store } from './server/store.ts';
import { cleanupOrphanUploads, UPLOADS_DIR } from './server/uploads.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

  app.disable('x-powered-by');

  // За проксі/хостингом (nginx, Render тощо) задайте TRUST_PROXY у .env (наприклад, 1 — кількість проксі),
  // щоб req.ip був справжньою адресою клієнта, а cookie отримувала прапорець secure.
  // Без проксі не вмикайте: інакше клієнт зможе підробити свою IP через X-Forwarded-For.
  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) {
    app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === 'true');
  }

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd) {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
      );
    }
    next();
  });

  // Великий ліміт тіла (6 МБ) — лише для завантаження фото, для решти запитів досить 200 КБ.
  app.use('/api/recipes/upload-photo', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '200kb' }));

  // Захист від CSRF: змінювати дані можна лише запитами з цього ж сайту (Origin або Referer).
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    const sourceUrl = req.headers.origin || req.headers.referer;
    if (sourceUrl) {
      let sourceHost = '';
      try {
        sourceHost = new URL(sourceUrl).host;
      } catch {
        /* некоректний Origin/Referer */
      }
      const allowed = new Set<string>();
      if (req.headers.host) allowed.add(req.headers.host);
      const forwardedHost = req.headers['x-forwarded-host'];
      if (trustProxy && typeof forwardedHost === 'string') allowed.add(forwardedHost.split(',')[0].trim());
      try {
        if (process.env.APP_URL) allowed.add(new URL(process.env.APP_URL).host);
      } catch {
        /* APP_URL не задано або некоректний */
      }
      if (!allowed.has(sourceHost)) {
        res.status(403).json({ error: 'Запит з іншого сайту відхилено.' });
        return;
      }
    }
    next();
  });

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  await store.init();
  await ensureSeedAccount();
  await attachSeedPhotos();
  console.log(
    isMailConfigured()
      ? '[mail] SMTP налаштовано: коди відновлення пароля надсилатимуться на пошту.'
      : isProd
        ? '[mail] УВАГА: SMTP не налаштовано, відновлення пароля не працюватиме, доки не заповнено SMTP_* у .env.'
        : '[mail] SMTP не налаштовано: у режимі розробки коди відновлення друкуються тут, у консолі сервера.'
  );

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/pantry', pantryRoutes);
  app.use('/api/recipes', recipeRoutes);
  app.use('/api', mealPlanRoutes);
  app.use('/api', exportRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Невідомий API-маршрут — JSON 404, а не HTML сторінки застосунку.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Не знайдено.' });
  });

  // Помилки розбору тіла запиту (завеликий або некоректний JSON) — теж у форматі JSON.
  app.use('/api', (err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(err);
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Запит завеликий.' });
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Некоректний формат запиту.' });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'Внутрішня помилка сервера.' });
  });

  // Раз при запуску і далі кожні 6 годин прибираємо фото, які так і не потрапили в жоден рецепт.
  const sweepUploads = () =>
    cleanupOrphanUploads()
      .then((n) => n > 0 && console.log(`[uploads] Видалено невикористаних фото: ${n}.`))
      .catch((err) => console.error('Uploads cleanup error:', err));
  sweepUploads();
  setInterval(sweepUploads, 6 * 60 * 60 * 1000).unref();

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
