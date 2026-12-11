import 'dotenv/config';
import { isMailConfigured, sendMail } from '../mailer.ts';

/** Перевірка SMTP: npm run mail:test -- you@gmail.com */
async function main() {
  const to = process.argv[2];
  if (!to) {
    console.error('Вкажіть адресу: npm run mail:test -- you@gmail.com');
    process.exit(1);
  }
  if (!isMailConfigured()) {
    console.error('SMTP_HOST порожній у .env — лист не буде надіслано. Заповніть SMTP_* та повторіть.');
    process.exit(1);
  }
  await sendMail({
    to,
    subject: 'Тест пошти Reciptizer',
    text: 'Якщо ви бачите цей лист, SMTP налаштовано правильно.',
    html: '<p>Якщо ви бачите цей лист, <b>SMTP налаштовано правильно</b>.</p>',
  });
  console.log(`Лист надіслано на ${to}. Перевірте також папку «Спам».`);
}

main().catch((err) => {
  console.error('Не вдалося надіслати лист:', err?.message || err);
  process.exit(1);
});
