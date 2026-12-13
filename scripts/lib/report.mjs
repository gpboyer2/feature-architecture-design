/**
 * 体检结果收集器：validate / 未来的其他检查脚本共用同一套 PASS/WARN/FAIL 记录。
 * 只读内存、不打印，输出格式交给调用方，避免把格式约束绑死在这里。
 */

/** 建一个结果收集器，返回 add/ok/warn/fail 与只读 results。 */
export function createReporter() {
  const results = [];
  const add = (level, name, msg = '') => {
    const row = { level, name, msg };
    results.push(row);
    return row;
  };
  return {
    results,
    add,
    ok: (n, m = '') => add('PASS', n, m),
    warn: (n, m = '') => add('WARN', n, m),
    fail: (n, m = '') => add('FAIL', n, m),
  };
}

/** 汇总失败/警告数量。 */
export function summarize(results) {
  return {
    fails: results.filter((r) => r.level === 'FAIL').length,
    warns: results.filter((r) => r.level === 'WARN').length,
  };
}
