/**
 * Ready Set Claude — Utils: Filesystem
 * 파일 시스템 헬퍼 (설정 파일 읽기·쓰기·백업)
 */
import { readFile, writeFile, mkdir, copyFile, readdir, stat, access } from 'fs/promises';
import { join, dirname } from 'path';
import { homedir } from 'os';
import { constants } from 'fs';

/** ~/.claude/ 디렉토리 경로 */
export function getClaudeHome(): string {
  return join(homedir(), '.claude');
}

/** Ready Set Claude 데이터 디렉토리 (~/.ready-set-claude/) */
export function getRscHome(): string {
  return join(homedir(), '.ready-set-claude');
}

/** 데이터 디렉토리 (getRscHome alias) */
export function getDataDir(): string {
  return getRscHome();
}

/** 파일 존재 여부 확인 */
export async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/** JSON 파일 읽기 (없으면 기본값 반환) */
export async function readJsonFile<T>(path: string, defaultValue: T): Promise<T> {
  try {
    const content = await readFile(path, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    return defaultValue;
  }
}

/** JSON 파일 쓰기 (디렉토리 자동 생성) */
export async function writeJsonFile(path: string, data: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(data, null, 2), 'utf-8');
}

/** 텍스트 파일 읽기 (없으면 기본값 반환) */
export async function readTextFile(path: string, defaultValue = ''): Promise<string> {
  try {
    return await readFile(path, 'utf-8');
  } catch {
    return defaultValue;
  }
}

/** 텍스트 파일 쓰기 (디렉토리 자동 생성) */
export async function writeTextFile(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, 'utf-8');
}

/** 디렉토리 내 파일 목록 */
export async function listFiles(dirPath: string): Promise<string[]> {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    return entries.filter(e => e.isFile()).map(e => e.name);
  } catch {
    return [];
  }
}

/** 파일 복사 (디렉토리 자동 생성) */
export async function safeCopyFile(src: string, dest: string): Promise<void> {
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(src, dest);
}

/** 디렉토리가 존재하는지 확인하고 없으면 생성 */
export async function ensureDir(dirPath: string): Promise<void> {
  await mkdir(dirPath, { recursive: true });
}
