/**
 * Mermaid 源码解析：形状索引、@note/@bind 注释、绑定缺口。
 * 门禁（validate）、页面抽屉（serve）、自检（selftest）共用这一份，
 * 避免"门禁认出 27 个、抽屉只认 17 个"这种两套解析器各自理解同一份源码的问题。
 *
 * 只做"源码文本 → 结构"的纯解析，不读文件、不碰 DOM。
 */

const SHAPE_HEAD = '(\\[\\[|\\[\\(|\\[\\/|\\(\\[|\\(\\(|\\{\\{|\\[|\\(|\\{)';

/** Mermaid 开括号 → 形状语义；解析层统一识别，门禁与图例不再各写一套正则。 */
function shapeKindOf(open) {
  if (open === '{') return 'diamond';
  if (open === '{{') return 'hexagon';
  if (open === '([') return 'capsule';
  if (open === '[[') return 'subroutine';
  if (open === '[(') return 'cylinder';
  if (open === '[/') return 'parallelogram';
  if (open === '((') return 'circle';
  if (open === '[') return 'rect';
  if (open === '(') return 'round';
  return 'rect';
}

/** flowchart / graph 的节点定义：行首 id + 形状开括号，或箭头后紧跟的定义 */
export function flowchartNodes(src) {
  const out = new Map();
  const defs = [];
  const conflicts = [];
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('%%') || t.startsWith('subgraph') || /^end\b/.test(t)) continue;
    // 一行里可能既有定义又有引用：把每个 "<id><shape>" 都抓出来
    const re = new RegExp(`([A-Za-z_][\\w-]*)\\s*` + SHAPE_HEAD, 'g');
    let m;
    while ((m = re.exec(t))) {
      const id = m[1];
      // 排除关键字误判
      if (/^(subgraph|end|style|classDef|class|linkStyle|click|direction)$/.test(id)) continue;
      // 形状后面的标签：到配对的闭括号为止（够用即可，取到 ] 或 ) 前）
      const rest = t.slice(m.index + m[0].length);
      const label = cleanLabel((rest.match(/^["']?([^\]\)\}\|"]{0,60})/) || [, ''])[1]);
      const open = m[0].slice(id.length).trim();
      defs.push({ id, label, shape: shapeKindOf(open) });
    }
  }
  const shapes = new Map();
  for (const d of defs) {
    if (!out.has(d.id)) {
      out.set(d.id, d.label);
      shapes.set(d.id, d.shape);
    } else if (d.label && out.get(d.id) && d.label !== out.get(d.id)) {
      conflicts.push({ id: d.id, first: out.get(d.id), second: d.label });
    }
  }
  return { nodes: out, conflicts, shapes };
}

/** stateDiagram-v2 的状态名（排除 [*]） */
export function stateNodes(src) {
  const out = new Map();
  const alias = new Map();
  const aliasDecls = new Map();
  const duplicateAliases = [];
  for (const m of src.matchAll(/^\s*state\s+"([^"]+)"\s+as\s+([A-Za-z_][\w-]*)/gm)) {
    const id = m[2];
    const label = m[1];
    if (aliasDecls.has(id)) duplicateAliases.push({ id, first: aliasDecls.get(id), second: label });
    else aliasDecls.set(id, label);
    alias.set(id, label);
  }
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('%%') || t.startsWith('note') || /^end\b/.test(t)) continue;
    // 这一层只取边两侧的状态名；stateDiagram 头、别名声明、样式声明都不是状态
    if (/^(state\s|stateDiagram|direction|classDef|class\s|style\s)/.test(t)) continue;
    const arrow = t.split('-->');
    const sides = [arrow[0], arrow[1] ?? ''];
    sides.forEach((side, i) => {
      if (!side) return;
      let s = side.trim();
      if (i === 1) s = s.split(':')[0].trim(); // 去掉边标签
      s = (s.match(/^([A-Za-z_][\w-]*)/) || [])[1];
      if (!s || s === '[*]') return;
      if (!out.has(s)) out.set(s, cleanLabel(alias.get(s) || s));
    });
  }
  return { nodes: out, duplicateAliases };
}

function cleanLabel(s) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/["']/g, '')
    .trim();
}

/** 判定图类型：state / flow / other */
export function diagramKind(src) {
  const head = (src.match(/^\s*(?:%\%.*\n\s*)*([A-Za-z][\w-]*)/) || [, ''])[1];
  if (/^stateDiagram/.test(head)) return 'state';
  if (/^(flowchart|graph)$/.test(head)) return 'flow';
  return 'other';
}

/**
 * 解析 @bind / @note 注释。正则边界只有这一处，门禁与页面共用。
 * 不要求注释在行首——SKILL 里两种缩进都出现过，双标从这里根除。
 */
