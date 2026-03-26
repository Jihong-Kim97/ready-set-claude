/**
 * Ready Set Claude — CLI Command: version
 * 설정 버전 관리 (save, list, diff, restore, inspect)
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { ConfigManager } from '../../core/config-manager.js';
import { VersionManager } from '../../core/version-manager.js';
import { logger } from '../../utils/logger.js';

type VersionAction = 'save' | 'list' | 'diff' | 'restore' | 'inspect';

export async function versionCommand(
  action: VersionAction,
  args: Record<string, string>
): Promise<void> {
  const configManager = new ConfigManager();
  const versionManager = new VersionManager(configManager);

  switch (action) {
    case 'save':
      return handleSave(versionManager, args.name);
    case 'list':
      return handleList(versionManager);
    case 'diff':
      return handleDiff(versionManager, args.a, args.b);
    case 'restore':
      return handleRestore(versionManager, configManager, args.id);
    case 'inspect':
      return handleInspect(versionManager, args.id);
  }
}

async function handleSave(vm: VersionManager, name: string): Promise<void> {
  logger.header('💾 설정 스냅샷 저장');
  const entry = await vm.save(name, false);
  logger.success(`스냅샷 저장 완료: ${chalk.cyan(entry.id)} — "${entry.name}"`);
  console.log(chalk.dim(`  파일 ${entry.files.length}개 저장됨: ${entry.files.join(', ')}`));
}

async function handleList(vm: VersionManager): Promise<void> {
  logger.header('💾 저장된 설정 버전');
  const versions = await vm.list();

  if (versions.length === 0) {
    logger.info('저장된 버전이 없습니다.');
    console.log(chalk.dim('  → rsc version save "이름" 으로 저장하세요.'));
    return;
  }

  for (const v of versions) {
    const autoTag = v.auto ? chalk.dim(' [자동]') : '';
    const date = new Date(v.created).toLocaleString('ko-KR');
    console.log(
      `  ${chalk.cyan(v.id)} ${chalk.white(v.name)}${autoTag}`
    );
    console.log(chalk.dim(`       ${date} · 파일 ${v.files.length}개`));
  }
}

async function handleDiff(vm: VersionManager, a: string, b: string): Promise<void> {
  logger.header(`📊 버전 비교: ${a} ↔ ${b}`);
  const diffs = await vm.diff(a, b);

  if (diffs.length === 0) {
    logger.success('차이점이 없습니다.');
    return;
  }

  for (const d of diffs) {
    const statusIcon = d.status === 'added' ? chalk.green('+')
      : d.status === 'removed' ? chalk.red('-')
      : chalk.yellow('~');

    console.log(`  ${statusIcon} ${chalk.white(d.file)} ${chalk.dim(`(${d.status})`)}`);

    if (d.status === 'modified' && d.before && d.after) {
      // 간단한 라인 수 비교
      const beforeLines = d.before.split('\n').length;
      const afterLines = d.after.split('\n').length;
      console.log(chalk.dim(`     ${beforeLines}줄 → ${afterLines}줄`));
    }
  }
}

async function handleRestore(
  vm: VersionManager,
  cm: ConfigManager,
  id: string
): Promise<void> {
  logger.header(`⏪ 버전 복원: ${id}`);

  const versions = await vm.list();
  const target = versions.find(v => v.id === id);
  if (!target) {
    logger.error(`버전 ${id}를 찾을 수 없습니다.`);
    return;
  }

  console.log(`  복원할 버전: ${chalk.cyan(target.name)} (${new Date(target.created).toLocaleString('ko-KR')})`);
  console.log(chalk.dim(`  파일: ${target.files.join(', ')}`));

  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: '이 버전으로 복원하시겠습니까? (현재 설정은 자동 백업됩니다)',
    default: false,
  }]);

  if (!confirm) {
    logger.info('복원이 취소되었습니다.');
    return;
  }

  // 현재 설정 자동 백업
  const backup = await vm.save(`자동백업_복원전_${new Date().toISOString().split('T')[0]}`, true);
  logger.success(`현재 설정 백업: ${backup.id}`);

  // 복원
  await vm.restore(id);
  logger.success(`버전 ${id} 복원 완료!`);
}

async function handleInspect(vm: VersionManager, id: string): Promise<void> {
  logger.header(`🔎 버전 상세: ${id}`);
  const files = await vm.inspect(id);

  if (Object.keys(files).length === 0) {
    logger.error(`버전 ${id}를 찾을 수 없습니다.`);
    return;
  }

  for (const [filename, content] of Object.entries(files)) {
    console.log(chalk.cyan.bold(`\n  ── ${filename} ──`));
    const lines = content.split('\n').slice(0, 15);
    for (const line of lines) {
      console.log(chalk.dim(`  ${line}`));
    }
    if (content.split('\n').length > 15) {
      console.log(chalk.dim(`  ... (${content.split('\n').length - 15}줄 더)`));
    }
  }
}
