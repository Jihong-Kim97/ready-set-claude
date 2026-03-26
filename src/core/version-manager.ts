/**
 * Ready Set Claude — Core: Version Manager
 * 설정 버전 스냅샷 저장·비교·롤백
 */
import { join } from 'path';
import { ConfigManager, type ConfigSnapshot } from './config-manager.js';
import {
  getRscHome,
  readJsonFile,
  writeJsonFile,
  writeTextFile,
  readTextFile,
  ensureDir,
  fileExists,
  listFiles,
} from '../utils/filesystem.js';

export interface VersionEntry {
  id: string;
  name: string;
  created: string;
  auto: boolean;
  parent?: string;
  files: string[];
}

export interface VersionManifest {
  versions: VersionEntry[];
}

export class VersionManager {
  private configManager: ConfigManager;
  private versionsDir: string;
  private manifestPath: string;

  constructor(configManager: ConfigManager) {
    this.configManager = configManager;
    this.versionsDir = join(getRscHome(), 'versions');
    this.manifestPath = join(this.versionsDir, 'manifest.json');
  }

  /** 매니페스트 읽기 */
  async getManifest(): Promise<VersionManifest> {
    return readJsonFile<VersionManifest>(this.manifestPath, { versions: [] });
  }

  /** 현재 설정을 스냅샷으로 저장 */
  async save(name: string, auto = false): Promise<VersionEntry> {
    const manifest = await this.getManifest();
    const nextNum = manifest.versions.length + 1;
    const id = `v${String(nextNum).padStart(3, '0')}`;
    const versionDir = join(this.versionsDir, id);
    await ensureDir(versionDir);

    const snapshot = await this.configManager.getSnapshot();
    const savedFiles: string[] = [];

    // 글로벌 settings.json
    if (Object.keys(snapshot.globalSettings).length > 0) {
      await writeJsonFile(join(versionDir, 'global-settings.json'), snapshot.globalSettings);
      savedFiles.push('global-settings.json');
    }

    // 프로젝트 settings.json
    if (snapshot.projectSettings) {
      await writeJsonFile(join(versionDir, 'project-settings.json'), snapshot.projectSettings);
      savedFiles.push('project-settings.json');
    }

    // CLAUDE.md
    if (snapshot.projectClaudeMd) {
      await writeTextFile(join(versionDir, 'CLAUDE.md'), snapshot.projectClaudeMd);
      savedFiles.push('CLAUDE.md');
    }
    if (snapshot.claudeMd) {
      await writeTextFile(join(versionDir, 'global-CLAUDE.md'), snapshot.claudeMd);
      savedFiles.push('global-CLAUDE.md');
    }

    // MCP
    if (snapshot.mcpConfig) {
      await writeJsonFile(join(versionDir, 'mcp.json'), snapshot.mcpConfig);
      savedFiles.push('mcp.json');
    }

    // Hooks
    if (snapshot.hooksJson) {
      await writeJsonFile(join(versionDir, 'hooks.json'), snapshot.hooksJson);
      savedFiles.push('hooks.json');
    }

    const entry: VersionEntry = {
      id,
      name,
      created: new Date().toISOString(),
      auto,
      files: savedFiles,
    };

    // 마지막 버전을 parent로
    if (manifest.versions.length > 0) {
      entry.parent = manifest.versions[manifest.versions.length - 1].id;
    }

    manifest.versions.push(entry);
    await writeJsonFile(this.manifestPath, manifest);

    return entry;
  }

  /** 버전 목록 */
  async list(): Promise<VersionEntry[]> {
    const manifest = await this.getManifest();
    return manifest.versions;
  }

  /** 특정 버전의 파일 내용 읽기 */
  async inspect(versionId: string): Promise<Record<string, string>> {
    const versionDir = join(this.versionsDir, versionId);
    const files = await listFiles(versionDir);
    const contents: Record<string, string> = {};

    for (const file of files) {
      contents[file] = await readTextFile(join(versionDir, file));
    }

    return contents;
  }

  /** 두 버전 비교 (간단한 diff) */
  async diff(versionA: string, versionB: string): Promise<DiffResult[]> {
    const filesA = versionA === 'current'
      ? await this.getCurrentAsFiles()
      : await this.inspect(versionA);
    const filesB = versionB === 'current'
      ? await this.getCurrentAsFiles()
      : await this.inspect(versionB);

    const allFiles = new Set([...Object.keys(filesA), ...Object.keys(filesB)]);
    const results: DiffResult[] = [];

    for (const file of allFiles) {
      const contentA = filesA[file] || '';
      const contentB = filesB[file] || '';

      if (contentA === contentB) {
        results.push({ file, status: 'unchanged' });
      } else if (!contentA) {
        results.push({ file, status: 'added' });
      } else if (!contentB) {
        results.push({ file, status: 'removed' });
      } else {
        results.push({ file, status: 'modified', before: contentA, after: contentB });
      }
    }

    return results.filter(r => r.status !== 'unchanged');
  }

  /** 특정 버전으로 롤백 */
  async restore(versionId: string): Promise<void> {
    const versionDir = join(this.versionsDir, versionId);
    const files = await this.inspect(versionId);

    for (const [filename, content] of Object.entries(files)) {
      if (filename === 'global-settings.json') {
        await this.configManager.writeGlobalSettings(JSON.parse(content));
      } else if (filename === 'CLAUDE.md') {
        await this.configManager.writeProjectClaudeMd(content);
      } else if (filename === 'mcp.json') {
        await this.configManager.writeMcpConfig(JSON.parse(content));
      } else if (filename === 'hooks.json') {
        await this.configManager.writeHooksJson(JSON.parse(content));
      }
    }
  }

  /** 현재 설정을 파일 맵으로 변환 */
  private async getCurrentAsFiles(): Promise<Record<string, string>> {
    const snapshot = await this.configManager.getSnapshot();
    const files: Record<string, string> = {};

    if (Object.keys(snapshot.globalSettings).length > 0) {
      files['global-settings.json'] = JSON.stringify(snapshot.globalSettings, null, 2);
    }
    if (snapshot.projectSettings) {
      files['project-settings.json'] = JSON.stringify(snapshot.projectSettings, null, 2);
    }
    if (snapshot.projectClaudeMd) {
      files['CLAUDE.md'] = snapshot.projectClaudeMd;
    }
    if (snapshot.claudeMd) {
      files['global-CLAUDE.md'] = snapshot.claudeMd;
    }
    if (snapshot.mcpConfig) {
      files['mcp.json'] = JSON.stringify(snapshot.mcpConfig, null, 2);
    }
    if (snapshot.hooksJson) {
      files['hooks.json'] = JSON.stringify(snapshot.hooksJson, null, 2);
    }

    return files;
  }
}

export interface DiffResult {
  file: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  before?: string;
  after?: string;
}
