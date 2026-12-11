import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import JSZip from 'jszip';
import { requireAuth, requireSuperadmin } from '../auth.ts';

const router = Router();

const ALLOWED_ROOT_FILES = new Set([
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  '.env.example',
  'README.md',
  'server.ts',
]);

const ALLOWED_DIRS = ['src', 'server', 'database'];

function addDirectoryToZip(zip: JSZip, baseDir: string, currentRelDir: string): void {
  const absDir = path.resolve(baseDir, currentRelDir);
  if (!absDir.startsWith(baseDir + path.sep)) return;
  if (!fs.existsSync(absDir)) return;

  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (['node_modules', 'dist', 'data', 'uploads'].includes(entry.name) || entry.name.startsWith('.env')) {
      continue;
    }
    const relPath = path.join(currentRelDir, entry.name);
    const absPath = path.resolve(baseDir, relPath);
    if (!absPath.startsWith(baseDir + path.sep)) continue;

    if (entry.isDirectory()) {
      addDirectoryToZip(zip, baseDir, relPath);
    } else if (entry.isFile()) {
      const content = fs.readFileSync(absPath);
      zip.file(relPath.replace(/\\/g, '/'), content);
    }
  }
}

// Архів вихідного коду — лише для головного адміністратора (для інших маршрут «не існує»).
router.get('/export-archive', requireAuth, requireSuperadmin, async (_req, res) => {
  try {
    const projectRoot = path.resolve(process.cwd());
    const zip = new JSZip();

    for (const fileName of ALLOWED_ROOT_FILES) {
      const absFile = path.resolve(projectRoot, fileName);
      if (absFile.startsWith(projectRoot + path.sep) && fs.existsSync(absFile)) {
        zip.file(fileName, fs.readFileSync(absFile));
      }
    }

    for (const dirName of ALLOWED_DIRS) {
      addDirectoryToZip(zip, projectRoot, dirName);
    }

    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="reciptizer-project.zip"');
    res.send(buffer);
  } catch (err) {
    console.error('Export archive error:', err);
    res.status(500).json({ error: 'Не вдалося сформувати архів проєкту.' });
  }
});

export default router;
