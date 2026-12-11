import { useEffect, useState } from 'react';

/** Тривалість анімації закриття (узгоджена з --animate-fade-out / --animate-sink у index.css). */
export const MODAL_EXIT_MS = 200;

/**
 * Плавне закриття модального вікна: після isOpen = false вікно ще MODAL_EXIT_MS
 * лишається на екрані з анімацією зникнення, а потім прибирається з DOM.
 */
export function useModalTransition(isOpen: boolean) {
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setClosing(false);
      return;
    }
    if (!mounted) return;
    setClosing(true);
    const t = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, MODAL_EXIT_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return { mounted, closing };
}
