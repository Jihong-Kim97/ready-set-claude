/**
 * Ready Set Claude — Updater: Curation Manager
 * 수동 큐레이션 CLI — 자동 수집 불가한 인사이트 관리
 */
import { readJsonFile, writeJsonFile, ensureDir, getDataDir } from '../utils/filesystem.js';
import { join } from 'path';

export interface CurationEntry {
  id: string;
  title: string;
  content: string;
  source: string;
  sourceUrl?: string;
  category: 'tip' | 'setting' | 'mcp' | 'workflow' | 'trick';
  tags: string[];
  createdAt: string;
  /** 설정에 자동 적용 가능 여부 */
  autoApplicable: boolean;
  fix?: {
    type: 'mcp_add' | 'json_merge' | 'file_create' | 'claude_md_append' | 'custom';
    data: unknown;
    target?: string;
  };
}

interface CurationState {
  entries: CurationEntry[];
}

export class CurationManager {
  private stateFile: string;

  constructor() {
    this.stateFile = join(getDataDir(), 'curations.json');
  }

  /** 큐레이션 추가 */
  async add(entry: Omit<CurationEntry, 'id' | 'createdAt'>): Promise<CurationEntry> {
    const state = await this.loadState();
    const full: CurationEntry = {
      ...entry,
      id: `cur:${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    state.entries.unshift(full);
    await this.saveState(state);
    return full;
  }

  /** 전체 목록 */
  async list(): Promise<CurationEntry[]> {
    return (await this.loadState()).entries;
  }

  /** 카테고리별 필터 */
  async getByCategory(category: string): Promise<CurationEntry[]> {
    const entries = await this.list();
    return entries.filter(e => e.category === category);
  }

  /** 삭제 */
  async remove(id: string): Promise<boolean> {
    const state = await this.loadState();
    const idx = state.entries.findIndex(e => e.id === id);
    if (idx < 0) return false;
    state.entries.splice(idx, 1);
    await this.saveState(state);
    return true;
  }

  private async loadState(): Promise<CurationState> {
    await ensureDir(getDataDir());
    return readJsonFile<CurationState>(this.stateFile, { entries: [] });
  }

  private async saveState(state: CurationState): Promise<void> {
    await writeJsonFile(this.stateFile, state);
  }
}
