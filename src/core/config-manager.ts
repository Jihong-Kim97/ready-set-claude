/**
 * Ready Set Claude — Core: Config Manager
 * Claude Code 설정 파일 읽기·쓰기·병합
 */
import { join, dirname } from 'path';
import { mkdir } from 'fs/promises';
import {
  getClaudeHome,
  readJsonFile,
  writeJsonFile,
  readTextFile,
  writeTextFile,
  fileExists,
  listFiles,
} from '../utils/filesystem.js';

/** Claude Code settings.json 구조 */
export interface ClaudeSettings {
  permissions?: {
    allow?: string[];
    deny?: string[];
  };
  hooks?: Record<string, HookConfig[]>;
  apiKeyHelper?: string;
  disableAllHooks?: boolean;
  [key: string]: unknown;
}

export interface HookConfig {
  matcher?: string;
  hooks: Array<{
    type: string;
    command: string;
  }>;
}

/** MCP 설정 구조 */
export interface McpConfig {
  mcpServers?: Record<string, McpServerConfig>;
}

export interface McpServerConfig {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

/** 전체 설정 스냅샷 */
export interface ConfigSnapshot {
  globalSettings: ClaudeSettings;
  projectSettings: ClaudeSettings | null;
  localSettings: ClaudeSettings | null;
  claudeMd: string | null;
  projectClaudeMd: string | null;
  mcpConfig: McpConfig | null;
  hooksJson: Record<string, unknown> | null;
  customCommands: string[];
}

export class ConfigManager {
  private claudeHome: string;
  private projectDir: string;

  constructor(projectDir: string = process.cwd()) {
    this.claudeHome = getClaudeHome();
    this.projectDir = projectDir;
  }

  // ─── 읽기 ──────────────────────────────────────────

  /** 글로벌 settings.json 읽기 */
  async getGlobalSettings(): Promise<ClaudeSettings> {
    return readJsonFile<ClaudeSettings>(
      join(this.claudeHome, 'settings.json'),
      {}
    );
  }

  /** 프로젝트 settings.json 읽기 */
  async getProjectSettings(): Promise<ClaudeSettings | null> {
    const path = join(this.projectDir, '.claude', 'settings.json');
    if (!(await fileExists(path))) return null;
    return readJsonFile<ClaudeSettings>(path, {});
  }

  /** 프로젝트 로컬 settings.local.json 읽기 */
  async getLocalSettings(): Promise<ClaudeSettings | null> {
    const path = join(this.projectDir, '.claude', 'settings.local.json');
    if (!(await fileExists(path))) return null;
    return readJsonFile<ClaudeSettings>(path, {});
  }

  /** 글로벌 CLAUDE.md 읽기 */
  async getGlobalClaudeMd(): Promise<string | null> {
    const path = join(this.claudeHome, 'CLAUDE.md');
    if (!(await fileExists(path))) return null;
    return readTextFile(path);
  }

  /** 프로젝트 CLAUDE.md 읽기 */
  async getProjectClaudeMd(): Promise<string | null> {
    const path = join(this.projectDir, 'CLAUDE.md');
    if (!(await fileExists(path))) return null;
    return readTextFile(path);
  }

  /** MCP 설정 읽기 */
  async getMcpConfig(): Promise<McpConfig | null> {
    // 프로젝트 → 글로벌 순서로 탐색
    for (const dir of [this.projectDir, this.claudeHome]) {
      const path = join(dir, '.mcp.json');
      if (await fileExists(path)) {
        return readJsonFile<McpConfig>(path, {});
      }
    }
    return null;
  }

  /** hooks.json 읽기 */
  async getHooksJson(): Promise<Record<string, unknown> | null> {
    const path = join(this.projectDir, '.claude', 'hooks.json');
    if (!(await fileExists(path))) return null;
    return readJsonFile(path, {});
  }

