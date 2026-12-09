/**
 * 极简命令行参数解析：各脚本共用同一套 argv 循环，只声明自己的选项表。
 *
 * spec = {
 *   defaults: 返回对象的默认值（深拷贝，数组互不共享），
 *   options: {
 *     '--dir': { key,                // 写回 out 的字段名
 *               type,                // 'string'(默认) | 'number' | 'flag'
 *               repeat,              // true 时收成数组（每次 push）
 *               split }              // 配合 repeat：先把值按分隔符拆开再 push
 *   },
 *   help: { flags: [...], text },    // 命中任一 flag 打印 text 并 exit(0)
 * }
 *
 * 未知参数忽略；`--key` 永远取紧随其后的一个 token 作为值——与原先各脚本手写
 * if/else 链的行为保持一致，只把重复的循环收到这里。
 */
export function parseArgs(argv, { defaults = {}, options = {}, help } = {}) {
  const out = JSON.parse(JSON.stringify(defaults));
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (help && help.flags.includes(a)) {
      console.log(help.text);
      process.exit(0);
    }
    const opt = options[a];
    if (!opt) continue;
    if (opt.type === 'flag') {
      out[opt.key] = true;
      continue;
    }
    const val = opt.type === 'number' ? Number(argv[++i]) : argv[++i];
    if (opt.repeat) {
      out[opt.key] = out[opt.key] || [];
      const vals = opt.split
        ? String(val || '').split(opt.split).map((s) => s.trim()).filter(Boolean)
        : [val];
      out[opt.key].push(...vals);
    } else {
      out[opt.key] = val;
    }
  }
  return out;
}
