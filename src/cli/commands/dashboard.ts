/**
 * Ready Set Claude — CLI Command: dashboard
 * 웹 대시보드 실행
 */
import { startDashboard } from '../../dashboard/server.js';
import { logger } from '../../utils/logger.js';
import { exec } from 'child_process';
import { platform } from 'os';

export async function dashboardCommand(options: { port?: string }): Promise<void> {
  const port = parseInt(options.port || '3847', 10);
  
  logger.header('🖥️ Ready Set Claude — 대시보드');

  await startDashboard(port);

  // 브라우저 자동 열기
  const url = `http://localhost:${port}`;
  const os = platform();
  const cmd = os === 'win32' ? `start ${url}`
    : os === 'darwin' ? `open ${url}`
    : `xdg-open ${url}`;

  setTimeout(() => {
    exec(cmd, (err) => {
      if (err) logger.info(`브라우저에서 열어주세요: ${url}`);
    });
  }, 500);
}
