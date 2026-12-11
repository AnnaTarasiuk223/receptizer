import nodemailer, { type Transporter } from 'nodemailer';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
  return transporter;
}

/** Робочий режим: NODE_ENV=production або запуск з прапорцем --prod (npm start). */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
}

/**
 * Чи можна показувати лист у консолі замість надсилання. Лише під час розробки:
 * у робочому режимі коди відновлення ніколи не потрапляють у логи сервера.
 */
export function isDevMailFallback(): boolean {
  return !isMailConfigured() && !isProduction();
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim());
}

function isValidEmailAddress(addr: string): boolean {
  const match = addr.match(/<([^<>]+)>/);
  const email = (match ? match[1] : addr).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function resolveFromAddress(): string {
  const configured = process.env.SMTP_FROM?.trim();
  if (configured && isValidEmailAddress(configured)) {
    return configured;
  }
  if (configured) {
    console.warn(`[mail] Некоректна адреса SMTP_FROM (${configured}), використовується SMTP_USER.`);
  }
  const user = process.env.SMTP_USER?.trim();
  if (user && isValidEmailAddress(user)) {
    return `Reciptizer <${user}>`;
  }
  return 'Reciptizer <no-reply@reciptizer.app>';
}

/**
 * Надсилає лист через SMTP (налаштування у .env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).
 * Якщо SMTP не налаштовано, у режимі розробки лист виводиться в консоль сервера,
 * а в робочому режимі надсилання завершується помилкою і код не записується нікуди.
 * У браузер код НІКОЛИ не повертається.
 */
export async function sendMail(input: { to: string; subject: string; text: string; html: string }) {
  const tx = getTransporter();
  if (!tx) {
    if (isProduction()) {
      throw new Error('SMTP не налаштовано: лист не надіслано.');
    }
    console.log(`[mail:dev] SMTP не налаштовано. Лист для ${input.to}:\n${input.text}\n`);
    return;
  }
  await tx.sendMail({
    from: resolveFromAddress(),
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });
}

export function buildResetCodeMail(code: string) {
  const text =
    `Ваш код для відновлення пароля в Reciptizer: ${code}\n\n` +
    'Код діє 10 хвилин. Якщо ви не запитували відновлення пароля, просто проігноруйте цей лист.';
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f0e9dd;padding:32px;">
    <div style="max-width:420px;margin:0 auto;background:#fbf8f2;border:1px solid #e4dac9;border-radius:16px;padding:28px;color:#3a2621;">
      <h2 style="margin:0 0 8px;font-family:Georgia,serif;">Reciptizer</h2>
      <p style="margin:0 0 20px;font-size:14px;color:#67524a;">Ваш код для відновлення пароля:</p>
      <div style="font-size:36px;letter-spacing:10px;font-weight:bold;text-align:center;background:#ede7db;border-radius:12px;padding:16px 0;color:#4d342d;">${code}</div>
      <p style="margin:20px 0 0;font-size:13px;color:#7d6a5f;">Код діє 10 хвилин. Якщо ви не запитували відновлення пароля, просто проігноруйте цей лист.</p>
    </div>
  </div>`;
  return { subject: `Код відновлення пароля: ${code}`, text, html };
}
