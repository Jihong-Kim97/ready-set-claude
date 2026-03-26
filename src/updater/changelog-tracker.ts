/**
 * Ready Set Claude — Updater: Changelog Tracker
 * Anthropic GitHub releases + Claude Code changelog 추적
 */
import { readJsonFile, writeJsonFile, ensureDir } from '../utils/filesystem.js';
import { join } from 'path';
import { getDataDir } from '../utils/filesystem.js';

export interface ChangelogEntry {
  id: string;
  source: 'anthropic_releases' | 'claude_code_releases';
  title: string;
  version?: string;
  date: string;
  url: string;
  summary: string;
  /** 설정에 영향을 줄 수 있는 tip 추출 */
  tips: ChangelogTip[];
  read: boolean;
}

export interface ChangelogTip {
  text: string;
  textKo: string;
  featureId?: string;
  /** 자동 적용 가능 여부 */
  autoApplicable: boolean;
  fix?: {
    type: 'mcp_add' | 'json_merge' | 'file_create' | 'claude_md_append' | 'custom';
    data: unknown;
    target?: string;
  };
}

interface TrackerState {
  lastChecked: string;
  entries: ChangelogEntry[];
}

const GITHUB_REPOS = [
  { owner: 'anthropics', repo: 'claude-code', source: 'claude_code_releases' as const },
];

export class ChangelogTracker {
  private stateFile: string;

  constructor() {
    this.stateFile = join(getDataDir(), 'changelog-state.json');
  }

  /** GitHub releases 가져오기 */
  async fetchReleases(): Promise<ChangelogEntry[]> {
    const state = await this.loadState();
    const newEntries: ChangelogEntry[] = [];

    for (const { owner, repo, source } of GITHUB_REPOS) {
      try {
        const url = `https://api.github.com/repos/${owner}/${repo}/releases?per_page=10`;
        const response = await fetch(url, {
          headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'ready-set-claude/0.1.0' },
        });

        if (!response.ok) continue;
        const releases = await response.json() as Array<{
          tag_name: string; name: string; html_url: string;
          published_at: string; body: string; id: number;
        }>;

        for (const release of releases) {
          const id = `${source}:${release.id}`;
          if (state.entries.some(e => e.id === id)) continue;

          const tips = this.extractTips(release.body || '');
          newEntries.push({
            id,
            source,
            title: release.name || release.tag_name,
            version: release.tag_name,
            date: release.published_at,
            url: release.html_url,
            summary: (release.body || '').slice(0, 500),
            tips,
            read: false,
          });
        }
      } catch {
        // GitHub 접근 실패 시 무시
      }
    }

    if (newEntries.length > 0) {
      state.entries = [...newEntries, ...state.entries].slice(0, 100);
      state.lastChecked = new Date().toISOString();
      await this.saveState(state);
    }

    return newEntries;
  }

  /** 안 읽은 항목 */
  async getUnread(): Promise<ChangelogEntry[]> {
    const state = await this.loadState();
    return state.entries.filter(e => !e.read);
  }

  /** 전체 항목 */
  async getAll(): Promise<ChangelogEntry[]> {
    const state = await this.loadState();
    return state.entries;
  }

  /** 읽음 처리 */
  async markRead(id: string): Promise<void> {
    const state = await this.loadState();
    const entry = state.entries.find(e => e.id === id);
    if (entry) {
      entry.read = true;
      await this.saveState(state);
    }
  }

  /** 전체 읽음 */
  async markAllRead(): Promise<void> {
    const state = await this.loadState();
    state.entries.forEach(e => e.read = true);
    await this.saveState(state);
  }

  /** release body에서 tip 추출 */
  private extractTips(body: string): ChangelogTip[] {
    const tips: ChangelogTip[] = [];
    const lines = body.split('\n');

    for (const line of lines) {
      const trimmed = line.trim().replace(/^[-*•]\s*/, '');
      if (!trimmed || trimmed.startsWith('#')) continue;

      // MCP 관련
      if (/mcp|server|tool/i.test(trimmed)) {
        tips.push({
          text: trimmed,
          textKo: trimmed,
          autoApplicable: false,
        });
      }

      // 설정 관련
      if (/settings?|config|permission|hook/i.test(trimmed)) {
        tips.push({
          text: trimmed,
          textKo: trimmed,
          autoApplicable: false,
        });
      }

      // 새 기능
      if (/new|added|feature|support/i.test(trimmed) && trimmed.length > 20) {
        tips.push({
          text: trimmed,
          textKo: trimmed,
          autoApplicable: false,
        });
      }
    }

    return tips.slice(0, 10);
  }

  private async loadState(): Promise<TrackerState> {
    await ensureDir(getDataDir());
    return readJsonFile<TrackerState>(this.stateFile, {
      lastChecked: '',
      entries: [],
    });
  }

  private async saveState(state: TrackerState): Promise<void> {
    await writeJsonFile(this.stateFile, state);
  }
}
