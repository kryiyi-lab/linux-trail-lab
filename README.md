# Linux 小径 · Linux Trail Lab

[在线练习](https://linux-trail-lab.tangydell2048.chatgpt.site/) · [基础课](https://linux-trail-lab.tangydell2048.chatgpt.site/basic.html) · [脚本工坊](https://linux-trail-lab.tangydell2048.chatgpt.site/#code) · [容量推演](https://linux-trail-lab.tangydell2048.chatgpt.site/#sim)

一个中文互动课堂，面向学习 Linux、运维开发、站点可靠性工程和 Web 安全防护的同学。浏览器提供模拟终端、虚拟文件系统、工单数据和脚本测试，无需连接真实服务器。

## 从一张工单开始

[第 7 关](https://linux-trail-lab.tangydell2048.chatgpt.site/?case=7) 里，订单服务的 6 个 Pod 都在运行，可用后端只剩 2 个。试着在站内终端分别查看运行状态和就绪状态。

```bash
kubectl get pods
kubectl describe pod orders-c
ls ~/incident
```

收集证据后，计算受影响的副本数，选择变更，再对照验收数据复盘。打开独立考核可以隐藏分步提示。

## 训练内容

| 模块 | 练习 |
| --- | --- |
| 基础课 | 12 关，涵盖目录、文件和文本处理 |
| 生产值班 | 20 张模拟工单，涵盖容器、网络、存储、数据、发布和 Web 防护 |
| 自动化 | 4 道 Bash 题，共 20 组测试，可下载 Python 练习 |
| 容量推演 | 3 组交互模型，比较吞吐、成本与数据保护要求 |
| 能力复盘 | 跟练和独立考核分别记录，可导出 Markdown |

## 本地运行

在项目根目录执行下列命令，浏览器打开 <http://127.0.0.1:8000/>。使用 HTTP 才能正常加载 ES 模块和 Web Worker。

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

也可将 `dist/` 的内容部署到静态托管服务，确保 JavaScript 以正确的 MIME 类型提供。浏览器需要支持模块化 Web Worker。

## 测试与开发

使用 Node.js 22 或更新版本。常规测试直接读取仓库里已经打包的浏览器依赖。

```bash
npm test
```

仅在需要重新生成终端依赖时安装开发依赖并执行构建。

```bash
npm ci --ignore-scripts
npm run build:vendor
npm test
```

- 经典工单与提示在 `dist/cases.js` 和 `dist/coach.js`。
- 进阶场景在 `dist/scenarios.js`，终端模拟与证据判定在 `dist/engine.js`。
- 脚本题与判题逻辑在 `dist/problems.js` 和 `dist/grade.js`。
- 容量模型在 `dist/simulator.js`，回归测试在 `tests/`。
- 欢迎提交修复或新题。请使用合成样本，并补充正常、边界和错误路径的测试。

## 使用边界与许可

终端在浏览器中解释部分 Bash 语法，系统服务和监控由练习快照模拟。请勿粘贴生产凭据、用户数据或未经检查的脚本。进度、答案与代码草稿保留在当前浏览器的本地存储，导出前请检查内容。

本项目原创代码和课程采用 [MIT 许可证](LICENSE)。第三方组件（包括 [just-bash](https://github.com/vercel-labs/just-bash)）保留[各自的许可与声明](dist/vendor/LICENSE.txt)。外部文档链接对应内容的权利归原作者所有。
