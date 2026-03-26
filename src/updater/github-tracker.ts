/**
 * Ready Set Claude — Updater: GitHub Tracker
 * 주요 커뮤니티 레포 releases/changelog 추적
 */
import { readJsonFile, writeJsonFile, ensureDir, getDataDir } from '../utils/filesystem.js';
import { join } from 'path';

export interface GitHubEntry {
  id: string;
  repo: string;
  title: string;
  version: string;
  date: string;
  url: string;
  summary: string;
  tips: Array<{ text: string; textKo: string; autoApplicable: boolean }>;
  read: boolean;
}

interface TrackerState {
  lastChecked: string;
  entries: GitHubEntry[];
}

/** 추적 대상 레포 */
const TRACKED_REPOS = [
  { owner: 'anthropics', repo: 'claude-code' },
  { owner: 'anthropics', repo: 'claude-code-skills' },
  { owner: 'nicobailon', repo: 'awesome-claude-skills' },
  { owner: 'upstash', repo: 'context7' },
];

export class GitHubTracker {
  private stateFile: string;

  constructor() {
    this.stateFile = join(getDataDir(), 'github-state.json');
  }

  /** 추적 대상 레포의 최신 릴리즈 가져오기 */
  async fetch(): Promise<GitHubEntry[]> {
    const state = await this.loadState();
    const newEntries: GitHubEntry[] = [];

    for (const { owner, repo } of TRACKED_REPOS) {
      try {
        const url = `https://api.github.com/repos/${owner}/${repo}/releases?per_page=5`;
        const res = await fetch(url, {
          headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'ready-set-claude/0.1.0' },
        });
        if (!res.ok) continue;

        const releases = await res.json() as Array<{
          id: number; tag_name: string; name: string;
          html_url: string; published_at: string; body: string;
        }>;

        for (const rel of releases) {
          const id = `gh:${owner}/${repo}:${rel.id}`;
          if (state.entries.some(e => e.id === id)) continue;

          newEntries.push({
            id,
            repo: `${owner}/${repo}`,
            title: rel.name || rel.tag_name,
            version: rel.tag_name,
            date: rel.published_at,
            url: rel.html_url,
            summary: (rel.body || '').slice(0, 300),
            tips: this.extractTips(rel.body || ''),
            read: false,
          });
        }
      } catch { /* ignore */ }
    }

    if (newEntries.length > 0) {
      state.entries = [...newEntries, ...state.entries].slice(0, 200);
      state.lastChecked = new Date().toISOString();
      await this.saveState(state);
    }

    return newEntries;
  }

  async getUnread(): Promise<GitHubEntry[]> {
    return (await this.loadState()).entries.filter(e => !e.read);
  }

  async getAll(): Promise<GitHubEntry[]> {
    return (await this.loadState()).entries;
  }

  async markRead(id: string): Promise<void> {
    const state = await this.loadState();
    const entry = state.entries.find(e => e.id === id);
    if (entry) { entry.read = true; await this.saveState(state); }
  }

  async markAllRead(): Promise<void> {
    const state = await this.loadState();
    state.entries.forEach(e => e.read = true);
    await this.saveState(state);
  }

  private extractTips(body: string): Array<{ text: string; textKo: string; autoApplicable: boolean }> {
    const tips: Array<{ text: string; textKo: string; autoApplicable: boolean }> = [];
    const lines = body.split('\n');
    for (const line of lines) {
      const t = line.trim().replace(/^[-*•]\s*/, '');
      if (t.length > 15 && /new|added|feature|fix|improve|support|mcp|skill|hook|config/i.test(t)) {
        tips.push({ text: t.slice(0, 200), textKo: t.slice(0, 200), autoApplicable: false });
      }
    }
    return tips.slice(0, 8);
  }

  private async loadState(): Promise<TrackerState> {
    await ensureDir(getDataDir());
    return readJsonFile<TrackerState>(this.stateFile, { lastChecked: '', entries: [] });
  }

  private async saveState(state: TrackerState): Promise<void> {
    await writeJsonFile(this.stateFile, state);
  }
}
