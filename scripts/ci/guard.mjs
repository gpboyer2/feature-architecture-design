#!/usr/bin/env node
/**
 * PR 合并前硬门禁：版本号 / 删除文件 / 产物数量 / PR 标题 / 外部白名单。
 *
 * 目的：合并那一刻就把「删功能、升版本、乱写消息」挡住，而不是合并后才发现。
 * 由 .github/workflows/guard.yml 调用；本地也可跑：
 *   BASE_REF=main node scripts/ci/guard.mjs
 *   node scripts/ci/guard.mjs --base origin/main
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const argv = process.argv.slice(2);
const baseArg = argv.includes('--base') ? argv[argv.indexOf('--base') + 1] : '';
const baseRef = baseArg ? baseArg.replace(/^origin\//, '') : (process.env.BASE_REF || 'main');
const env = process.env;

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
try { git('fetch', '--no-tags', 'origin', baseRef); } catch { /* 本地可能没有远端，忽略 */ }
const BASE = `origin/${baseRef}`;

const labels = (() => { try { return JSON.parse(env.LABELS || '[]'); } catch { return []; } })();
const actor = env.ACTOR || '';
const headRef = env.HEAD_REF || '';
const prTitle = env.PR_TITLE || '';
const owner = env.REPO_OWNER || 'gpboyer2';

const show = (ref, p) => { try { return git('show', `${ref}:${p}`); } catch { return ''; } };
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const count = (s, re) => (s.match(re) || []).length;

const changed = git('diff', '--name-only', `${BASE}...HEAD`).split('\n').filter(Boolean);
const deleted = git('diff', '--diff-filter=D', '--name-only', `${BASE}...HEAD`).split('\n').filter(Boolean);
const isBot = /\[bot\]$/i.test(actor) || actor === 'github-actions';
const isReleaseBot = /release-please/i.test(actor) || /release-please/i.test(headRef);

const problems = [];
const summary = [];

// 1) 版本号只能由发布流程改
const bv = (() => { try { return JSON.parse(show(BASE, 'package.json')).version || ''; } catch { return ''; } })();
const hv = (() => { try { return JSON.parse(read('package.json')).version || ''; } catch { return ''; } })();
if (bv && hv && bv !== hv && !isReleaseBot) {
  problems.push(`package.json 的 version 被改（${bv} → ${hv}）；版本号只能由 release-please 发布流程修改`);
}
summary.push(`版本号：${bv || '?'} → ${hv || '?'}`);

// 2) 删除文件必须显式确认（防功能被删/降级）
if (deleted.length && !labels.includes('allow-deletions')) {
  problems.push(`删除了 ${deleted.length} 个文件（可能造成功能降级）；如确需删除，请维护者加 label: allow-deletions\n  ` + deleted.slice(0, 20).join('\n  '));
}
summary.push(`删除文件：${deleted.length}`);

// 3) 产物数量不得缩水（serve 页签 / scaffold artifacts / SKILL 产物表）
for (const [name, file, re] of [
  ['serve.CLASSES', 'scripts/serve.mjs', /\{ id: '[^']+'/g],
  ['scaffold.artifacts', 'scripts/scaffold.mjs', /'[a-z-]+': '[a-z-]+\.mmd'/g],
  ['SKILL.产物表', 'SKILL.md', /^\| .+ \| `[a-z-]+\.(?:mmd|md)` \|/gm],
]) {
  const b = count(show(BASE, file), re);
  const h = count(read(file), re);
  summary.push(`${name}：${b} → ${h}`);
  if (b > 0 && h < b) problems.push(`${name} 从 ${b} 减到 ${h}（疑似删除产物 / 降级）`);
}

// 4) PR 标题规范（squash 合入时即最终 commit 消息）
if (prTitle && !/^(feat|fix|refactor|docs|chore|test|perf|build|ci|style)(\([^)]+\))?: .+/.test(prTitle)) {
  problems.push(`PR 标题不符合 Conventional Commits：${prTitle}`);
}

// 4.1) 分支名规范：head 分支须为 <type>/<slug>（长驻分支与机器人分支免检）
const NAMING_TYPES = ['feat', 'fix', 'refactor', 'docs', 'chore', 'test', 'perf', 'build', 'ci', 'style', 'hotfix', 'revert'];
const LONG_LIVED = new Set(['main', 'master', 'dev', 'develop', 'development', 'staging', 'stage', 'release', 'production', 'prod', 'gh-pages', 'next']);
const BRANCH_RE = new RegExp(`^(${NAMING_TYPES.join('|')})/(?:\\d+-)?[a-z0-9]+(?:-[a-z0-9]+)*$`);
if (headRef && !isBot && !isReleaseBot && !LONG_LIVED.has(headRef) && !labels.includes('allow-branch-name')) {
  const desc = headRef.split('/').slice(1).join('/');
  if (!BRANCH_RE.test(headRef)) {
    problems.push(`分支名不符合规范：${headRef}（应为 <type>/<slug>，type ∈ ${NAMING_TYPES.join('/')}，slug 全小写 kebab，可带 issue 号前缀，如 feat/123-login-oauth）`);
  } else if (desc.length < 2 || desc.length > 50) {
    problems.push(`分支描述长度不合规：${headRef}（type/ 之后应为 2–50 个字符）`);
  }
}
summary.push(`分支：${headRef || '(未知)'}`);

// 6) 外部贡献只允许插件/示例/文档（owner 与机器人不受限）
if (actor && actor !== owner && !isBot && !isReleaseBot) {
  const bad = changed.filter((f) => !/^(plugins\/|examples\/|docs\/)/.test(f));
  if (bad.length) {
    problems.push(`外部贡献只允许改 plugins/、examples/、docs/；越界：\n  ` + bad.slice(0, 20).join('\n  '));
  }
}

// 摘要写到固定文件，供 workflow 贴到 PR
const lines = [
  '### 本次 PR 变更影响',
  '',
  `- 改动文件：${changed.length}`,
  ...summary.map((s) => `- ${s}`),
  '',
];
if (deleted.length) {
  lines.push('删除的文件：', ...deleted.slice(0, 30).map((f) => `- \`${f}\``), '');
}
if (problems.length) {
  lines.push('**硬门禁未通过：**', ...problems.map((p) => `- ${p.split('\n')[0]}`), '');
}
const text = lines.join('\n');
fs.writeFileSync('/tmp/pr-guard-summary.md', text);
console.log(text);

if (problems.length) {
  for (const p of problems) console.error(`::error::${p.replace(/\n/g, ' ')}`);
  console.error(`\n✘ 硬门禁未通过（${problems.length} 项）`);
  process.exit(1);
}
console.log('\n✔ 硬门禁通过');
