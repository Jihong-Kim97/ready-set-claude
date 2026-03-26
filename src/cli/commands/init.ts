/**
 * Ready Set Claude — CLI Command: init
 * 초기 설정 위자드
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { ConfigManager } from '../../core/config-manager.js';
import { ClaudeMdGenerator } from '../../generators/claude-md.js';
import { VersionManager } from '../../core/version-manager.js';
import { Optimizer } from '../../core/optimizer.js';
import { logger } from '../../utils/logger.js';
import { fileExists } from '../../utils/filesystem.js';
import { join } from 'path';

export async function initCommand(): Promise<void> {
  logger.header('🚀 Ready Set Claude — 초기 설정 위자드');

  const configManager = new ConfigManager();

  // Claude Code 설치 확인
  const installed = await configManager.isClaudeInstalled();
  if (!installed) {
    logger.error('Claude Code가 설치되어 있지 않습니다.');
    logger.info('설치: npm install -g @anthropic-ai/claude-code');
    return;
  }
  logger.success('Claude Code 감지됨');

  // 프로젝트 디렉토리 확인
  const projectDir = process.cwd();
  logger.info(`프로젝트 디렉토리: ${chalk.cyan(projectDir)}`);

  // CLAUDE.md 확인 및 생성
  const claudeMdPath = join(projectDir, 'CLAUDE.md');
  const hasClaudeMd = await fileExists(claudeMdPath);

  if (!hasClaudeMd) {
    const { createClaudeMd } = await inquirer.prompt([{
      type: 'confirm',
      name: 'createClaudeMd',
      message: 'CLAUDE.md가 없습니다. 자동 생성하시겠습니까?',
      default: true,
    }]);

    if (createClaudeMd) {
      const generator = new ClaudeMdGenerator(projectDir);
      const content = await generator.generate();
      await configManager.writeProjectClaudeMd(content);
      logger.success('CLAUDE.md 생성 완료');
      console.log(chalk.dim('  생성된 내용을 확인하고 필요에 맞게 수정하세요.'));
    }
  } else {
    logger.success('CLAUDE.md 이미 존재함');
  }

  // 현재 설정 스냅샷 저장
  const versionManager = new VersionManager(configManager);
  const { saveSnapshot } = await inquirer.prompt([{
    type: 'confirm',
    name: 'saveSnapshot',
    message: '현재 설정을 초기 스냅샷으로 저장하시겠습니까?',
    default: true,
  }]);

  if (saveSnapshot) {
    const entry = await versionManager.save('초기 설정', false);
    logger.success(`스냅샷 저장: ${entry.id} (${entry.files.length}개 파일)`);
  }

  // 설정 분석 실행
  const { runOptimize } = await inquirer.prompt([{
    type: 'confirm',
    name: 'runOptimize',
    message: '설정 분석을 바로 실행하시겠습니까?',
    default: true,
  }]);

  if (runOptimize) {
    const optimizer = new Optimizer(configManager);
    const report = await optimizer.analyze();

    logger.blank();
    logger.header(`🔍 설정 분석 결과 — 건강도 ${report.score}/100`);

    if (report.ok.length > 0) {
      console.log(chalk.green.bold(`\n✅ 양호 (${report.ok.length}개)`));
      for (const item of report.ok) {
        logger.item('ok', item.messageKo);
      }
    }

    if (report.warn.length > 0) {
      console.log(chalk.yellow.bold(`\n⚠️ 개선 가능 (${report.warn.length}개)`));
      for (const item of report.warn) {
        logger.item('warn', item.messageKo);
      }
    }

    if (report.error.length > 0) {
      console.log(chalk.red.bold(`\n❌ 권장 설정 (${report.error.length}개)`));
      for (const item of report.error) {
        logger.item('error', item.messageKo);
      }
    }
  }

  // 완료
  logger.blank();
  logger.header('✨ 초기 설정 완료');
  console.log(chalk.dim('  다음 명령어를 사용해보세요:'));
  console.log(`  ${chalk.cyan('rsc optimize')}    설정 최적화`);
  console.log(`  ${chalk.cyan('rsc health')}      건강도 체크`);
  console.log(`  ${chalk.cyan('rsc version list')} 버전 관리`);
  console.log(`  ${chalk.cyan('rsc --help')}      전체 명령어`);
}
