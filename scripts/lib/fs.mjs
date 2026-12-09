/**
 * 文件系统小工具：各脚本共用同一套，避免到处各写一份 exists / read / dirsOf。
 * 读失败一律返回"不可用"（null / false / []），由调用方决定怎么报错。
 */

import fs from 'node:fs/promises';

/** 路径是否存在（文件、目录皆可）。 */
export async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** 是否是已存在的普通文件（目录不算）。 */
export async function isFile(p) {
  try {
    return (await fs.stat(p)).isFile();
  } catch {
    return false;
  }
}

/** 读文本；读不到返回 null。 */
export async function readText(p) {
  try {
    return await fs.readFile(p, 'utf8');
  } catch {
    return null;
  }
}

/** 读 JSON；读不到或解析失败返回 fallback。 */
export async function readJSON(p, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(p, 'utf8'));
  } catch {
    return fallback;
  }
}

/** 列子目录名：默认跳过以 . 开头的隐藏目录；exclude 可追加要跳过的名字。 */
export async function dirsOf(p, exclude = []) {
  try {
    const es = await fs.readdir(p, { withFileTypes: true });
    return es
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !exclude.includes(e.name))
      .map((e) => e.name);
  } catch {
    return [];
  }
}
