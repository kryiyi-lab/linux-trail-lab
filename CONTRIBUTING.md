# <img src="docs/images/logo.svg" alt="" width="32"> 参与 Linux 小径

[返回项目首页](README.md) · [English](#english)

欢迎改进工单、提示、命令体验和自动化测试。只想反馈问题时，可以直接[新建 Issue](https://github.com/kryiyi-lab/linux-trail-lab/issues/new)，写明题号、复现步骤、预期与实际结果，以及浏览器版本。请使用合成数据，移除真实主机名、客户信息和凭据。

## 第一次贡献

例如，你发现一种等价的排查命令有正确的输出，却没有被记录为证据。

1. 在[在线课堂](https://kryiyi-lab.github.io/linux-trail-lab/)确认题号和阶段，用最短的命令复现。
2. Fork 仓库，克隆自己的副本，新建分支。按[本地开发说明](README.md#本地开发)启动网页。
3. 在下表中找到对应测试，补充一条应当命中的命令和一条不应命中的对照。检查输出和证据判定两项，避免仅凭关键词判定通过。
4. 修改逻辑后，使用 Node.js 22+ 在仓库根目录执行 `npm test`，再在浏览器中重试这道题。
5. 向上游 `main` 提交 PR，说明题号、修改原因、验证步骤和结果。涉及界面改动时请附截图。

## 代码导航

| 模块 | 源码 | 测试 |
| --- | --- | --- |
| 基础工单与取证 | [cases.js](dist/cases.js) · [engine.js](dist/engine.js) | [terminal.mjs](tests/terminal.mjs) |
| 进阶工单与提示 | [scenarios.js](dist/scenarios.js) · [coach.js](dist/coach.js) · [brief.js](dist/brief.js) | [advanced.mjs](tests/advanced.mjs) |
| 命令输入与补全 | [terminal.js](dist/terminal.js) · [completion.js](dist/completion.js) | [completion.mjs](tests/completion.mjs) |
| 自由终端与文件存储 | [playground.js](dist/playground.js) · [sandbox.js](dist/sandbox.js) · [sandbox-worker.js](dist/sandbox-worker.js) · [readline.js](dist/readline.js) · [play-editor.js](dist/play-editor.js) | [playground.mjs](tests/playground.mjs) |
| 脚本与判题 | [problems.js](dist/problems.js) · [grade.js](dist/grade.js) | [grade.mjs](tests/grade.mjs) |
| 容量模型 | [simulator.js](dist/simulator.js) | [simulation.mjs](tests/simulation.mjs) |
| 值班手册与记录迁移 | [handbook.js](dist/handbook.js) · [command-cards.js](dist/command-cards.js) · [field-data.js](dist/field-data.js) · [backup.js](dist/backup.js) | [handbook.mjs](tests/handbook.mjs) |
| 选题与进度 | [course.js](dist/course.js) · [progress.js](dist/progress.js) | [entry.mjs](tests/entry.mjs) |

新增工单时，先描述业务影响，再提供可核对的日志或指标、候选操作、回退条件与恢复快照。保留已有工单的编号，避免打乱分享链接与本地记录。检查课程分组、题数、提示和复盘能否对应。

修改命令示例后，运行 `node scripts/command-guide.mjs` 同步生成 [GitHub 速查表](docs/commands.md)。保留已有命令 ID 和工单顺序，确保旧链接和收藏仍然有效。

常规测试直接使用仓库中已经打包的依赖。仅当调整终端依赖时，才需在根目录重建浏览器包，并核对[第三方许可](dist/vendor/LICENSE.txt)。

```bash
npm ci --ignore-scripts
npm run build:vendor
npm test
```

## English

[Project overview](README_EN.md) · [Open an issue](https://github.com/kryiyi-lab/linux-trail-lab/issues/new)

Include the case number, a minimal reproduction, expected and actual results, and the browser version. Use synthetic data. Remove real hostnames, personal data and credentials from logs and screenshots.

1. Fork the repository, clone your fork and create a branch. Follow the [local setup](README_EN.md#run-locally).
2. Use the [source and test table](#代码导航) to find the relevant files. For evidence checks, include both a valid alternative command and a negative example.
3. Run `npm test` with Node.js 22+ and repeat the exercise in the browser. Only rebuild the vendor bundle when changing terminal dependencies, using the three commands above.
4. Submit a pull request against `main`. Describe the change, how you verified it and any visible differences. Include screenshots for UI changes.

For new incidents, describe user impact, evidence, remediation choices, rollback criteria and recovery data. Keep existing incident numbers stable so shared links and saved progress still work.
