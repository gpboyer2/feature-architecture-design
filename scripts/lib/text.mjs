/**
 * 文本小工具：终端输出、日志处理共用。
 */

/** 去掉 ANSI 颜色转义，便于断言/比对（测试里大量用到）。 */
export function stripAnsi(s) {
  return String(s || '').replace(/\x1b\[[0-9;]*m/g, '');
}