export function parseMarks(src) {
  const binds = new Map();
  // 逐行原样保留每条 @bind（含同 id 多行的行内分组），供 validate 反幻觉核验直接消费
  const records = [];
  for (const m of String(src || '').matchAll(/%%\s*@bind\s+([\w.:-]+)\s+(.+)$/gm)) {
    const id = m[1];
    const attrs = {};
    const kv = binds.get(id) || { api: [], table: [], stack: [], func: [], none: [] };
    for (const p of m[2].matchAll(/(api|table|stack|func|none)\s*=\s*"([^"]*)"/g)) {
      const v = p[2].trim();
      if (!v) continue;
      attrs[p[1]] = v;
      if (kv[p[1]]) kv[p[1]].push(v);
    }
    records.push({ id, attrs });
    binds.set(id, kv);
  }
  const notes = new Map();
  const duplicateNotes = [];
  for (const m of String(src || '').matchAll(/%%\s*@note\s+([\w.:-]+)\s+(.+)$/gm)) {
    const id = m[1];
    const text = m[2].replace(/^["'「]|["'」]$/g, '').trim();
    if (notes.has(id)) duplicateNotes.push({ id, first: notes.get(id), second: text });
    else notes.set(id, text);
  }
  return { binds, notes, duplicateNotes, records };
}

/** 返回 Map<id, {label, note, binds:{api:[],table:[],stack:[],func:[],none:[]}}> */
export function shapeIndex(src) {
  const kind = diagramKind(src);
  const parsed = kind === 'state'
    ? stateNodes(src)
    : kind === 'flow'
      ? flowchartNodes(src)
      : { nodes: new Map(), conflicts: [], duplicateAliases: [], shapes: new Map() };
  const nodes = parsed.nodes;
  const { binds, notes, duplicateNotes } = parseMarks(src);
  const out = new Map();
  for (const [id, label] of nodes) {
    out.set(id, { label, note: notes.get(id) || '', binds: binds.get(id) || null, shape: (parsed.shapes || new Map()).get(id) || 'rect' });
  }
  // @bind / @note 指向了图里不存在的 id：单独暴露，validate 要报
  const dangling = [...binds.keys()].filter((k) => !nodes.has(k));
  const danglingNotes = [...notes.keys()].filter((k) => !nodes.has(k));
  return {
    kind,
    nodes: out,
    dangling,
    binds,
    notes,
    danglingNotes,
    duplicateNotes,
    conflicts: parsed.conflicts || [],
    duplicateAliases: parsed.duplicateAliases || [],
  };
}

/** 流程图里所有判定菱形节点的 id：源码识别，validate 与图例共用这一份。 */
export function decisionNodeIds(src) {
  if (diagramKind(src) !== 'flow') return new Set();
  const { shapes } = flowchartNodes(src);
  return new Set([...shapes].filter(([, kind]) => kind === 'diamond').map(([id]) => id));
}

/** 一个节点是否算"交代清楚了"：要么 none，要么 stack+func 齐全 */
export function bindGaps(b) {
  if (!b) return ['没有任何 @bind'];
  if (b.none.length) return [];
  const gaps = [];
  if (!b.api.length && !b.table.length) gaps.push('缺 api 或 table');
  if (!b.stack.length) gaps.push('缺 stack');
  if (!b.func.length) gaps.push('缺 func');
  return gaps;
}

/**
 * 没交代实现细节的形状 id 全集（按图里出现顺序）。
 * 门禁 FAIL 判定、页面「N 个形状没交代」计数、自检断言共用这一份口径，
 * 避免「门禁说 3 个、页面只列出 2 个」的两套算法。
 */
export function unboundIds(src) {
  const idx = shapeIndex(src);
  const ids = [];
  for (const [id, n] of idx.nodes) if (bindGaps(n.binds).length) ids.push(id);
  return ids;
}

/**
 * 页面/门禁共用的"绑定表"：把 Map 转成浏览器侧习惯的普通对象，并算好未交代清单。
 * serve 的抽屉数据与 validate 的统计都从这里取，别各自再拼一遍。
 */
export function bindingTable(src) {
  const { binds, notes } = parseMarks(src);
  return {
    bindings: Object.fromEntries(binds),
    notes: Object.fromEntries(notes),
    unbound: unboundIds(src),
  };
}

/**
 * 状态图的结构门禁：初/终态、迁移边数量、边标签多余冒号。
 * 原先散在 validate.mjs 里的正则解析收进这里，validate 只负责汇总报告。
 */
export function stateDiagramIssues(src) {
  const issues = [];
  if (!/\[\*\]/.test(src)) issues.push('缺初态/终态 [*]');
  if (!/-->/.test(src)) issues.push('没有任何迁移边');
  const states = new Set((src.match(/^\s*\w[\w-]*\s*(?=-->)/gm) || []).map((s) => s.trim()));
  if (states.size < 2) issues.push('状态少于 2 个');
  // stateDiagram 的边标签里再出现冒号会直接解析失败（如 service.js:23）
  const badEdge = src
    .split('\n')
    .filter((l) => l.includes('-->') && !l.trim().startsWith('%%'))
    .filter((l) => (l.match(/:/g) || []).length > 1);
  if (badEdge.length) issues.push(`边标签含多余冒号（会把 file:line 写进标签）→ ${badEdge[0].trim().slice(0, 50)}`);
  return issues;
}
