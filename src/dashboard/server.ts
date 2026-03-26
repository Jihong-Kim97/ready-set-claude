/**
 * Ready Set Claude — Dashboard: HTTP Server
 * 프레임워크 없는 로컬 HTTP 서버
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { readFile } from 'fs/promises';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createApiRouter } from './api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export async function startDashboard(port = 3847): Promise<void> {
  const publicDir = join(__dirname, 'public');
  const apiRouter = createApiRouter();

  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = req.url || '/';

    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // API routes
    if (url.startsWith('/api/')) {
      return apiRouter(req, res);
    }

    // Static files
    let filePath = url === '/' ? '/index.html' : url;
    const fullPath = join(publicDir, filePath);
    const ext = extname(fullPath);
    const mimeType = MIME_TYPES[ext] || 'text/plain';

    try {
      const content = await readFile(fullPath);
      res.writeHead(200, { 'Content-Type': mimeType });
      res.end(content);
    } catch {
      // SPA fallback
      try {
        const indexContent = await readFile(join(publicDir, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(indexContent);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    }
  });

  const tryListen = (p: number, attempts = 0): void => {
    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE' && attempts < 5) {
        console.log(`  ⚠️ 포트 ${p} 사용 중, ${p + 1} 시도...`);
        tryListen(p + 1, attempts + 1);
      } else {
        console.error(`  ❌ 서버 시작 실패: ${err.message}`);
        process.exit(1);
      }
    });

    server.listen(p, () => {
      console.log(`\n  🖥️  Ready Set Claude 대시보드`);
      console.log(`  ──────────────────────────`);
      console.log(`  http://localhost:${p}\n`);
    });
  };

  tryListen(port);
}
