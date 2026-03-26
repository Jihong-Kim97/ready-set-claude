/**
 * Ready Set Claude — Core: Feature Registry
 * Claude Code 전체 기능 레지스트리 — 최적화 엔진의 기준 데이터
 */

export type FeatureCategory = 'core' | 'settings' | 'mcp' | 'hooks' | 'commands' | 'skills' | 'agent';

export interface Feature {
  id: string;
  name: string;
  nameKo: string;
  category: FeatureCategory;
  description: string;
  descriptionKo: string;
  /** 이 기능 활성화 여부를 확인하는 방법 */
  check: FeatureCheck;
  /** 기능 활성화 시 적용할 변경사항 */
  fix?: FeatureFix;
  /** 중요도 1~10 */
  importance: number;
  /** 관련 문서 URL */
  docsUrl?: string;
}

export interface FeatureCheck {
  type: 'file_exists' | 'json_key' | 'mcp_server' | 'claude_md_section' | 'command_exists' | 'custom';
  /** file_exists: 파일 경로, json_key: "settings.json:key.path", mcp_server: 서버명 */
  target: string;
  /** custom 타입용 검증 함수명 */
  customFn?: string;
}

export interface FeatureFix {
  type: 'json_merge' | 'file_create' | 'mcp_add' | 'claude_md_append' | 'custom';
  /** json_merge: 병합할 객체, file_create: 파일 내용 등 */
  data: unknown;
  target?: string;
}

