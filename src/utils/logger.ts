/**
 * Ready Set Claude — Utils: Logger
 * 한국어 기본 로깅 유틸리티
 */
import chalk from 'chalk';

export const logger = {
  info: (msg: string) => console.log(chalk.blue('ℹ'), msg),
  success: (msg: string) => console.log(chalk.green('✅'), msg),
  warn: (msg: string) => console.log(chalk.yellow('⚠️'), msg),
  error: (msg: string) => console.log(chalk.red('❌'), msg),
  tip: (msg: string) => console.log(chalk.cyan('💡'), msg),
  header: (msg: string) => console.log(chalk.bold.white(`\n${msg}\n${'─'.repeat(50)}`)),
  item: (status: 'ok' | 'warn' | 'error', msg: string) => {
    const icon = status === 'ok' ? chalk.green('✅') : status === 'warn' ? chalk.yellow('⚠️') : chalk.red('❌');
    console.log(`  ${icon} ${msg}`);
  },
  blank: () => console.log(),
};
