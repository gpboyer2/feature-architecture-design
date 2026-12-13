/**
 * 文本小工具：终端输出、日志处理、画布文本提取共用。
 */

/** 终端级别颜色（PASS/WARN/FAIL），validate / selftest 统一从这里取。 */
export function levelColor(level) {
  return level === 'PASS' ? '\x1b[32m' : level === 'WARN' ? '\x1b[33m' : '\x1b[31m';
}

/**
 * 取非注释行里所有被双引号包住的完整文本。
 * Mermaid 节点形状（id["…"] / id(["…"]) / id{"…"}）的文本都在双引号里；
 * 解析器会在 60 字/括号处截断，画布门禁必须看完整文本才不漏。
 * 样式/类声明行没有画布文本，跳过。
 */
export function quotedStrings(src) {
  const out = [];
  for (const line of String(src || '').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('%%') || /^(classDef\b|class\s|style\s|linkStyle\s|direction\b)/.test(t)) continue;
    for (const m of line.matchAll(/"([^"]*)"/g)) out.push(m[1]);
  }
  return out;
}

/** 去掉 ANSI 颜色转义，便于断言/比对（测试里大量用到）。 */
export function stripAnsi(s) {
  return String(s || '').replace(/\x1b\[[0-9;]*m/g, '');
}
