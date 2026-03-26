/**
 * Ready Set Claude — Updater: YouTube Collector
 * Supadata API로 Claude Code 관련 유튜브 영상 자막 분석
 */
import { readJsonFile, writeJsonFile, ensureDir, getDataDir } from '../utils/filesystem.js';
import { join } from 'path';

export interface YouTubeEntry {
  id: string;
  videoId: string;
  title: string;
  channelName: string;
  publishedAt: string;
  url: string;
  tips: YouTubeTip[];
  quality: number; // 1~5 품질 점수
  read: boolean;
}

export interface YouTubeTip {
  text: string;
  textKo: string;
  category: 'setting' | 'mcp' | 'workflow' | 'trick' | 'general';
  autoApplicable: boolean;
  fix?: {
    type: 'mcp_add' | 'json_merge' | 'file_create' | 'claude_md_append' | 'custom';
    data: unknown;
    target?: string;
  };
}

interface CollectorState {
  lastCollected: string;
  entries: YouTubeEntry[];
  apiKey: string;
}

const SEARCH_QUERIES = [
  'claude code tips',
  'claude code setup',
  'claude code MCP',
  'claude code skills',
  'claude code workflow',
];

export class YouTubeCollector {
  private stateFile: string;

  constructor() {
    this.stateFile = join(getDataDir(), 'youtube-state.json');
  }

  /** API 키 설정 */
  async setApiKey(key: string): Promise<void> {
    const state = await this.loadState();
    state.apiKey = key;
    await this.saveState(state);
  }

  /** Supadata API로 영상 수집 + 자막 분석 */
  async collect(): Promise<YouTubeEntry[]> {
    const state = await this.loadState();

    if (!state.apiKey) {
      return [];
    }

    const newEntries: YouTubeEntry[] = [];

    for (const query of SEARCH_QUERIES) {
      try {
        // YouTube 검색 (Supadata transcript endpoint)
        const searchUrl = `https://api.supadata.ai/v1/youtube/search?query=${encodeURIComponent(query)}&limit=5`;
        const searchRes = await fetch(searchUrl, {
          headers: { 'x-api-key': state.apiKey },
        });

        if (!searchRes.ok) continue;
        const results = await searchRes.json() as Array<{
          videoId: string; title: string; channelName: string; publishedAt: string;
        }>;

        for (const video of results) {
          if (state.entries.some(e => e.videoId === video.videoId)) continue;

          // 자막 가져오기
          const transcript = await this.getTranscript(video.videoId, state.apiKey);
          if (!transcript) continue;

          const tips = this.extractTips(transcript);
          const quality = this.assessQuality(tips, transcript);

          if (quality < 2) continue; // 품질 필터링

          newEntries.push({
            id: `yt:${video.videoId}`,
            videoId: video.videoId,
            title: video.title,
            channelName: video.channelName,
            publishedAt: video.publishedAt,
            url: `https://youtube.com/watch?v=${video.videoId}`,
            tips,
            quality,
            read: false,
          });
        }
      } catch {
        // API 오류 무시
      }
    }

    if (newEntries.length > 0) {
      state.entries = [...newEntries, ...state.entries].slice(0, 200);
      state.lastCollected = new Date().toISOString();
      await this.saveState(state);
    }

    return newEntries;
  }

  /** 안 읽은 항목 */
  async getUnread(): Promise<YouTubeEntry[]> {
    const state = await this.loadState();
    return state.entries.filter(e => !e.read);
  }

  async getAll(): Promise<YouTubeEntry[]> {
    const state = await this.loadState();
    return state.entries;
  }

  async markRead(id: string): Promise<void> {
    const state = await this.loadState();
    const entry = state.entries.find(e => e.id === id);
    if (entry) { entry.read = true; await this.saveState(state); }
  }

  /** Supadata 자막 가져오기 */
  private async getTranscript(videoId: string, apiKey: string): Promise<string | null> {
    try {
      const url = `https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}&lang=en`;
      const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
      if (!res.ok) return null;
      const data = await res.json() as { content?: string; transcript?: Array<{ text: string }> };
      if (data.content) return data.content;
      if (data.transcript) return data.transcript.map(t => t.text).join(' ');
      return null;
    } catch {
      return null;
    }
  }

  /** 자막에서 tip 추출 */
  private extractTips(transcript: string): YouTubeTip[] {
    const tips: YouTubeTip[] = [];
    const lower = transcript.toLowerCase();

    // MCP 관련 팁
    if (/mcp\s+server|\.mcp\.json/i.test(lower)) {
      tips.push({ text: 'MCP server configuration mentioned', textKo: 'MCP 서버 설정 관련 내용', category: 'mcp', autoApplicable: false });
    }

    // CLAUDE.md 관련
    if (/claude\.md|claude\s+md/i.test(lower)) {
      tips.push({ text: 'CLAUDE.md tips', textKo: 'CLAUDE.md 활용법', category: 'setting', autoApplicable: false });
    }

    // Settings 관련
    if (/settings\.json|permission|allow|deny/i.test(lower)) {
      tips.push({ text: 'Settings configuration', textKo: '설정 파일 활용', category: 'setting', autoApplicable: false });
    }

    // Hooks 관련
    if (/hook|pre.?tool|post.?tool/i.test(lower)) {
      tips.push({ text: 'Hooks automation', textKo: 'Hooks 자동화', category: 'workflow', autoApplicable: false });
    }

    // Skills
    if (/skill|\.claude\/commands/i.test(lower)) {
      tips.push({ text: 'Skills/Commands usage', textKo: '스킬/명령어 활용', category: 'workflow', autoApplicable: false });
    }

    // Workflow tricks
    if (/workflow|pipeline|orchestrat/i.test(lower)) {
      tips.push({ text: 'Workflow patterns', textKo: '워크플로우 패턴', category: 'workflow', autoApplicable: false });
    }

    return tips;
  }

  /** 품질 평가 (1~5) */
  private assessQuality(tips: YouTubeTip[], transcript: string): number {
    let score = 1;
    if (tips.length >= 3) score++;
    if (tips.length >= 5) score++;
    if (transcript.length > 3000) score++;
    if (tips.some(t => t.category === 'setting' || t.category === 'mcp')) score++;
    return Math.min(score, 5);
  }

  private async loadState(): Promise<CollectorState> {
    await ensureDir(getDataDir());
    return readJsonFile<CollectorState>(this.stateFile, { lastCollected: '', entries: [], apiKey: '' });
  }

  private async saveState(state: CollectorState): Promise<void> {
    await writeJsonFile(this.stateFile, state);
  }
}
