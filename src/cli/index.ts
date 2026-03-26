#!/usr/bin/env node
/**
 * Ready Set Claude — CLI 엔트리포인트
 * Claude Code 최적화 + 자동 최신화 도구
 */
import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init.js';
import { optimizeCommand } from './commands/optimize.js';
import { healthCommand } from './commands/health.js';
import { versionCommand } from './commands/version.js';
import { dashboardCommand } from './commands/dashboard.js';
import { catalogCommand } from './commands/catalog.js';
import { digestCommand } from './commands/digest.js';
import { curateCommand } from './commands/curate.js';
import { profileCommand } from './commands/profile.js';

const program = new Command();

program
  .name('rsc')
  .description(chalk.bold('Ready Set Claude') + ' — Claude Code 최적화 + 자동 최신화 도구')
  .version('0.1.0');

// ─── 명령어 등록 ───
program
  .command('init')
  .description('🚀 초기 설정 위자드')
  .action(initCommand);

program
  .command('optimize')
  .description('🔍 현재 설정 분석·최적화 제안')
  .option('--apply', '최적화 바로 적용')
  .action(optimizeCommand);

program
  .command('health')
  .description('🏥 설정 건강도 체크')
  .action(healthCommand);

const versionCmd = program
  .command('version')
  .description('💾 설정 버전 관리');

versionCmd
  .command('save <name>')
  .description('현재 설정을 스냅샷으로 저장')
  .action((name: string) => versionCommand('save', { name }));

versionCmd
  .command('list')
  .description('저장된 버전 목록')
  .action(() => versionCommand('list', {}));

versionCmd
  .command('diff <a> <b>')
  .description('두 버전 비교 (또는 "current"와 비교)')
  .action((a: string, b: string) => versionCommand('diff', { a, b }));

versionCmd
  .command('restore <id>')
  .description('특정 버전으로 롤백')
  .action((id: string) => versionCommand('restore', { id }));

versionCmd
  .command('inspect <id>')
  .description('버전 세부 내용 보기')
  .action((id: string) => versionCommand('inspect', { id }));

program
  .command('dashboard')
  .description('🖥️ 웹 대시보드 열기')
  .option('-p, --port <port>', '포트 번호', '3847')
  .action(dashboardCommand);

const catalogCmd = program
  .command('catalog')
  .description('📚 Skills/MCP/Repos 카탈로그');

catalogCmd
  .command('list')
  .description('전체 카탈로그 목록')
  .action(() => catalogCommand());

catalogCmd
  .command('skills')
  .description('Skills만 보기')
  .action(() => catalogCommand('skills'));

catalogCmd
  .command('mcp')
  .description('MCP 서버만 보기')
  .action(() => catalogCommand('mcp'));

catalogCmd
  .command('repos')
  .description('GitHub Repos만 보기')
  .action(() => catalogCommand('repos'));

catalogCmd
  .command('search <query>')
  .description('키워드 검색')
  .action((query: string) => catalogCommand('search', query));

catalogCmd
  .command('install <id>')
  .description('항목 설치')
  .action((id: string) => catalogCommand('install', id));

program
  .command('digest [action]')
  .description('📰 다이제스트 (fetch|list|view)')
  .action((action?: string) => digestCommand(action));

program
  .command('curate [action]')
  .description('📌 수동 큐레이션 (add|list|remove)')
  .action((action?: string) => curateCommand(action));

program
  .command('profile [action] [id]')
  .description('👤 프로필 선택·적용')
  .action((action?: string, id?: string) => profileCommand(action, id));

// 명령어 없이 실행 시 도움말
if (process.argv.length <= 2) {
  console.log(chalk.bold.cyan(`
  ╔═══════════════════════════════════════════╗
  ║       🚀 Ready Set Claude v0.1.0         ║
  ║   Claude Code 최적화 + 자동 최신화 도구    ║
  ╚═══════════════════════════════════════════╝
  `));
  program.help();
}

program.parse();
