/**
 * Ready Set Claude — Generators: CLAUDE.md
 * 프로젝트 분석 기반 CLAUDE.md 자동 생성
 */
import { readdir, stat } from 'fs/promises';
import { join, extname } from 'path';
import { fileExists, readJsonFile, readTextFile } from '../utils/filesystem.js';

interface ProjectAnalysis {
  name: string;
  type: string;
  languages: string[];
  frameworks: string[];
  hasTests: boolean;
  hasCi: boolean;
  packageManager: string | null;
  structure: string[];
}

export class ClaudeMdGenerator {
  private projectDir: string;

  constructor(projectDir: string = process.cwd()) {
    this.projectDir = projectDir;
  }

  /** 프로젝트 분석 후 CLAUDE.md 생성 */
  async generate(): Promise<string> {
    const analysis = await this.analyzeProject();
    return this.buildClaudeMd(analysis);
  }

  /** 프로젝트 구조 분석 */
  private async analyzeProject(): Promise<ProjectAnalysis> {
    const name = this.projectDir.split(/[/\\]/).pop() || 'project';
    const languages: string[] = [];
    const frameworks: string[] = [];
    let hasTests = false;
    let hasCi = false;
    let packageManager: string | null = null;
    let type = '일반';

    // package.json 분석
    const pkgPath = join(this.projectDir, 'package.json');
    if (await fileExists(pkgPath)) {
      const pkg = await readJsonFile<Record<string, unknown>>(pkgPath, {});
      packageManager = 'npm';
      languages.push('TypeScript/JavaScript');

      const deps = {
        ...(pkg.dependencies as Record<string, string> || {}),
        ...(pkg.devDependencies as Record<string, string> || {}),
      };

      if (deps['next']) { frameworks.push('Next.js'); type = '풀스택 웹'; }
      if (deps['react']) frameworks.push('React');
      if (deps['vue']) { frameworks.push('Vue'); type = '프론트엔드'; }
      if (deps['express'] || deps['fastify'] || deps['koa']) { frameworks.push('Node.js 서버'); type = '백엔드'; }
      if (deps['vitest'] || deps['jest'] || deps['mocha']) hasTests = true;
      if (deps['typescript']) languages.push('TypeScript');
    }

    // Python 프로젝트
    if (await fileExists(join(this.projectDir, 'requirements.txt')) ||
        await fileExists(join(this.projectDir, 'pyproject.toml'))) {
      languages.push('Python');
      packageManager = packageManager || 'pip';

      const pyproject = await readTextFile(join(this.projectDir, 'pyproject.toml'));
      if (pyproject.includes('django')) { frameworks.push('Django'); type = '백엔드'; }
      if (pyproject.includes('fastapi')) { frameworks.push('FastAPI'); type = 'API 서버'; }
      if (pyproject.includes('langchain') || pyproject.includes('langgraph')) {
        frameworks.push('LangChain/LangGraph');
        type = 'AI 에이전트';
      }
      if (pyproject.includes('pytest')) hasTests = true;
    }

    // CI 확인
    if (await fileExists(join(this.projectDir, '.github', 'workflows'))) hasCi = true;

    // 프로젝트 구조 수집 (1단계만)
    const structure = await this.getTopLevelStructure();

    return { name, type, languages, frameworks, hasTests, hasCi, packageManager, structure };
  }

  /** 상위 디렉토리 구조 */
  private async getTopLevelStructure(): Promise<string[]> {
    try {
      const entries = await readdir(this.projectDir, { withFileTypes: true });
      return entries
        .filter(e => !e.name.startsWith('.') && e.name !== 'node_modules' && e.name !== 'dist')
        .slice(0, 20)
        .map(e => e.isDirectory() ? `${e.name}/` : e.name);
    } catch {
      return [];
    }
  }

  /** CLAUDE.md 마크다운 빌드 */
  private buildClaudeMd(analysis: ProjectAnalysis): string {
    const sections: string[] = [];

    // 헤더
    sections.push(`# ${analysis.name}\n`);
    sections.push(`> 이 파일은 Ready Set Claude에 의해 자동 생성되었습니다.\n`);

    // 프로젝트 개요
    sections.push(`## 프로젝트 개요\n`);
    sections.push(`- **유형**: ${analysis.type}`);
    if (analysis.languages.length) {
      sections.push(`- **언어**: ${analysis.languages.join(', ')}`);
    }
    if (analysis.frameworks.length) {
      sections.push(`- **프레임워크**: ${analysis.frameworks.join(', ')}`);
    }
    if (analysis.packageManager) {
      sections.push(`- **패키지 매니저**: ${analysis.packageManager}`);
    }
    sections.push('');

    // 프로젝트 구조
    if (analysis.structure.length > 0) {
      sections.push(`## 프로젝트 구조\n`);
      sections.push('```');
      for (const item of analysis.structure) {
        sections.push(item);
      }
      sections.push('```\n');
    }

    // 코딩 컨벤션
    sections.push(`## 코딩 컨벤션\n`);
    sections.push(`- 한국어 주석 선호`);
    if (analysis.languages.includes('TypeScript')) {
      sections.push(`- TypeScript strict 모드 사용`);
      sections.push(`- 함수에 명시적 반환 타입 선언`);
    }
    sections.push(`- 의미 있는 변수명 사용`);
    sections.push('');

    // 테스트
    if (analysis.hasTests) {
      sections.push(`## 테스트\n`);
      sections.push(`- 테스트 프레임워크 설치됨`);
      sections.push(`- 새 기능 구현 시 테스트 작성 필수`);
      sections.push('');
    }

    // 주의사항
    sections.push(`## 주의사항\n`);
    sections.push(`- 기존 코드 스타일 유지`);
    sections.push(`- 변경 전 영향 범위 확인`);
    sections.push(`- 큰 변경 시 단계별 접근`);

    return sections.join('\n');
  }
}
