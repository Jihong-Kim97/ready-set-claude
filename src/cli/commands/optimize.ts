/**
 * Ready Set Claude — CLI Command: optimize
 * 설정 분석·최적화 제안 + 전체 자동 적용
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { ConfigManager, type ClaudeSettings } from '../../core/config-manager.js';
import { Optimizer, type AnalysisReport, type AnalysisItem } from '../../core/optimizer.js';
import { VersionManager } from '../../core/version-manager.js';
import { ClaudeMdGenerator } from '../../generators/claude-md.js';
import { logger } from '../../utils/logger.js';

export async function optimizeCommand(options: { apply?: boolean }): Promise<void> {
  logger.header('🔍 Ready Set Claude — 설정 분석');

  const configManager = new ConfigManager();
  const optimizer = new Optimizer(configManager);
  const report = await optimizer.analyze();

  printReport(report);

  // 적용 가능 항목
  const fixableItems = [...report.warn, ...report.error].filter(i => i.feature.fix);

  if (fixableItems.length === 0) {
    logger.blank();
    logger.success('모든 설정이 최적화되어 있습니다!');
    return;
  }

  logger.blank();
  console.log(chalk.bold(`🔧 자동 적용 가능: ${fixableItems.length}개`));
  for (const item of fixableItems) {
    const typeLabel = getFixTypeLabel(item.feature.fix!.type);
    console.log(`  • ${item.messageKo} ${chalk.dim(`(${typeLabel})`)}`);
  }

  // 적용 여부
  let shouldApply = options.apply ?? false;

  if (!shouldApply) {
    const { confirm } = await inquirer.prompt([{
      type: 'confirm',
      name: 'confirm',
      message: '최적화를 적용하시겠습니까?',
      default: false,
    }]);
    shouldApply = confirm;
  }

  if (shouldApply) {
    // 자동 백업
    const versionManager = new VersionManager(configManager);
    const backup = await versionManager.save(
      `자동백업_${new Date().toISOString().split('T')[0]}`,
      true
    );
    logger.success(`적용 전 자동 스냅샷 저장: ${backup.id}`);

    // 각 항목 적용
    for (const item of fixableItems) {
      await applyFix(item, configManager);
    }

    // 적용 후 스냅샷
    await versionManager.save(
      `최적화_${new Date().toISOString().split('T')[0]}`,
      true
    );

    // 적용 후 재분석
    const newReport = await optimizer.analyze();
    logger.blank();
    logger.success(`최적화 적용 완료! 건강도: ${report.score} → ${newReport.score}/100`);
  }
}

/** 개별 fix 적용 */
async function applyFix(item: AnalysisItem, cm: ConfigManager): Promise<void> {
  const fix = item.feature.fix;
  if (!fix) return;

  try {
    switch (fix.type) {
      case 'mcp_add': {
        if (!fix.target) break;
        const mcpConfig = await cm.getMcpConfig() || { mcpServers: {} };
        if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};
        mcpConfig.mcpServers[fix.target] = fix.data as { command: string; args?: string[] };
        await cm.writeMcpConfig(mcpConfig);
        logger.success(`MCP 서버 추가: ${fix.target}`);

        // 환경 변수 안내
        const data = fix.data as { env?: Record<string, string> };
        if (data.env) {
          const keys = Object.keys(data.env).filter(k => !data.env![k]);
          if (keys.length > 0) {
            logger.tip(`${fix.target} 환경 변수 설정 필요:`);
            for (const k of keys) console.log(`    ${chalk.cyan(k)}=<your-api-key>`);
          }
        }
        break;
      }

      case 'json_merge': {
        await cm.mergeAndWriteGlobalSettings(fix.data as ClaudeSettings);
        logger.success(`설정 병합 완료: ${item.feature.nameKo}`);
        break;
      }

      case 'file_create': {
        if (!fix.target) break;
        await cm.writeProjectFile(fix.target, fix.data as string);
        logger.success(`파일 생성: ${fix.target}`);
        break;
      }

      case 'claude_md_append': {
        await cm.appendProjectClaudeMd(fix.data as string);
        logger.success(`CLAUDE.md 섹션 추가: ${item.feature.nameKo}`);
        break;
      }

      case 'custom': {
        if (fix.data === 'generate_claude_md') {
          const generator = new ClaudeMdGenerator(cm.getProjectDir());
          const content = await generator.generate();
          await cm.writeProjectClaudeMd(content);
          logger.success('CLAUDE.md 자동 생성 완료');
        }
        break;
      }
    }
  } catch (err) {
    logger.error(`적용 실패: ${item.feature.nameKo} — ${err}`);
  }
}

function getFixTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    mcp_add: 'MCP 추가',
    json_merge: '설정 병합',
    file_create: '파일 생성',
    claude_md_append: 'CLAUDE.md 추가',
    custom: '자동 생성',
  };
  return labels[type] || type;
}

function printReport(report: AnalysisReport): void {
  const scoreColor = report.score >= 80 ? chalk.green : report.score >= 50 ? chalk.yellow : chalk.red;
  console.log(scoreColor.bold(`\n  설정 건강도: ${report.score}/100`));
  const filled = Math.round(report.score / 5);
  const bar = scoreColor('█'.repeat(filled)) + chalk.dim('░'.repeat(20 - filled));
  console.log(`  [${bar}]`);

  if (report.ok.length > 0) {
    console.log(chalk.green.bold(`\n  ✅ 양호 (${report.ok.length}개)`));
    for (const item of report.ok) {
      logger.item('ok', item.messageKo);
    }
  }

  if (report.warn.length > 0) {
    console.log(chalk.yellow.bold(`\n  ⚠️ 개선 가능 (${report.warn.length}개)`));
    for (const item of report.warn) {
      logger.item('warn', item.messageKo);
    }
  }

  if (report.error.length > 0) {
    console.log(chalk.red.bold(`\n  ❌ 권장 설정 누락 (${report.error.length}개)`));
    for (const item of report.error) {
      logger.item('error', item.messageKo);
    }
  }
}
