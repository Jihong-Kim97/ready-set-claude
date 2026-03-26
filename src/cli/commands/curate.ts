/**
 * Ready Set Claude — CLI Command: curate
 * 수동 큐레이션 CLI
 */
import chalk from 'chalk';
import inquirer from 'inquirer';
import { CurationManager, type CurationEntry } from '../../updater/curation-manager.js';
import { logger } from '../../utils/logger.js';

export async function curateCommand(action?: string): Promise<void> {
  const manager = new CurationManager();

  if (action === 'add') return handleAdd(manager);
  if (action === 'list') return handleList(manager);
  if (action === 'remove') return handleRemove(manager);

  // 기본: 목록
  return handleList(manager);
}

async function handleAdd(manager: CurationManager): Promise<void> {
  logger.header('📌 큐레이션 추가');

  const answers = await inquirer.prompt([
    { type: 'input', name: 'title', message: '제목:', validate: (v: string) => v.length > 0 || '제목을 입력하세요' },
    { type: 'input', name: 'content', message: '내용:' },
    { type: 'input', name: 'source', message: '출처:', default: '수동' },
    { type: 'input', name: 'sourceUrl', message: '출처 URL (선택):' },
    {
      type: 'list', name: 'category', message: '카테고리:',
      choices: [
        { name: '💡 팁', value: 'tip' },
        { name: '⚙️ 설정', value: 'setting' },
        { name: '🔌 MCP', value: 'mcp' },
        { name: '🔄 워크플로우', value: 'workflow' },
        { name: '🎯 트릭', value: 'trick' },
      ],
    },
    { type: 'input', name: 'tags', message: '태그 (쉼표 구분):', default: '' },
  ]);

  const entry = await manager.add({
    title: answers.title,
    content: answers.content,
    source: answers.source,
    sourceUrl: answers.sourceUrl || undefined,
    category: answers.category,
    tags: answers.tags ? answers.tags.split(',').map((t: string) => t.trim()) : [],
    autoApplicable: false,
  });

  logger.success(`큐레이션 추가 완료: ${entry.id}`);
}

async function handleList(manager: CurationManager): Promise<void> {
  logger.header('📌 큐레이션 목록');
  const entries = await manager.list();

  if (entries.length === 0) {
    logger.info('큐레이션이 없습니다.');
    console.log(chalk.dim('  → rsc curate add 로 추가하세요.'));
    return;
  }

  for (const e of entries) {
    const date = new Date(e.createdAt).toLocaleDateString('ko-KR');
    const tags = e.tags.length > 0 ? chalk.dim(` [${e.tags.join(', ')}]`) : '';
    console.log(`  ${chalk.cyan(e.id.slice(0, 15))} ${chalk.dim(date)} ${e.title}${tags}`);
    if (e.content) console.log(`  ${chalk.dim(`  └ ${e.content.slice(0, 60)}`)}`);
  }
}

async function handleRemove(manager: CurationManager): Promise<void> {
  const entries = await manager.list();
  if (entries.length === 0) {
    logger.info('삭제할 큐레이션이 없습니다.');
    return;
  }

  const { id } = await inquirer.prompt([{
    type: 'list',
    name: 'id',
    message: '삭제할 항목:',
    choices: entries.map(e => ({ name: `${e.title} (${e.id.slice(0, 12)})`, value: e.id })),
  }]);

  await manager.remove(id);
  logger.success('삭제 완료.');
}
