# 插件扩展点

外部贡献只允许在本目录（`plugins/`）以及 `examples/`、`docs/` 下**新增**内容。

## 约定

- 每个插件一个独立子目录：`plugins/<plugin-name>/`
- 插件自带 `README.md`，写清：做什么、怎么用、依赖什么
- 不得修改 `scripts/`、`templates/`、`references/`、`SKILL.md`、`package.json`、`.github/` 等核心文件
- 核心能力需要扩展时，先开 issue 说明，由维护者实现或在核心侧提供挂载点

## 为什么

主流程、产物清单与版本号由维护者统一维护，避免外部改动把既有功能覆盖或把版本号带偏。PR Guard 会对越界改动直接拦截。
