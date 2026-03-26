/**
 * Ready Set Claude — CLI Command: catalog
 * Skills/MCP/Repos 카탈로그 탐색·설치
 */
import chalk from 'chalk';
import { CATALOG, getByType, searchCatalog, getById, type CatalogItem } from '../../catalog/catalog-data.js';
import { CatalogInstaller } from '../../catalog/installer.js';
import { ConfigManager } from '../../core/config-manager.js';
import { logger } from '../../utils/logger.js';

export async function catalogCommand(
  action?: string,
  args?: string
): Promise<void> {
  const configManager = new ConfigManager();
  const installer = new CatalogInstaller(configManager);

  if (!action || action === 'list') {
    return showAll(installer);
  }

  if (action === 'skills') {
    return showFiltered(getByType('skill'), 'Skills');
  }

  if (action === 'mcp') {
    return showFiltered(getByType('mcp'), 'MCP 서버');
  }

  if (action === 'repos') {
    return showFiltered(getByType('repo'), 'GitHub Repos');
  }

  if (action === 'search' && args) {
    const results = searchCatalog(args);
    return showFiltered(results, `"${args}" 검색 결과`);
  }

  if (action === 'install' && args) {
    return installer.installById(args).then(() => {});
  }

  if (action === 'uninstall' && args) {
    return installer.uninstallMcp(args).then(() => {});
  }

  logger.info('사용법: rsc catalog [skills|mcp|repos|search <키워드>|install <id>]');
}

async function showAll(installer: CatalogInstaller): Promise<void> {
  logger.header('📚 Ready Set Claude — 카탈로그');
  
  const installed = await installer.getInstalledMcps();
  const types = ['skill', 'mcp', 'repo'] as const;
  const labels = { skill: '🧠 Skills', mcp: '🔌 MCP 서버', repo: '📦 GitHub Repos' };

  for (const type of types) {
    const items = getByType(type);
    console.log(chalk.bold.white(`\n  ${labels[type]} (${items.length}개)`));
    console.log(chalk.dim(`  ${'─'.repeat(40)}`));
    
    for (const item of items) {
      const isInstalled = installed.includes(item.id);
      const installedTag = isInstalled ? chalk.green(' [설치됨]') : '';
      const stars = item.stars ? chalk.yellow(` ★${item.stars}`) : '';
      
      console.log(`  ${chalk.cyan(item.id.padEnd(22))} ${item.descriptionKo}${stars}${installedTag}`);
    }
  }

  logger.blank();
  console.log(chalk.dim('  설치: rsc catalog install <id>'));
  console.log(chalk.dim('  검색: rsc catalog search <키워드>'));
}

function showFiltered(items: CatalogItem[], title: string): void {
  logger.header(`📚 ${title}`);

  if (items.length === 0) {
    logger.info('결과가 없습니다.');
    return;
  }

  for (const item of items) {
    const stars = item.stars ? chalk.yellow(` ★${item.stars}`) : '';
    const type = item.type === 'skill' ? chalk.green('[Skill]')
      : item.type === 'mcp' ? chalk.blue('[MCP]')
      : chalk.yellow('[Repo]');
    
    console.log(`  ${type} ${chalk.cyan(item.id.padEnd(22))} ${item.descriptionKo}${stars}`);
  }
}
