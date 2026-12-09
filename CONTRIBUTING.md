# 贡献指南

欢迎以**插件 / 示例**的形式扩展本技能。为保护主流程稳定，请遵守以下约束。

## 允许的贡献

- 在 `plugins/`、`examples/` 下**新增**独立内容
- 修正文档错别字、补充说明（不改结论与产物定义）

## 不允许的贡献（会被 PR 守卫 CI 拦下并关闭）

- 修改 `scripts/`、`templates/`、`references/`、`SKILL.md` 等**核心流程与产物清单**
- 修改 `package.json` 的 `version` 或其它发布元数据
- 删除任何既有产物、功能或文档结论
- 改动 `.github/` 下的 CI 与仓库配置

> 需要改核心能力，请先开 issue 说明目的，由维护者实现或授权后再提 PR。

## commit 消息规范

主题行格式：`type(scope): 一句话中文摘要`，其中 `type` ∈ `feat|fix|refactor|docs|chore|test|perf|build|ci|style`。

正文建议写清两件事：

```
**主要做了哪些事：**
- ...

**为什么要这样做：**
...
```

## PR 流程

1. fork 后从最新 `main` 开分支
2. 只做插件/示例新增，按上面规范写 commit
3. 提 PR，填完整模板里的合规确认
4. 必须由维护者 approve 才能合入；CI 未过或不合规会被关闭

谢谢配合。
