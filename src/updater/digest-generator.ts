/**
 * Ready Set Claude — Updater: Digest Generator
 * 수집된 정보를 다이제스트로 통합 + 인터랙티브 적용
 */
import { readJsonFile, writeJsonFile, ensureDir, getDataDir } from '../utils/filesystem.js';
import { join } from 'path';
import { ChangelogTracker, type ChangelogEntry } from './changelog-tracker.js';
import { GitHubTracker, type GitHubEntry } from './github-tracker.js';
import { YouTubeCollector, type YouTubeEntry } from './youtube-collector.js';
import { CurationManager, type CurationEntry } from './curation-manager.js';

export interface DigestItem {
  id: string;
  source: 'changelog' | 'github' | 'youtube' | 'curation';
  title: string;
  summary: string;
  date: string;
  url?: string;
  sourceUrl?: string;
  tips: DigestTip[];
}

export interface DigestTip {
  text: string;
  textKo: string;
  autoApplicable: boolean;
  fix?: {
    type: 'mcp_add' | 'json_merge' | 'file_create' | 'claude_md_append' | 'custom';
    data: unknown;
    target?: string;
  };
}

export interface Digest {
  id: string;
  generatedAt: string;
  items: DigestItem[];
  totalTips: number;
  applicableTips: number;
}

interface DigestState {
  digests: Digest[];
  lastGenerated: string;
}

export class DigestGenerator {
  private stateFile: string;
  private changelogTracker: ChangelogTracker;
  private githubTracker: GitHubTracker;
  private youtubeCollector: YouTubeCollector;
  private curationManager: CurationManager;

  constructor() {
    this.stateFile = join(getDataDir(), 'digests.json');
    this.changelogTracker = new ChangelogTracker();
    this.githubTracker = new GitHubTracker();
    this.youtubeCollector = new YouTubeCollector();
    this.curationManager = new CurationManager();
  }

  /** 수집 + 다이제스트 생성 */
  async generate(): Promise<Digest> {
    // 1. 모든 소스에서 수집
    await Promise.allSettled([
      this.changelogTracker.fetchReleases(),
      this.githubTracker.fetch(),
      this.youtubeCollector.collect(),
    ]);

    // 2. 안 읽은 항목 모으기
    const [changelog, github, youtube, curations] = await Promise.all([
      this.changelogTracker.getUnread(),
      this.githubTracker.getUnread(),
      this.youtubeCollector.getUnread(),
      this.curationManager.list(),
    ]);

    // 3. 통합 다이제스트 아이템 생성
    const items: DigestItem[] = [];

    for (const e of changelog) {
      items.push(this.fromChangelog(e));
    }
    for (const e of github) {
      items.push(this.fromGitHub(e));
    }
    for (const e of youtube) {
      items.push(this.fromYouTube(e));
    }
    for (const e of curations) {
      items.push(this.fromCuration(e));
    }

    // 날짜 순 정렬 (최신 먼저)
    items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const allTips = items.flatMap(i => i.tips);
    const digest: Digest = {
      id: `digest:${Date.now()}`,
      generatedAt: new Date().toISOString(),
      items,
      totalTips: allTips.length,
      applicableTips: allTips.filter(t => t.autoApplicable).length,
    };

    // 저장
    const state = await this.loadState();
    state.digests.unshift(digest);
    state.digests = state.digests.slice(0, 20); // 최근 20개만 유지
    state.lastGenerated = digest.generatedAt;
    await this.saveState(state);

    return digest;
  }

  /** 최신 다이제스트 */
  async getLatest(): Promise<Digest | null> {
    const state = await this.loadState();
    return state.digests[0] || null;
  }

  /** 다이제스트 목록 */
  async list(): Promise<Digest[]> {
    return (await this.loadState()).digests;
  }

  /** 읽은 항목 처리 (모든 소스) */
  async markAllRead(): Promise<void> {
    await Promise.all([
      this.changelogTracker.markAllRead(),
      this.githubTracker.markAllRead(),
    ]);
  }

  // ─── 소스별 변환 ───

  private fromChangelog(e: ChangelogEntry): DigestItem {
    return {
      id: e.id,
      source: 'changelog',
      title: e.title,
      summary: e.summary.slice(0, 200),
      date: e.date,
      url: e.url,
      tips: e.tips.map(t => ({
        text: t.text,
        textKo: t.textKo,
        autoApplicable: t.autoApplicable,
        fix: t.fix,
      })),
    };
  }

  private fromGitHub(e: GitHubEntry): DigestItem {
    return {
      id: e.id,
      source: 'github',
      title: `${e.repo} ${e.version}`,
      summary: e.summary.slice(0, 200),
      date: e.date,
      url: e.url,
      tips: e.tips.map(t => ({
        text: t.text,
        textKo: t.textKo,
        autoApplicable: t.autoApplicable,
      })),
    };
  }

  private fromYouTube(e: YouTubeEntry): DigestItem {
    return {
      id: e.id,
      source: 'youtube',
      title: e.title,
      summary: `${e.channelName} · 품질 ${e.quality}/5`,
      date: e.publishedAt,
      url: e.url,
      tips: e.tips.map(t => ({
        text: t.text,
        textKo: t.textKo,
        autoApplicable: t.autoApplicable,
        fix: t.fix,
      })),
    };
  }

  private fromCuration(e: CurationEntry): DigestItem {
    return {
      id: e.id,
      source: 'curation',
      title: e.title,
      summary: e.content.slice(0, 200),
      date: e.createdAt,
      sourceUrl: e.sourceUrl,
      tips: [{
        text: e.content,
        textKo: e.content,
        autoApplicable: e.autoApplicable,
        fix: e.fix,
      }],
    };
  }

  private async loadState(): Promise<DigestState> {
    await ensureDir(getDataDir());
    return readJsonFile<DigestState>(this.stateFile, { digests: [], lastGenerated: '' });
  }

  private async saveState(state: DigestState): Promise<void> {
    await writeJsonFile(this.stateFile, state);
  }
}