  /** 커스텀 명령어 목록 */
  async getCustomCommands(): Promise<string[]> {
    const globalCmds = await listFiles(join(this.claudeHome, 'commands'));
    const projectCmds = await listFiles(join(this.projectDir, '.claude', 'commands'));
    return [...new Set([...globalCmds, ...projectCmds])];
  }

  /** 전체 설정 스냅샷 */
  async getSnapshot(): Promise<ConfigSnapshot> {
    const [
      globalSettings,
      projectSettings,
      localSettings,
      claudeMd,
      projectClaudeMd,
      mcpConfig,
      hooksJson,
      customCommands,
    ] = await Promise.all([
      this.getGlobalSettings(),
      this.getProjectSettings(),
      this.getLocalSettings(),
      this.getGlobalClaudeMd(),
      this.getProjectClaudeMd(),
      this.getMcpConfig(),
      this.getHooksJson(),
      this.getCustomCommands(),
    ]);

    return {
      globalSettings,
      projectSettings,
      localSettings,
      claudeMd,
      projectClaudeMd,
      mcpConfig,
      hooksJson,
      customCommands,
    };
  }

  // ─── 쓰기 ──────────────────────────────────────────

  /** 글로벌 settings.json 쓰기 */
  async writeGlobalSettings(settings: ClaudeSettings): Promise<void> {
    await writeJsonFile(join(this.claudeHome, 'settings.json'), settings);
  }

  /** 프로젝트 CLAUDE.md 쓰기 */
  async writeProjectClaudeMd(content: string): Promise<void> {
    await writeTextFile(join(this.projectDir, 'CLAUDE.md'), content);
  }

  /** MCP 설정 쓰기 */
  async writeMcpConfig(config: McpConfig, scope: 'project' | 'global' = 'project'): Promise<void> {
    const dir = scope === 'global' ? this.claudeHome : this.projectDir;
    await writeJsonFile(join(dir, '.mcp.json'), config);
  }

  /** hooks.json 쓰기 */
  async writeHooksJson(hooks: Record<string, unknown>): Promise<void> {
    const path = join(this.projectDir, '.claude', 'hooks.json');
    await mkdir(dirname(path), { recursive: true });
    await writeJsonFile(path, hooks);
  }

  /** CLAUDE.md에 내용 추가 (append) */
  async appendProjectClaudeMd(content: string): Promise<void> {
    const path = join(this.projectDir, 'CLAUDE.md');
    const existing = await fileExists(path) ? (await readTextFile(path)) || '' : '';
    await writeTextFile(path, existing + content);
  }

  /** 프로젝트 내 임의 파일 생성 */
  async writeProjectFile(relativePath: string, content: string): Promise<void> {
    const fullPath = join(this.projectDir, relativePath);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeTextFile(fullPath, content);
  }

  /** 글로벌 settings.json 병합 후 쓰기 */
  async mergeAndWriteGlobalSettings(override: ClaudeSettings): Promise<void> {
    const current = await this.getGlobalSettings();
    const merged = this.mergeSettings(current, override);
    await this.writeGlobalSettings(merged);
  }

  // ─── 유틸리티 ──────────────────────────────────────

  /** 설정 병합 (deep merge) */
  mergeSettings(base: ClaudeSettings, override: ClaudeSettings): ClaudeSettings {
    const result = { ...base };
    for (const [key, value] of Object.entries(override)) {
      if (value && typeof value === 'object' && !Array.isArray(value) && typeof result[key] === 'object') {
        result[key] = { ...(result[key] as Record<string, unknown>), ...value };
      } else {
        result[key] = value;
      }
    }
    return result;
  }

  /** Claude Code 설치 여부 확인 */
  async isClaudeInstalled(): Promise<boolean> {
    return fileExists(this.claudeHome);
  }

  getClaudeHome(): string {
    return this.claudeHome;
  }

  getProjectDir(): string {
    return this.projectDir;
  }
}
