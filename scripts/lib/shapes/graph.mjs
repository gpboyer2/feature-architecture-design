/**
 * 图模型：从 .mmd 还原 { kind, nodes, groups, groupOf, edges }。
 * serve 的抽屉解释、selftest 的 fixture 断言共用这一份，保证"门禁认出的形状 =
 * 抽屉能解释的形状"。节点集直接复用 parse.mjs，不在两个地方各自解析。
 */

import { diagramKind, stateNodes, flowchartNodes } from './parse.mjs';

/** 单个端点：A[文本] / A(文本) / A{文本} / [*]；id 允许连字符 */
function nodeRef(tok) {
  const t = String(tok || '').trim();
  if (!t) return null;
  if (t === '[*]') return { id: '[*]', text: '' };
  const r = t.match(/^([A-Za-z_][\w-]*)\s*(?:\[+([^\]]*)\]+|\(+([^)]*)\)+|\{+([^}]*)\}+)?$/);
  if (!r) return null;
  let text = String(r[2] || r[3] || r[4] || '');
  text = text.replace(/^["']+|["']+$/g, '').replace(/^\[+|\]+$/g, '').replace(/^["']+|["']+$/g, '').replace(/<br\s*\/?>/gi, ' ').trim();
  return { id: r[1], text };
}

/** 按箭头切段；引号内的 - / > 不当箭头。产出严格 node/arrow 交替的 token 序列。 */
function tokenizeArrows(s) {
  const parts = [];
  let buf = '', i = 0, quote = '';
  while (i < s.length) {
    const ch = s[i];
    if (quote) {
      if (ch === quote) quote = '';
      buf += ch; i++; continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; i++; continue; }
    const rest = s.slice(i);
    const am = rest.match(/^(<-->|==>|-\.->|-\.-|-{3,}>|-->|--o|--x|->>|===)/);
    if (am) {
      if (buf.trim()) parts.push({ t: 'node', v: buf.trim() });
      buf = '';
      let label = '', after = rest.slice(am[0].length);
      const lm = after.match(/^\|([^|]*)\|/);
      if (lm) { label = lm[1].trim(); after = after.slice(lm[0].length); }
      parts.push({ t: 'arrow', v: am[0], label });
      i += am[0].length + (lm ? lm[0].length : 0);
      continue;
    }
    buf += ch; i++;
  }
  if (buf.trim()) parts.push({ t: 'node', v: buf.trim() });
  return parts;
}

/**
 * 一行 → 多条边。支持一行多跳：
 *   C -- 否 --> C1["直接拒绝"] --> Z1([结束])   →  C→C1(否) + C1→Z1
 *   D1 -.->|"异步：30 分钟超时"| D2 --> Z2        →  D1→D2(异步) + D2→Z2
 *   状态图 [*] --> Pending: 创建订单              →  [*]→Pending(创建订单)
 * 旧实现一行只认一条边，链式写法整行丢弃，抽屉因此吞掉整条否决分支。
 */
function parseEdges(line, kind) {
  let s = String(line).replace(/%%.*$/, '').trim();
  if (!s) return [];
  // -- 条件 --> 统一成 -->|条件|
  s = s.replace(/--\s+([^>]+?)\s+-->/g, (_, t) => `-->|${t.trim()}|`);
  const parts = tokenizeArrows(s);
  // 状态图尾标签只从最后一个箭头后的节点段剥离。
  // 不能对整行做括号判断：[*] --> Pending: 创建订单 的左半段含 [，
  // 旧实现因此把整行当 tokenize 失败，起点/终态边全部丢失。
  let tailLabel = '';
  if (kind === 'state' && parts.length && parts[parts.length - 1].t === 'node') {
    const last = parts.length - 1;
    const cm = parts[last].v.match(/^(.*?)\s*:\s*([^:]+)$/);
    if (cm && (cm[1].trim() === '[*]' || !/[\[\(\{]/.test(cm[1]))) {
      tailLabel = cm[2].trim();
      parts[last] = { t: 'node', v: cm[1].trim() };
    }
  }
  const edges = [];
  for (let i = 0; i + 2 < parts.length; i += 2) {
    const a = parts[i], ar = parts[i + 1], b = parts[i + 2];
    if (a.t !== 'node' || ar.t !== 'arrow' || b.t !== 'node') continue;
    const from = nodeRef(a.v), to = nodeRef(b.v);
    if (!from || !to) continue;
    let label = ar.label.replace(/^["']+|["']+$/g, '').trim();
    if (!label && i + 2 === parts.length - 1) label = tailLabel;
    edges.push({ from: from.id, fromText: from.text, to: to.id, toText: to.text, label });
  }
  return edges;
}

/**
 * 从 .mmd 还原图结构：{ kind, nodes:{id:label}, groups:{id:title}, groupOf:{id:groupId}, edges:[] }
 * nodes 直接复用解析层的节点集，保证"门禁认出的形状 = 抽屉能解释的形状"。
 */
export function graphModel(src) {
  const kind = diagramKind(src);
  const parsed = kind === 'state' ? stateNodes(src) : kind === 'flow' ? flowchartNodes(src) : { nodes: new Map() };
  const nodes = {};
  for (const [id, label] of parsed.nodes) nodes[id] = label;
  const groups = {}, groupOf = {}, edges = [];
  const stack = [];
  let inNote = false;
  for (const raw of String(src || '').split(/\r?\n/)) {
    const line = String(raw).replace(/%%.*$/, '').trim();
    if (!line) continue;
    if (inNote) { if (/^end\s+note$/i.test(line)) inNote = false; continue; }
    if (/^note\b/i.test(line)) { inNote = true; continue; }
    if (/^(stateDiagram(-v2)?|flowchart|graph)\b/i.test(line)) continue;
    if (/^(direction|classDef|class|style|linkStyle|click|accTitle|accDescr|title)\b/i.test(line)) continue;
    if (/^end$/i.test(line) || /^}$/.test(line)) { stack.pop(); continue; }
    // 复合状态
    let m = line.match(/^state\s+"([^"]*)"\s+as\s+([A-Za-z_][\w-]*)\s*\{$/);
    if (m) { groups[m[2]] = m[1]; stack.push(m[2]); continue; }
    m = line.match(/^state\s+([A-Za-z_][\w-]*)\s*\{$/);
    if (m) { groups[m[1]] = m[1]; stack.push(m[1]); continue; }
    // 子图：subgraph id[标题] 与 subgraph 标题 两种写法都支持
    if (/^subgraph\b/i.test(line)) {
      const raw2 = line.replace(/^subgraph\s+/i, '').trim();
      const bm = raw2.match(/^([^\s\[]+)\s*\[\s*"?([^"\]]*)"?\s*\]$/);
      const gid = bm ? bm[1] : raw2.replace(/\s+/g, '_');
      groups[gid] = (bm ? bm[2] || bm[1] : raw2).trim();
      stack.push(gid);
      continue;
    }
    // 状态别名声明
    m = line.match(/^state\s+"([^"]*)"\s+as\s+([A-Za-z_][\w-]*)$/);
    if (m) { if (stack.length) groupOf[m[2]] = stack[stack.length - 1]; continue; }
    // 边：一行多跳
    const es = parseEdges(line, kind);
    if (es.length) {
      for (const e of es) {
        if (stack.length) {
          if (!groupOf[e.from]) groupOf[e.from] = stack[stack.length - 1];
          if (!groupOf[e.to]) groupOf[e.to] = stack[stack.length - 1];
        }
        edges.push(e);
      }
      continue;
    }
  }
  return { kind, nodes, groups, groupOf, edges };
}
