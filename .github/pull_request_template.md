## 这次改动是什么

<!-- 一两句话说明目的与范围 -->

## 影响范围

<!-- 动了哪些文件/产物，是否新增插件或示例 -->

## 合规确认（外部贡献必读）

- [ ] 只做**插件式 / 示例式新增**，没有改动 `scripts/`、`templates/`、`references/`、`SKILL.md` 主流程或产物清单
- [ ] **没有修改 `package.json` 的 `version`**（版本号由维护者统一发布）
- [ ] 没有删除任何既有产物或功能
- [ ] commit 主题符合规范：`feat|fix|refactor|docs|chore|test|perf|build|ci|style(scope): 摘要`，中文说清做了什么、为什么
- [ ] 本地跑过 `node scripts/selftest.mjs` 与 `node scripts/validate.mjs --dir examples/order-payment/expected/shop --strict`（如涉及产物）

> 维护者保留不合规 PR 直接关闭的权利。核心改动请先开 issue 讨论，不要直接改主流程。
