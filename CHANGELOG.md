# Changelog

## [0.2.0](https://github.com/gpboyer2/feature-architecture-design/compare/feature-architecture-design-v0.1.0...feature-architecture-design-v0.2.0) (2026-12-09)


### Features

* **artifacts:** 恢复五件套，加回技术实现链路图 tech-pipeline ([982f05c](https://github.com/gpboyer2/feature-architecture-design/commit/982f05cf14fb34b0fb751059ab3f33a480945405))
* **examples:** 订单支付最小示例，期望产物自带证据包且能过自己的体检 ([51d1bb7](https://github.com/gpboyer2/feature-architecture-design/commit/51d1bb7e8ea998ebd284780a56de55e2cf7a34b7))
* **guard:** 合并前硬门禁：拦版本号/删文件/产物缩水，并自动贴变更摘要 ([f6d5f1c](https://github.com/gpboyer2/feature-architecture-design/commit/f6d5f1caa0f299546e5adcb2613fc8c323a7c340))
* **guard:** 补齐硬门禁脚本与工作流 ([e9b6e8d](https://github.com/gpboyer2/feature-architecture-design/commit/e9b6e8d687a105369b2e3c673dcff09ddd11774b))
* **scripts:** 四件套的取证、体检、渲染与整链路自检五个零依赖脚本 ([3910f5f](https://github.com/gpboyer2/feature-architecture-design/commit/3910f5f1b4c87885c62f25d9c5bb2df2d069bdb8))
* **serve:** 交互模式下点图例或节点，右侧抽屉给出接口、数据库表与技术栈 ([d145ed6](https://github.com/gpboyer2/feature-architecture-design/commit/d145ed6cd0f0805352681e35c838d994f1a24e5c))
* **serve:** 产物可单页打开与抽屉清单化 ([253d859](https://github.com/gpboyer2/feature-architecture-design/commit/253d85994fde2a0b5f75c34c5cb06dc6bb8a5ad7))
* **serve:** 标题旁显示版本与历史，点空白处抽屉自动收起 ([93b9eb6](https://github.com/gpboyer2/feature-architecture-design/commit/93b9eb634d8f02f54680fe7fab73397b7789f319))
* **serve:** 没绑定的形状在页面上打橙色虚线，面板头报"几个没交代" ([273ab3a](https://github.com/gpboyer2/feature-architecture-design/commit/273ab3a71d47a3a31c13781c36f2287ec3d45306))
* **skill:** 引入 [@note](https://github.com/note) 形状说明、抽屉解释、单页打开与 CI 门禁 ([aedc2ac](https://github.com/gpboyer2/feature-architecture-design/commit/aedc2acdb671f99a0d5500cfa9ac967781ba791d))
* **templates,references:** 四类产物模板与逐条验收标准 ([d16dd83](https://github.com/gpboyer2/feature-architecture-design/commit/d16dd83b60cb45fa138ab1f799aef62f6ca4711d))
* **trigger:** 新增「架构」「流程图」必查触发档位 L1.5 ([5a8c98b](https://github.com/gpboyer2/feature-architecture-design/commit/5a8c98bf9f6efe81558254532e5d35e35eefb264))
* **validate:** 形状绑定从"建议"升级成硬门禁，缺一个就 FAIL ([6dcf60a](https://github.com/gpboyer2/feature-architecture-design/commit/6dcf60a3f9c7ffcd4e72f28339e4cffe84db8121))
* 新增第五件产物「技术实现链路图」 ([18640e2](https://github.com/gpboyer2/feature-architecture-design/commit/18640e23f99c750aaeb8fc68c75824640fa28fba))
* 绑定按正推反推分级，产物加年月日时分秒版本号 ([fbd8169](https://github.com/gpboyer2/feature-architecture-design/commit/fbd8169ac3a2451162456333aa06e32c6b3d769e))


### Bug Fixes

* **serve:** 单页内容区不再出现内滚动条 ([0c443e2](https://github.com/gpboyer2/feature-architecture-design/commit/0c443e2f304b6d2e5cf595c7c67626096f095903))
* **serve:** 局域网分享防呆：默认回环时横幅提示，换绑请求不再被静默复用 ([5fb8b95](https://github.com/gpboyer2/feature-architecture-design/commit/5fb8b9584b6c8b9a127b6332abef76fd7654c33b))
* **serve:** 抽屉改为跟着具体那一个形状走，不再汇总同类，并补上关键函数 ([1fc150c](https://github.com/gpboyer2/feature-architecture-design/commit/1fc150c670be4f67269aada9f4dd99d113531d5d))
* **validate,selftest:** 拦住图类型行与首节点挤在一行，并给绑定接口加可追溯校验 ([1518805](https://github.com/gpboyer2/feature-architecture-design/commit/15188057592a159ef324de9ebaab329aa1b8e9fe))
* 示例补上第五件产物，修形状解析器误判 ([08ffb44](https://github.com/gpboyer2/feature-architecture-design/commit/08ffb44f0227222cfbd4298b37e010a4881deb13))
