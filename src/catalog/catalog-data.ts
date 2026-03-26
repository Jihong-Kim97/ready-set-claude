/**
 * Ready Set Claude — Catalog: Skills/MCP/Repos 데이터
 * LinkedIn 25선 기반 + 확장
 */

export type CatalogCategory = 'official' | 'dev' | 'marketing' | 'seo' | 'brand' | 'knowledge' | 'mcp' | 'agent' | 'search' | 'data' | 'devtool' | 'collection' | 'feed';

export interface CatalogItem {
  id: string;
  name: string;
  category: CatalogCategory;
  type: 'skill' | 'mcp' | 'repo';
  description: string;
  descriptionKo: string;
  url: string;
  stars?: string;
  installCmd?: string;
  mcpConfig?: { command: string; args?: string[]; env?: Record<string, string> };
}

export const CATALOG: CatalogItem[] = [
  // ─── Part 1: Skills & MCP ───

  // 공식
  {
    id: 'anthropic-official',
    name: 'Anthropic Official Skills',
    category: 'official',
    type: 'skill',
    description: 'Official Claude Code skills from Anthropic',
    descriptionKo: '엔트로픽 공식 스킬 세트',
    url: 'https://github.com/anthropics/claude-code-skills',
  },

  // Dev & Engineering
  {
    id: 'superpowers',
    name: 'Superpowers',
    category: 'dev',
    type: 'skill',
    description: '20+ practical skills: TDD, debugging, execution pipelines',
    descriptionKo: '20+ 실전 스킬: TDD, 디버깅, 실행 파이프라인',
    url: 'https://github.com/NickBaynham/superpowers',
    stars: '96k+',
  },

  // Marketing & SEO
  {
    id: 'marketing-skills',
    name: 'Marketing Skills',
    category: 'marketing',
    type: 'skill',
    description: 'CRO, copywriting, SEO, email sequences and 20+ skills',
    descriptionKo: 'CRO, 카피라이팅, SEO, 이메일 시퀀스 등 20+',
    url: 'https://github.com/corey-haines/marketing-skills',
  },
  {
    id: 'claude-seo',
    name: 'Claude SEO',
    category: 'seo',
    type: 'skill',
    description: 'Site audit, schema validation, 12 sub-skills',
    descriptionKo: '사이트 전체 감사, 스키마 검증 12개 하위 스킬',
    url: 'https://github.com/nicobailon/claude-seo',
  },
  {
    id: 'brand-guidelines',
    name: 'Brand Guidelines',
    category: 'brand',
    type: 'skill',
    description: 'Encode your brand as a skill, auto-apply everywhere',
    descriptionKo: '브랜드를 스킬로 인코딩, 모든 곳에 자동 적용',
    url: 'https://github.com/anthropics/brand-guidelines-skill',
  },

  // Knowledge & Learning
  {
    id: 'notebooklm-integration',
    name: 'NotebookLM Integration',
    category: 'knowledge',
    type: 'skill',
    description: 'Claude + NotebookLM: summaries, mind maps, flash cards',
    descriptionKo: 'Claude + NotebookLM 연결. 요약, 마인드맵, 플래시카드',
    url: 'https://github.com/nicobailon/notebooklm-skill',
  },
  {
    id: 'obsidian-skills',
    name: 'Obsidian Skills',
    category: 'knowledge',
    type: 'skill',
    description: 'Auto-tagging, auto-linking by Obsidian CEO',
    descriptionKo: 'Obsidian CEO가 만든 스킬. 자동 태깅, 자동 링킹',
    url: 'https://github.com/kepano/obsidian-claude-skills',
  },

  // MCP Servers
  {
    id: 'tavily',
    name: 'Tavily',
    category: 'mcp',
    type: 'mcp',
    description: 'AI agent search engine: search, extract, crawl, map',
    descriptionKo: 'AI 에이전트용 구조화 검색엔진 (search, extract, crawl, map)',
    url: 'https://github.com/tavily-ai/tavily-mcp',
    mcpConfig: { command: 'npx', args: ['-y', 'tavily-mcp'], env: { TAVILY_API_KEY: '' } },
  },
  {
    id: 'context7',
    name: 'Context7',
    category: 'mcp',
    type: 'mcp',
    description: 'Inject latest library docs into LLM context. "use context7" is all you need',
    descriptionKo: '최신 라이브러리 문서를 LLM 컨텍스트에 주입. "use context7" 한 줄로 끝',
    url: 'https://github.com/upstash/context7',
    mcpConfig: { command: 'npx', args: ['-y', '@upstash/context7-mcp'] },
  },
  {
    id: 'taskmaster',
    name: 'Task Master',
    category: 'mcp',
    type: 'mcp',
    description: 'PRD → structured tasks with dependencies → Claude executes one by one',
    descriptionKo: 'PRD 투입 → 의존성 있는 구조화 태스크 → Claude가 하나씩 실행',
    url: 'https://github.com/eyaltoledano/claude-task-master',
    mcpConfig: { command: 'npx', args: ['-y', 'task-master-ai'] },
  },
  {
    id: 'codebase-memory',
    name: 'Codebase Memory MCP',
    category: 'mcp',
    type: 'mcp',
    description: 'Codebase → persistent knowledge graph',
    descriptionKo: '코드베이스 → 영구 지식 그래프',
    url: 'https://github.com/nicobailon/codebase-memory-mcp',
    mcpConfig: { command: 'npx', args: ['-y', 'codebase-memory-mcp'] },
  },

  // ─── Part 2: GitHub Repos ───

  // Agent Frameworks
  {
    id: 'openclaw',
    name: 'OpenClaw',
    category: 'agent',
    type: 'repo',
    description: 'Viral AI agents that write their own skills',
    descriptionKo: '바이럴 AI 에이전트. 자체 스킬 작성',
    url: 'https://github.com/openclaw-ai/openclaw',
    stars: '210k+',
  },
  {
    id: 'langgraph',
    name: 'LangGraph',
    category: 'agent',
    type: 'repo',
    description: 'Graph-based agents, multi-agent orchestration',
    descriptionKo: '그래프 기반 에이전트. 멀티에이전트 오케스트레이션',
    url: 'https://github.com/langchain-ai/langgraph',
    stars: '26.8k',
  },
  {
    id: 'owl',
    name: 'OWL',
    category: 'agent',
    type: 'repo',
    description: 'Multi-agent cooperation, GAIA benchmark #1',
    descriptionKo: '멀티에이전트 협력. GAIA 벤치마크 1위',
    url: 'https://github.com/camel-ai/owl',
  },

  // Search & Data
  {
    id: 'gpt-researcher',
    name: 'GPT Researcher',
    category: 'search',
    type: 'repo',
    description: 'Autonomous research → auto-generated reports',
    descriptionKo: '자율 리서치 → 보고서 자동 생성',
    url: 'https://github.com/assafelovic/gpt-researcher',
  },
  {
    id: 'firecrawl',
    name: 'Firecrawl',
    category: 'search',
    type: 'repo',
    description: 'Website → LLM training data conversion',
    descriptionKo: '웹사이트 → LLM 학습용 데이터 변환',
    url: 'https://github.com/mendableai/firecrawl',
  },
  {
    id: 'vanna-ai',
    name: 'Vanna AI',
    category: 'data',
    type: 'repo',
    description: 'Natural language → SQL conversion',
    descriptionKo: '자연어 → SQL 변환',
    url: 'https://github.com/vanna-ai/vanna',
  },

  // Dev Tools
  {
    id: 'spec-kit',
    name: 'Spec Kit',
    category: 'devtool',
    type: 'repo',
    description: 'Spec-driven development: write spec → AI generates code',
    descriptionKo: '스펙 기반 개발. 스펙 작성 → AI가 코드 생성',
    url: 'https://github.com/spec-kit/spec-kit',
    stars: '50k+',
  },

  // Curated Collections
  {
    id: 'awesome-claude-skills',
    name: 'Awesome Claude Skills',
    category: 'collection',
    type: 'repo',
    description: 'Curated list of Claude skills',
    descriptionKo: '큐레이션된 Claude Skills 모음',
    url: 'https://github.com/nicobailon/awesome-claude-skills',
    stars: '22k+',
  },
  {
    id: 'awesome-agent',
    name: 'Awesome Agent',
    category: 'collection',
    type: 'repo',
    description: '100+ open-source agent tools',
    descriptionKo: '100+ 오픈소스 에이전트 도구 모음',
    url: 'https://github.com/e2b-dev/awesome-agent',
  },
  {
    id: 'magi-archive',
    name: 'MAGI//ARCHIVE',
    category: 'feed',
    type: 'repo',
    description: 'Daily updated AI repo feed',
    descriptionKo: '매일 업데이트되는 AI 레포 피드',
    url: 'https://github.com/magi-archive/magi',
  },

  // ─── Part 3: 주목할 신규 레포 ───

  {
    id: 'gstack',
    name: 'gstack',
    category: 'agent',
    type: 'repo',
    description: 'Claude Code as a virtual engineering team',
    descriptionKo: 'Claude Code를 가상 엔지니어링 팀으로',
    url: 'https://github.com/gstack-dev/gstack',
  },
  {
    id: 'cmux',
    name: 'cmux',
    category: 'agent',
    type: 'repo',
    description: 'Run multiple Claude agents in parallel',
    descriptionKo: '여러 Claude 에이전트 병렬 실행',
    url: 'https://github.com/cmux-dev/cmux',
  },
  {
    id: 'figaro',
    name: 'figaro',
    category: 'agent',
    type: 'repo',
    description: 'Desktop agent fleet orchestration',
    descriptionKo: '데스크탑에서 Claude 에이전트 함대 오케스트레이션',
    url: 'https://github.com/figaro-ai/figaro',
  },
  {
    id: 'claude-squad',
    name: 'claude-squad',
    category: 'agent',
    type: 'repo',
    description: 'Terminal parallel agent sessions',
    descriptionKo: '터미널 에이전트 병렬 세션 관리',
    url: 'https://github.com/smtg-ai/claude-squad',
  },
];

/** 타입별 필터 */
export function getByType(type: CatalogItem['type']): CatalogItem[] {
  return CATALOG.filter(item => item.type === type);
}

/** 카테고리별 필터 */
export function getByCategory(category: CatalogCategory): CatalogItem[] {
  return CATALOG.filter(item => item.category === category);
}

/** 키워드 검색 */
export function searchCatalog(query: string): CatalogItem[] {
  const q = query.toLowerCase();
  return CATALOG.filter(item =>
    item.name.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q) ||
    item.descriptionKo.includes(q) ||
    item.category.includes(q)
  );
}

/** ID로 찾기 */
export function getById(id: string): CatalogItem | undefined {
  return CATALOG.find(item => item.id === id);
}
