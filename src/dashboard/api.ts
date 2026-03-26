/**
 * Ready Set Claude — Dashboard: REST API
 * 대시보드 프론트엔드를 위한 API 엔드포인트
 */
import type { IncomingMessage, ServerResponse } from 'http';
import { ConfigManager } from '../core/config-manager.js';
import { Optimizer } from '../core/optimizer.js';
import { VersionManager } from '../core/version-manager.js';
import { CATALOG, getByType, searchCatalog } from '../catalog/catalog-data.js';
import { CatalogInstaller } from '../catalog/installer.js';
import { DigestGenerator } from '../updater/digest-generator.js';
import { ProfileManager, BUILT_IN_PROFILES } from '../profiles/profile-manager.js';

function json(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(body));
  });
}

export function createApiRouter() {
  const configManager = new ConfigManager();
  const optimizer = new Optimizer(configManager);
  const versionManager = new VersionManager(configManager);
  const installer = new CatalogInstaller(configManager);
  const digestGenerator = new DigestGenerator();
  const profileManager = new ProfileManager(configManager);

  return async (req: IncomingMessage, res: ServerResponse) => {
    const url = req.url || '';
    const method = req.method || 'GET';

    try {
      // ─── Health & Status ───
      if (url === '/api/health' && method === 'GET') {
        const report = await optimizer.analyze();
        return json(res, report);
      }

      if (url === '/api/status' && method === 'GET') {
        const snapshot = await configManager.getSnapshot();
        return json(res, {
          hasClaudeMd: !!snapshot.projectClaudeMd || !!snapshot.claudeMd,
          hasMcp: !!snapshot.mcpConfig?.mcpServers && Object.keys(snapshot.mcpConfig.mcpServers).length > 0,
          hasHooks: !!snapshot.hooksJson,
          hasCommands: snapshot.customCommands.length > 0,
          mcpServers: snapshot.mcpConfig?.mcpServers ? Object.keys(snapshot.mcpConfig.mcpServers) : [],
          commandCount: snapshot.customCommands.length,
        });
      }

      // ─── Catalog ───
      if (url === '/api/catalog' && method === 'GET') {
        const installed = await installer.getInstalledMcps();
        const items = CATALOG.map(item => ({
          ...item,
          installed: installed.includes(item.id),
        }));
        return json(res, items);
      }

      if (url === '/api/catalog/skills' && method === 'GET') {
        return json(res, getByType('skill'));
      }

      if (url === '/api/catalog/mcp' && method === 'GET') {
        return json(res, getByType('mcp'));
      }

      if (url === '/api/catalog/repos' && method === 'GET') {
        return json(res, getByType('repo'));
      }

      if (url.startsWith('/api/catalog/search?q=') && method === 'GET') {
        const query = decodeURIComponent(url.split('q=')[1] || '');
        return json(res, searchCatalog(query));
      }

      if (url.startsWith('/api/catalog/install/') && method === 'POST') {
        const id = url.replace('/api/catalog/install/', '');
        const success = await installer.installById(id);
        return json(res, { success, id });
      }

      if (url.startsWith('/api/catalog/uninstall/') && method === 'POST') {
        const id = url.replace('/api/catalog/uninstall/', '');
        const success = await installer.uninstallMcp(id);
        return json(res, { success, id });
      }

      // ─── Versions ───
      if (url === '/api/versions' && method === 'GET') {
        const versions = await versionManager.list();
        return json(res, versions);
      }

      if (url === '/api/versions/save' && method === 'POST') {
        const body = JSON.parse(await readBody(req));
        const entry = await versionManager.save(body.name || '스냅샷', false);
        return json(res, entry);
      }

      if (url.startsWith('/api/versions/restore/') && method === 'POST') {
        const id = url.replace('/api/versions/restore/', '');
        await versionManager.save('자동백업_복원전', true);
        await versionManager.restore(id);
        return json(res, { success: true, id });
      }

      if (url.startsWith('/api/versions/diff/') && method === 'GET') {
        const parts = url.replace('/api/versions/diff/', '').split('/');
        const diffs = await versionManager.diff(parts[0], parts[1] || 'current');
        return json(res, diffs);
      }

      // ─── Digest ───
      if (url === '/api/digest' && method === 'GET') {
        const digest = await digestGenerator.getLatest();
        return json(res, digest || { items: [], totalTips: 0 });
      }

      if (url === '/api/digest/fetch' && method === 'POST') {
        const digest = await digestGenerator.generate();
        return json(res, digest);
      }

      // ─── Profiles ───
      if (url === '/api/profiles' && method === 'GET') {
        const profiles = await profileManager.listAll();
        return json(res, profiles);
      }

      if (url.startsWith('/api/profiles/apply/') && method === 'POST') {
        const id = url.replace('/api/profiles/apply/', '');
        const result = await profileManager.apply(id);
        return json(res, result);
      }

      // 404
      json(res, { error: 'Not Found' }, 404);
    } catch (err) {
      json(res, { error: String(err) }, 500);
    }
  };
}
