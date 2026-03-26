/**
 * Ready Set Claude — Catalog: Installer
 * Skills/MCP 선택 항목 자동 설치
 */
import { ConfigManager, type McpConfig } from '../core/config-manager.js';
import { type CatalogItem, getById } from './catalog-data.js';
import { logger } from '../utils/logger.js';

export class CatalogInstaller {
  private configManager: ConfigManager;

  constructor(configManager: ConfigManager) {
    this.configManager = configManager;
  }

  /** MCP 서버 설치 */
  async installMcp(item: CatalogItem): Promise<boolean> {
    if (!item.mcpConfig) {
      logger.warn(`${item.name}에 MCP 설정 정보가 없습니다.`);
      return false;
    }

    const mcpConfig = await this.configManager.getMcpConfig() || { mcpServers: {} };
    if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};

    if (mcpConfig.mcpServers[item.id]) {
      logger.info(`${item.name}은(는) 이미 설치되어 있습니다.`);
      return false;
    }

    mcpConfig.mcpServers[item.id] = item.mcpConfig;
    await this.configManager.writeMcpConfig(mcpConfig);
    logger.success(`MCP 서버 설치 완료: ${item.name}`);

    // 환경 변수 안내
    if (item.mcpConfig.env) {
      const envKeys = Object.keys(item.mcpConfig.env);
      if (envKeys.length > 0) {
        logger.tip(`환경 변수 설정이 필요합니다:`);
        for (const key of envKeys) {
          console.log(`  ${key}=<your-api-key>`);
        }
      }
    }

    return true;
  }

  /** MCP 서버 제거 */
  async uninstallMcp(itemId: string): Promise<boolean> {
    const mcpConfig = await this.configManager.getMcpConfig();
    if (!mcpConfig?.mcpServers?.[itemId]) {
      logger.info(`${itemId}은(는) 설치되어 있지 않습니다.`);
      return false;
    }

    delete mcpConfig.mcpServers[itemId];
    await this.configManager.writeMcpConfig(mcpConfig);
    logger.success(`MCP 서버 제거 완료: ${itemId}`);
    return true;
  }

  /** 설치된 MCP 서버 ID 목록 */
  async getInstalledMcps(): Promise<string[]> {
    const mcpConfig = await this.configManager.getMcpConfig();
    if (!mcpConfig?.mcpServers) return [];
    return Object.keys(mcpConfig.mcpServers);
  }

  /** 카탈로그 아이템 ID로 설치 */
  async installById(id: string): Promise<boolean> {
    const item = getById(id);
    if (!item) {
      logger.error(`카탈로그에서 "${id}"를 찾을 수 없습니다.`);
      return false;
    }

    if (item.type === 'mcp') {
      return this.installMcp(item);
    }

    // skill/repo는 URL 안내
    logger.info(`${item.name} (${item.type})`);
    logger.tip(`설치: ${item.url}`);
    if (item.installCmd) {
      logger.tip(`명령어: ${item.installCmd}`);
    }
    return true;
  }
}
