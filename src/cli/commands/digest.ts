/**
 * Ready Set Claude — CLI Command: digest
 * 다이제스트 보기 + 인터랙티브 적용
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { DigestGenerator, type Digest, type DigestItem, type DigestTip } from '../../updater/digest-generator.js';
import { ConfigManager, type ClaudeSettings } from '../../core/config-manager.js';
import { VersionManager } from '../../core/version-manager.js';
import { ClaudeMdGenerator } from '../../generators/claude-md.js';
import { logger } from '../../utils/logger.js';

export async function digestCommand(action?: string): Promise<void> {
  const generator = new DigestGenerator();

  if (action === 'fetch' || action === 'collect') {
    return handleFetch(generator);
  }

  if (action === 'list') {
    return handleList(generator);
  }

  // 기본: 최신 다이제스트 보기 + 인터랙티브 적용
  return handleView(generator);
}

async function handleFetch(generator: DigestGenerator): Promise<void> {
  logger.header('📡 정보 수집 중...');
  const digest = await generator.generate();
  logger.success(`수집 완료: ${digest.items.length}개 항목, ${digest.totalTips}개 팁`);
  if (digest.applicableTips > 0) {
    logger.tip(`자동 적용 가능한 팁: ${digest.applicableTips}개`);
    console.log(chalk.dim('  → rsc digest 로 확인하세요.'));
  }
}

async function handleList(generator: DigestGenerator): Promise<void> {
  logger.header('📋 다이제스트 목록');
  const digests = await generator.list();
  if (digests.length === 0) {
    logger.info('다이제스트가 없습니다. rsc digest fetch 로 수집하세요.');
    return;
  }
  for (const d of digests) {
    const date = new Date(d.generatedAt).toLocaleString('ko-KR');
    console.log(`  ${chalk.cyan(d.id.slice(0, 20))} ${date} · ${d.items.length}개 항목 · ${d.totalTips}개 팁`);
  }
}

async function handleView(generator: DigestGenerator): Promise<void> {
  logger.header('📰 Ready Set Claude — 다이제스트');

  let digest = await generator.getLatest();
  if (!digest || digest.items.length === 0) {
    logger.info('새 정보를 수집합니다...');
    digest = await generator.generate();
  }

  if (digest.items.length === 0) {
    logger.info('수집된 항목이 없습니다.');
    return;
  }

  // 소스별 그룹
  const sourceLabels: Record<string, string> = {
    changelog: '📢 Changelog', github: '🐙 GitHub', youtube: '🎬 YouTube', curation: '📌 큐레이션',
  };

  const bySource = new Map<string, DigestItem[]>();
  for (const item of digest.items) {
    const list = bySource.get(item.source) || [];
    list.push(item);
    bySource.set(item.source, list);
  }

  for (const [source, items] of bySource) {
    console.log(chalk.bold.white(`\n  ${sourceLabels[source] || source} (${items.length})`));
    for (const item of items.slice(0, 5)) {
      const date = new Date(item.date).toLocaleDateString('ko-KR');
      console.log(`    ${chalk.dim(date)} ${item.title}`);
      if (item.tips.length > 0) {
        console.log(`    ${chalk.dim(`   └ 팁 ${item.tips.length}개`)}`);
      }
    }
  }

  // 적용 가능한 팁 확인
  const allApplicable = digest.items
    .flatMap(i => i.tips)
    .filter(t => t.autoApplicable && t.fix);

  if (allApplicable.length > 0) {
    logger.blank();
    console.log(chalk.bold.green(`🔧 자동 적용 가능: ${allApplicable.length}개`));
    for (const tip of allApplicable) {
      console.log(`  • ${tip.textKo}`);
    }

    const { apply } = await inquirer.prompt([{
      type: 'confirm',
      name: 'apply',
      message: '적용 가능한 항목을 적용하시겠습니까?',
      default: false,
    }]);

    if (apply) {
      await applyDigestTips(allApplicable);
    }
  }

  // 전체 읽음 처리
  await generator.markAllRead();
  logger.blank();
  logger.success('다이제스트 확인 완료.');
}

/** 다이제스트 팁 자동 적용 */
async function applyDigestTips(tips: DigestTip[]): Promise<void> {
  const cm = new ConfigManager();
  const vm = new VersionManager(cm);

  // 백업
  const backup = await vm.save(`자동백업_다이제스트_${new Date().toISOString().split('T')[0]}`, true);
  logger.success(`백업 저장: ${backup.id}`);

  for (const tip of tips) {
    if (!tip.fix) continue;
    try {
      switch (tip.fix.type) {
        case 'mcp_add': {
          if (!tip.fix.target) break;
          const mcpConfig = await cm.getMcpConfig() || { mcpServers: {} };
          if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};
          mcpConfig.mcpServers[tip.fix.target] = tip.fix.data as { command: string; args?: string[] };
          await cm.writeMcpConfig(mcpConfig);
          logger.success(`MCP 추가: ${tip.fix.target}`);
          break;
        }
        case 'json_merge':
          await cm.mergeAndWriteGlobalSettings(tip.fix.data as ClaudeSettings);
          logger.success(`설정 병합 적용`);
          break;
        case 'file_create':
          if (tip.fix.target) {
            await cm.writeProjectFile(tip.fix.target, tip.fix.data as string);
            logger.success(`파일 생성: ${tip.fix.target}`);
          }
          break;
        case 'claude_md_append':
          await cm.appendProjectClaudeMd(tip.fix.data as string);
          logger.success(`CLAUDE.md 추가`);
          break;
        case 'custom':
          if (tip.fix.data === 'generate_claude_md') {
            const gen = new ClaudeMdGenerator(cm.getProjectDir());
            await cm.writeProjectClaudeMd(await gen.generate());
            logger.success('CLAUDE.md 자동 생성');
          }
          break;
      }
    } catch (err) {
      logger.error(`적용 실패: ${err}`);
    }
  }

  await vm.save(`다이제스트_적용_${new Date().toISOString().split('T')[0]}`, true);
  logger.success('다이제스트 적용 완료!');
}