/** Claude Code 기능 레지스트리 */
export const FEATURE_REGISTRY: Feature[] = [
  // ─── Core: CLAUDE.md ───
  {
    id: 'claude-md-exists',
    name: 'CLAUDE.md file',
    nameKo: 'CLAUDE.md 파일',
    category: 'core',
    description: 'Project CLAUDE.md file for context',
    descriptionKo: '프로젝트 컨텍스트를 위한 CLAUDE.md 파일',
    check: { type: 'file_exists', target: 'CLAUDE.md' },
    fix: { type: 'custom', data: 'generate_claude_md' },
    importance: 10,
    docsUrl: 'https://docs.claude.com/claude-code/memory',
  },
  {
    id: 'claude-md-structure',
    name: 'CLAUDE.md has project structure section',
    nameKo: 'CLAUDE.md에 프로젝트 구조 섹션',
    category: 'core',
    description: 'Project structure section in CLAUDE.md improves cache hit rate',
    descriptionKo: 'CLAUDE.md에 프로젝트 구조 섹션이 있으면 캐시 히트율이 올라갑니다',
    check: { type: 'claude_md_section', target: '프로젝트 구조|Project Structure|## 구조' },
    fix: {
      type: 'claude_md_append',
      data: '\n## 프로젝트 구조\n\n```\n(프로젝트에 맞게 수정하세요)\n```\n',
    },
    importance: 8,
  },
  {
    id: 'claude-md-techstack',
    name: 'CLAUDE.md has tech stack section',
    nameKo: 'CLAUDE.md에 기술 스택 섹션',
    category: 'core',
    description: 'Tech stack section helps Claude choose correct APIs',
    descriptionKo: '기술 스택 섹션이 있으면 올바른 API를 선택합니다',
    check: { type: 'claude_md_section', target: '기술 스택|Tech Stack|## 스택' },
    fix: {
      type: 'claude_md_append',
      data: '\n## 기술 스택\n\n- 언어: (프로젝트에 맞게 수정)\n- 프레임워크: (프로젝트에 맞게 수정)\n- 패키지 매니저: npm\n',
    },
    importance: 7,
  },
  {
    id: 'claude-md-conventions',
    name: 'CLAUDE.md has coding conventions',
    nameKo: 'CLAUDE.md에 코딩 컨벤션',
    category: 'core',
    description: 'Coding conventions prevent inconsistent code style',
    descriptionKo: '코딩 컨벤션이 있으면 일관된 코드 스타일을 유지합니다',
    check: { type: 'claude_md_section', target: '코딩 컨벤션|Coding Convention|## 컨벤션|## 규칙' },
    fix: {
      type: 'claude_md_append',
      data: '\n## 코딩 컨벤션\n\n- 한국어 주석 선호\n- 의미 있는 변수명 사용\n- 함수는 단일 책임 원칙\n- 기존 코드 스타일 유지\n',
    },
    importance: 6,
  },

  // ─── Settings ───
  {
    id: 'settings-permissions',
    name: 'Permissions configured',
    nameKo: '권한 설정',
    category: 'settings',
    description: 'Tool permissions (allow/deny) are configured',
    descriptionKo: '도구 권한(allow/deny)이 설정되어 있습니다',
    check: { type: 'json_key', target: 'settings.json:permissions' },
    fix: {
      type: 'json_merge',
      data: {
        permissions: {
          allow: ['Bash(npm run *)', 'Bash(npx *)', 'Bash(git *)', 'Bash(ls *)', 'Bash(cat *)'],
          deny: ['Bash(rm -rf /)', 'Bash(sudo *)'],
        },
      },
    },
    importance: 5,
  },

  // ─── MCP ───
  {
    id: 'mcp-config-exists',
    name: 'MCP configuration',
    nameKo: 'MCP 설정 파일',
    category: 'mcp',
    description: '.mcp.json exists with at least one server',
    descriptionKo: '.mcp.json에 하나 이상의 MCP 서버가 설정되어 있습니다',
    check: { type: 'file_exists', target: '.mcp.json' },
    fix: {
      type: 'file_create',
      data: JSON.stringify({ mcpServers: {} }, null, 2),
      target: '.mcp.json',
    },
    importance: 7,
  },
  {
    id: 'mcp-context7',
    name: 'Context7 MCP',
    nameKo: 'Context7 MCP 서버',
    category: 'mcp',
    description: 'Context7 injects latest library docs into LLM context',
    descriptionKo: 'Context7은 최신 라이브러리 문서를 LLM 컨텍스트에 주입합니다',
    check: { type: 'mcp_server', target: 'context7' },
    fix: {
      type: 'mcp_add',
      data: { command: 'npx', args: ['-y', '@upstash/context7-mcp'] },
      target: 'context7',
    },
    importance: 8,
  },
  {
    id: 'mcp-tavily',
    name: 'Tavily MCP',
    nameKo: 'Tavily MCP 서버',
    category: 'mcp',
    description: 'Tavily provides structured web search for AI agents',
    descriptionKo: 'Tavily는 AI 에이전트용 구조화 검색을 제공합니다',
    check: { type: 'mcp_server', target: 'tavily' },
    fix: {
      type: 'mcp_add',
      data: { command: 'npx', args: ['-y', 'tavily-mcp'], env: { TAVILY_API_KEY: '' } },
      target: 'tavily',
    },
    importance: 6,
  },

  // ─── Hooks ───
  {
    id: 'hooks-configured',
    name: 'Hooks configured',
    nameKo: 'Hooks 설정',
    category: 'hooks',
    description: 'hooks.json exists for automated workflows',
    descriptionKo: 'hooks.json이 자동화 워크플로우를 위해 설정되어 있습니다',
    check: { type: 'file_exists', target: '.claude/hooks.json' },
    fix: {
      type: 'file_create',
      data: JSON.stringify({
        hooks: {
          PostToolUse: [{
            matcher: 'Write|Edit',
            hooks: [{ type: 'command', command: 'echo "파일 변경됨"' }],
          }],
        },
      }, null, 2),
      target: '.claude/hooks.json',
    },
    importance: 5,
  },

  // ─── Commands ───
  {
    id: 'custom-commands',
    name: 'Custom slash commands',
    nameKo: '커스텀 슬래시 명령어',
    category: 'commands',
    description: 'Custom commands for repetitive tasks',
    descriptionKo: '반복 작업을 위한 커스텀 명령어가 있습니다',
    check: { type: 'command_exists', target: '.claude/commands' },
    fix: {
      type: 'file_create',
      data: '이 프로젝트의 코드를 리뷰해줘. 버그, 성능 문제, 보안 취약점을 찾아서 보고해줘.',
      target: '.claude/commands/review.md',
    },
    importance: 4,
  },
];

/** 카테고리별 기능 그룹핑 */
export function getFeaturesByCategory(): Map<FeatureCategory, Feature[]> {
  const map = new Map<FeatureCategory, Feature[]>();
  for (const feature of FEATURE_REGISTRY) {
    const list = map.get(feature.category) || [];
    list.push(feature);
    map.set(feature.category, list);
  }
  return map;
}

/** ID로 기능 찾기 */
export function getFeatureById(id: string): Feature | undefined {
  return FEATURE_REGISTRY.find(f => f.id === id);
}
