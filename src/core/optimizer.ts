/**
 * Ready Set Claude — Core: Optimizer
 * 현재 설정 분석 → 최적화 제안 생성
 */
import { ConfigManager, type ConfigSnapshot } from './config-manager.js';
import { FEATURE_REGISTRY, type Feature } from './feature-registry.js';
import { fileExists } from '../utils/filesystem.js';
import { join } from 'path';

export type CheckResult = 'ok' | 'warn' | 'error';

export interface AnalysisItem {
  feature: Feature;
  result: CheckResult;
  message: string;
  messageKo: string;
}

export interface AnalysisReport {
  ok: AnalysisItem[];
  warn: AnalysisItem[];
  error: AnalysisItem[];
  score: number; // 0~100
  timestamp: string;
}

export class Optimizer {
  private configManager: ConfigManager;

  constructor(configManager: ConfigManager) {
    this.configManager = configManager;
  }

  /** 전체 설정 분석 실행 */
  async analyze(): Promise<AnalysisReport> {
    const snapshot = await this.configManager.getSnapshot();
    const items: AnalysisItem[] = [];

    for (const feature of FEATURE_REGISTRY) {
      const item = await this.checkFeature(feature, snapshot);
      items.push(item);
    }

    const ok = items.filter(i => i.result === 'ok');
    const warn = items.filter(i => i.result === 'warn');
    const error = items.filter(i => i.result === 'error');

    // 점수 계산: 각 기능의 importance 가중치 반영
    const totalWeight = FEATURE_REGISTRY.reduce((sum, f) => sum + f.importance, 0);
    const okWeight = ok.reduce((sum, i) => sum + i.feature.importance, 0);
    const score = Math.round((okWeight / totalWeight) * 100);

    return {
      ok,
      warn,
      error,
      score,
      timestamp: new Date().toISOString(),
    };
  }

  /** 개별 기능 체크 */
  private async checkFeature(feature: Feature, snapshot: ConfigSnapshot): Promise<AnalysisItem> {
    const { check } = feature;
    let passed = false;

    switch (check.type) {
      case 'file_exists':
        passed = await this.checkFileExists(check.target);
        break;
      case 'json_key':
        passed = this.checkJsonKey(check.target, snapshot);
        break;
      case 'mcp_server':
        passed = this.checkMcpServer(check.target, snapshot);
        break;
      case 'claude_md_section':
        passed = this.checkClaudeMdSection(check.target, snapshot);
        break;
      case 'command_exists':
        passed = snapshot.customCommands.length > 0;
        break;
      default:
        passed = false;
    }

    if (passed) {
      return {
        feature,
        result: 'ok',
        message: `${feature.name} — configured`,
        messageKo: `${feature.nameKo} — 설정됨`,
      };
    }

    const result: CheckResult = feature.importance >= 7 ? 'error' : 'warn';
    return {
      feature,
      result,
      message: `${feature.name} — not configured`,
      messageKo: `${feature.nameKo} — ${feature.fix ? '설정 가능' : '미설정'}`,
    };
  }

  // ─── Check Helpers ───

  private async checkFileExists(target: string): Promise<boolean> {
    const projectDir = this.configManager.getProjectDir();
    return fileExists(join(projectDir, target));
  }

  private checkJsonKey(target: string, snapshot: ConfigSnapshot): boolean {
    // target format: "settings.json:key.path"
    const [, keyPath] = target.split(':');
    if (!keyPath) return false;

    const settings = {
      ...snapshot.globalSettings,
      ...snapshot.projectSettings,
    };

    const keys = keyPath.split('.');
    let current: unknown = settings;
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = (current as Record<string, unknown>)[key];
      } else {
        return false;
      }
    }
    return current !== undefined && current !== null;
  }

  private checkMcpServer(serverName: string, snapshot: ConfigSnapshot): boolean {
    if (!snapshot.mcpConfig?.mcpServers) return false;
    // 서버 이름이 포함되어 있는지 (부분 매칭)
    return Object.keys(snapshot.mcpConfig.mcpServers).some(
      key => key.toLowerCase().includes(serverName.toLowerCase())
    );
  }

  private checkClaudeMdSection(patterns: string, snapshot: ConfigSnapshot): boolean {
    const content = snapshot.projectClaudeMd || snapshot.claudeMd || '';
    if (!content) return false;
    const patternList = patterns.split('|');
    return patternList.some(p => content.includes(p));
  }
}
