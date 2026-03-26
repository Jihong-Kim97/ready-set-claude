/**
 * Ready Set Claude — CLI Command: health
 * 설정 건강도 간단 체크
 */
import chalk from 'chalk';
import { ConfigManager } from '../../core/config-manager.js';
import { Optimizer } from '../../core/optimizer.js';
import { logger } from '../../utils/logger.js';

export async function healthCommand(): Promise<void> {
  logger.header('🏥 Ready Set Claude — 설정 건강도');

  const configManager = new ConfigManager();
  const optimizer = new Optimizer(configManager);
  const report = await optimizer.analyze();

  // 건강도 게이지 (큰 버전)
  const scoreColor = report.score >= 80 ? chalk.green : report.score >= 50 ? chalk.yellow : chalk.red;
  console.log(scoreColor.bold(`\n    ╔══════════════╗`));
  console.log(scoreColor.bold(`    ║  ${String(report.score).padStart(3)} / 100   ║`));
  console.log(scoreColor.bold(`    ╚══════════════╝`));

  const filled = Math.round(report.score / 5);
  const bar = scoreColor('█'.repeat(filled)) + chalk.dim('░'.repeat(20 - filled));
  console.log(`    [${bar}]\n`);

  // 요약
  console.log(`  ${chalk.green('✅')} 양호: ${report.ok.length}개`);
  console.log(`  ${chalk.yellow('⚠️')} 개선: ${report.warn.length}개`);
  console.log(`  ${chalk.red('❌')} 누락: ${report.error.length}개`);

  // 평가
  logger.blank();
  if (report.score >= 80) {
    logger.success('설정 상태가 양호합니다! 🎉');
  } else if (report.score >= 50) {
    logger.warn('개선할 부분이 있습니다.');
    console.log(chalk.dim('  → rsc optimize 로 최적화해보세요.'));
  } else {
    logger.error('설정이 부족합니다. 최적화가 필요합니다.');
    console.log(chalk.dim('  → rsc init 으로 초기 설정을 시작하세요.'));
  }
}
