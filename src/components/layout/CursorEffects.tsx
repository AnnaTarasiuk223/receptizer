import { useEffect, useRef } from 'react';

const POOL_SIZE = 14; // стільки блискіток існує в DOM — вони перевикористовуються по колу
const SPAWN_EVERY_PX = 32; // одна блискітка приблизно на 32 px руху
const MIN_INTERVAL_MS = 45; // і не частіше ніж раз на 45 мс
const COLORS = ['#c28e3f', '#d4a85a', '#9b9879']; // мед і оливка з палітри сайту

/** Чотирипроменева зірочка (SVG), колір задається через currentColor. */
const STAR_SVG =
  '<svg viewBox="0 0 10 10" width="100%" height="100%" aria-hidden="true">' +
  '<path d="M5 0 Q5.6 4.4 10 5 Q5.6 5.6 5 10 Q4.4 5.6 0 5 Q4.4 4.4 5 0Z" fill="currentColor"/></svg>';

/**
 * Мінімалістичні блискітки за курсором.
 *
 * Чому не лагає:
 * - немає полотна на весь екран і немає покадрового JavaScript;
 * - 14 крихітних елементів створюються один раз і перевикористовуються;
 * - анімація — Web Animations API лише з transform та opacity: її виконує відеокарта
 *   (композитор), навіть якщо сторінка в цей момент чимось зайнята;
 * - вимикається на сенсорних екранах і за налаштування «зменшити рух».
 */
export function CursorEffects() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const layer = layerRef.current;
    if (!layer || !finePointer.matches || reducedMotion.matches) return;
    if (typeof Element.prototype.animate !== 'function') return;

    const pool: HTMLSpanElement[] = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const el = document.createElement('span');
      el.className = 'cursor-sparkle';
      el.innerHTML = STAR_SVG;
      layer.appendChild(el);
      pool.push(el);
    }

    let next = 0;
    let last: { x: number; y: number } | null = null;
    let carry = 0;
    let lastSpawn = 0;
    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    function spawn(x: number, y: number) {
      const el = pool[next];
      next = (next + 1) % POOL_SIZE;
      el.getAnimations().forEach((a) => a.cancel());

      const size = rand(7, 11);
      const dx = x + rand(-6, 6) - size / 2;
      const dy = y + rand(-6, 6) - size / 2;
      const drift = rand(8, 16); // повільно спливає вгору
      const turn = rand(-40, 40);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];

      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(0) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${dx}px, ${dy - drift * 0.3}px) scale(1) rotate(${turn * 0.4}deg)`, opacity: 0.9, offset: 0.25 },
          { transform: `translate(${dx}px, ${dy - drift}px) scale(0.2) rotate(${turn}deg)`, opacity: 0 },
        ],
        { duration: rand(700, 1000), easing: 'ease-out' }
      );
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return;
      const x = e.clientX;
      const y = e.clientY;
      if (last) {
        carry += Math.abs(x - last.x) + Math.abs(y - last.y);
        const now = e.timeStamp;
        if (carry >= SPAWN_EVERY_PX && now - lastSpawn >= MIN_INTERVAL_MS) {
          carry = 0;
          lastSpawn = now;
          spawn(x, y);
        }
      }
      last = { x, y };
    }

    const onLeave = () => {
      last = null;
      carry = 0;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      pool.forEach((el) => el.remove());
    };
  }, []);

  return <div ref={layerRef} className="cursor-sparkles" aria-hidden="true" />;
}
