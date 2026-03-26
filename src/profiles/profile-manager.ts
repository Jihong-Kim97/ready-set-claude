/**
 * Ready Set Claude — Profiles: 프로필 시스템
 * 사용 용도별 설정 프리셋 4종
 */
import { ConfigManager, type ClaudeSettings } from '../core/config-manager.js';
import { VersionManager } from '../core/version-manager.js';
import { readJsonFile, writeJsonFile, getDataDir, ensureDir } from '../utils/filesystem.js';
import { join } from 'path';

export interface Profile {
  id: string;
  name: string;
  nameKo: string;
  description: string;
  descriptionKo: string;
  settings: Partial<ClaudeSettings>;
  mcpServers: Record<string, { command: string; args?: string[]; env?: Record<string, string> }>;
  claudeMdSections: string[];
}

/** 내장 프로필 4종 */
export const BUILT_IN_PROFILES: Profile[] = [
  {
    id: 'full-stack-dev',
    name: 'Full-Stack Developer',
    nameKo: '풀스택 개발자',
    description: 'Optimized for web development (React, Node, DB)',
    descriptionKo: '웹 개발 최적화 (React, Node, DB)',
    settings: {
      permissions: {
        allow: [
          'Bash(npm *)', 'Bash(npx *)', 'Bash(git *)', 'Bash(node *)',
          'Bash(ls *)', 'Bash(cat *)', 'Bash(mkdir *)', 'Bash(cp *)',
        ],
        deny: ['Bash(rm -rf /)', 'Bash(sudo *)'],
      },
    },
    mcpServers: {
      'context7': { command: 'npx', args: ['-y', '@upstash/context7-mcp'] },
      'taskmaster': { command: 'npx', args: ['-y', 'task-master-ai'] },
    },
    claudeMdSections: [
      '## 코딩 컨벤션\n- TypeScript strict mode\n- ESLint + Prettier\n- 함수형 컴포넌트 선호\n- 의미 있는 변수명, 한국어 주석\n',
    ],
  },
  {
    id: 'data-science',
    name: 'Data Scientist',
    nameKo: '데이터 사이언티스트',
    description: 'Optimized for Python, Jupyter, data analysis',
    descriptionKo: 'Python, Jupyter, 데이터 분석 최적화',
    settings: {
      permissions: {
        allow: [
          'Bash(python *)', 'Bash(pip *)', 'Bash(jupyter *)',
          'Bash(git *)', 'Bash(ls *)', 'Bash(cat *)',
        ],
        deny: ['Bash(rm -rf /)', 'Bash(sudo *)'],
      },
    },
    mcpServers: {
      'context7': { command: 'npx', args: ['-y', '@upstash/context7-mcp'] },
    },
    claudeMdSections: [
      '## 코딩 컨벤션\n- Python 3.10+\n- Type hints 사용\n- Docstring (Google style)\n- pandas, numpy 활용\n',
    ],
  },
  {
    id: 'devops',
    name: 'DevOps Engineer',
    nameKo: 'DevOps 엔지니어',
    description: 'Optimized for CI/CD, Docker, cloud infra',
    descriptionKo: 'CI/CD, Docker, 클라우드 인프라 최적화',
    settings: {
      permissions: {
        allow: [
          'Bash(docker *)', 'Bash(git *)', 'Bash(terraform *)',
          'Bash(kubectl *)', 'Bash(ls *)', 'Bash(cat *)',
        ],
        deny: ['Bash(rm -rf /)', 'Bash(sudo *)'],
      },
    },
    mcpServers: {
      'context7': { command: 'npx', args: ['-y', '@upstash/context7-mcp'] },
    },
    claudeMdSections: [
      '## 코딩 컨벤션\n- IaC (Terraform/Pulumi)\n- Docker multi-stage builds\n- GitHub Actions CI/CD\n- 보안 스캔 필수\n',
    ],
  },
  {
    id: 'content-creator',
    name: 'Content Creator',
    nameKo: '콘텐츠 크리에이터',
    description: 'Optimized for writing, marketing, SEO',
    descriptionKo: '글쓰기, 마케팅, SEO 최적화',
    settings: {
      permissions: {
        allow: ['Bash(git *)', 'Bash(ls *)', 'Bash(cat *)'],
        deny: ['Bash(rm *)', 'Bash(sudo *)'],
      },
    },
    mcpServers: {
      'tavily': { command: 'npx', args: ['-y', 'tavily-mcp'], env: { TAVILY_API_KEY: '' } },
    },
    claudeMdSections: [
      '## 작성 가이드\n- 한국어 톤: 친근하면서 전문적\n- SEO 키워드 자연스럽게 포함\n- 짧은 문단, 소제목 활용\n- CTA 포함\n',
    ],
  },
];

export class ProfileManager {
  private configManager: ConfigManager;
  private customProfilesFile: string;

  constructor(configManager: ConfigManager) {
    this.configManager = configManager;
    this.customProfilesFile = join(getDataDir(), 'custom-profiles.json');
  }

  /** 모든 프로필 (내장 + 커스텀) */
  async listAll(): Promise<Profile[]> {
    await ensureDir(getDataDir());
    const custom = await readJsonFile<Profile[]>(this.customProfilesFile, []);
    return [...BUILT_IN_PROFILES, ...custom];
  }

  /** ID로 프로필 찾기 */
  async getById(id: string): Promise<Profile | undefined> {
    const all = await this.listAll();
    return all.find(p => p.id === id);
  }

  /** 프로필 적용 */
  async apply(profileId: string): Promise<{ applied: string[] }> {
    const profile = await this.getById(profileId);
    if (!profile) throw new Error(`프로필 "${profileId}"를 찾을 수 없습니다.`);

    const applied: string[] = [];

    // 1. 자동 백업
    const vm = new VersionManager(this.configManager);
    await vm.save(`자동백업_프로필_${profileId}`, true);

    // 2. settings.json 병합
    if (profile.settings && Object.keys(profile.settings).length > 0) {
      await this.configManager.mergeAndWriteGlobalSettings(profile.settings as ClaudeSettings);
      applied.push('settings.json 병합');
    }

    // 3. MCP 서버 추가
    if (Object.keys(profile.mcpServers).length > 0) {
      const mcpConfig = await this.configManager.getMcpConfig() || { mcpServers: {} };
      if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};
      for (const [name, config] of Object.entries(profile.mcpServers)) {
        if (!mcpConfig.mcpServers[name]) {
          mcpConfig.mcpServers[name] = config;
          applied.push(`MCP: ${name}`);
        }
      }
      await this.configManager.writeMcpConfig(mcpConfig);
    }

    // 4. CLAUDE.md 섹션 추가
    for (const section of profile.claudeMdSections) {
      await this.configManager.appendProjectClaudeMd('\n' + section);
      applied.push('CLAUDE.md 섹션 추가');
    }

    await vm.save(`프로필_${profileId}_적용`, true);
    return { applied };
  }

  /** 커스텀 프로필 저장 */
  async saveCustom(profile: Profile): Promise<void> {
    await ensureDir(getDataDir());
    const custom = await readJsonFile<Profile[]>(this.customProfilesFile, []);
    const idx = custom.findIndex(p => p.id === profile.id);
    if (idx >= 0) custom[idx] = profile;
    else custom.push(profile);
    await writeJsonFile(this.customProfilesFile, custom);
  }
}
