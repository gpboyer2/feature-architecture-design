/**
 * 文件系统小工具：各脚本共用同一套，避免到处各写一份 exists / read / dirsOf。
 * 读失败一律返回"不可用"（null / false / []），由调用方决定怎么报错。
 */

import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';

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

/** 写 JSON：统一两空格缩进 + 末尾换行；各脚本别再各写一份 JSON.stringify。 */
export async function writeJSON(p, value) {
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

/** 写 JSON 的同步版：serve 的服务账本在启动路径上，不能改成异步。 */
export function writeJSONSync(p, value) {
  fsSync.mkdirSync(path.dirname(p), { recursive: true });
  fsSync.writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
}

/** 相对根目录的路径；根目录本身就是目标时用 basename，不让结果为空。 */
export function relativePath(root, p) {
  return path.relative(root, p) || path.basename(p);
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
