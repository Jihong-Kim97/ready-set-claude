/**
 * Ready Set Claude — CLI Command: profile
 * 프로필 선택·적용
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { ConfigManager } from '../../core/config-manager.js';
import { ProfileManager } from '../../profiles/profile-manager.js';
import { logger } from '../../utils/logger.js';

export async function profileCommand(action?: string, profileId?: string): Promise<void> {
  const cm = new ConfigManager();
  const pm = new ProfileManager(cm);

  if (action === 'apply' && profileId) {
    return handleApply(pm, profileId);
  }

  // 기본: 목록 + 선택 적용
  return handleList(pm);
}

async function handleList(pm: ProfileManager): Promise<void> {
  logger.header('👤 Ready Set Claude — 프로필');

  const profiles = await pm.listAll();

  for (const p of profiles) {
    console.log(`\n  ${chalk.cyan.bold(p.id)}`);
    console.log(`  ${p.nameKo} — ${p.descriptionKo}`);
    const mcpCount = Object.keys(p.mcpServers).length;
    console.log(chalk.dim(`  MCP: ${mcpCount}개 · CLAUDE.md 섹션: ${p.claudeMdSections.length}개`));
  }

  logger.blank();
  const { selectedId } = await inquirer.prompt([{
    type: 'list',
    name: 'selectedId',
    message: '적용할 프로필을 선택하세요:',
    choices: [
      ...profiles.map(p => ({ name: `${p.nameKo} (${p.id})`, value: p.id })),
      { name: '취소', value: '__cancel__' },
    ],
  }]);

  if (selectedId === '__cancel__') {
    logger.info('취소되었습니다.');
    return;
  }

  await handleApply(pm, selectedId);
}

async function handleApply(pm: ProfileManager, profileId: string): Promise<void> {
  const profile = await pm.getById(profileId);
  if (!profile) {
    logger.error(`프로필 "${profileId}"를 찾을 수 없습니다.`);
    return;
  }

  console.log(`\n  적용할 프로필: ${chalk.cyan.bold(profile.nameKo)}`);
  console.log(`  ${profile.descriptionKo}`);

  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: `프로필 "${profile.nameKo}"를 적용하시겠습니까? (현재 설정은 자동 백업됩니다)`,
    default: true,
  }]);

  if (!confirm) {
    logger.info('취소되었습니다.');
    return;
  }

  const result = await pm.apply(profileId);
  logger.blank();
  logger.success(`프로필 "${profile.nameKo}" 적용 완료!`);
  for (const action of result.applied) {
    console.log(`  ✅ ${action}`);
  }
}
