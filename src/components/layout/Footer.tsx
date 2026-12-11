import { useState } from 'react';
import { Download } from 'lucide-react';
import type { ActiveView } from '../../types';

interface FooterProps {
  onNavigate: (view: ActiveView) => void;
  /** Кнопка архіву коду — лише для головного адміністратора. */
  canExport?: boolean;
  onError?: (message: string) => void;
}

export function Footer({ onNavigate, canExport = false, onError }: FooterProps) {
  const [downloading, setDownloading] = useState(false);

  async function handleDownloadArchive() {
    setDownloading(true);
    try {
      const response = await fetch('/api/export-archive', { credentials: 'same-origin' });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || 'Не вдалося сформувати архів коду.');
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'reciptizer-project.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err: any) {
      console.error('Failed to download archive:', err);
      onError?.(err?.message || 'Не вдалося завантажити архів коду.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <footer className="mt-12 border-t border-zinc-200 bg-linen/60">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-sm text-zinc-600 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 font-editorial font-semibold text-zinc-900"><img src="/logo.png" alt="" className="h-5 w-auto" />Reciptizer</span>
          <span className="mx-2 text-zinc-300" aria-hidden="true">
            ·
          </span>
          <span>Персональний підбір рецептів і формування раціону</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-zinc-900 transition-colors"
          >
            Каталог страв
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="hover:text-zinc-900 transition-colors"
          >
            Особистий кабінет
          </button>
          {canExport && (
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadArchive}
            className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:text-emerald-800 transition-colors disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {downloading ? 'Формування архіву...' : 'Завантажити архів коду (.zip)'}
            </span>
          </button>
          )}
        </div>
      </div>
    </footer>
  );
}
