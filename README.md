# Linux 小径 · Linux Trail Lab

**[在线体验](https://kryiyi-lab.github.io/linux-trail-lab/)** · [从 Linux 基础开始](https://kryiyi-lab.github.io/linux-trail-lab/basic.html) · [直接挑战第 7 张工单](https://kryiyi-lab.github.io/linux-trail-lab/?case=7)

[![测试与部署](https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

在浏览器里练习 Linux 排障、运维自动化和 Web 安全防护。打开工单，在模拟终端中查日志、核对指标、选择处置方案，再用恢复后的数据验证判断。无需登录、安装软件或准备服务器。

## 试一张工单：6 个 Pod 都在运行，为什么只有 2 个能接单？

午餐高峰前，订单服务刚完成一轮滚动更新。看板上所有 Pod 的状态都是 `Running`，网关可用后端却只剩两个。发布平台已经暂停放量，你会先查什么？

打开[订单服务工单](https://kryiyi-lab.github.io/linux-trail-lab/?case=7)，在**网页中的终端**逐条执行：

```bash
kubectl get pods
kubectl describe pod orders-c
cat ~/incident/release.diff
```

先对照 `READY` 和 `STATUS` 两列，再查看探针事件。试着解释为什么没有重启的容器也可能接不到流量，以及你会用哪两项指标判断服务已经恢复。

<details>
<summary>查看排查思路</summary>

输出中有 4 个 Pod 显示 `0/1`。它们的容器仍在运行，但尚未就绪。`orders-c` 的就绪探针收到了 HTTP 404，说明服务回应了请求。对照 `release.diff` 可见，探针仍请求 `/health`，新版本却在 `/ready` 提供就绪检查。

修复后，除了确认 6 个 Pod 都显示 `1/1`，还要核对网关的可用后端数是否恢复到 6。

</details>

## 选择练习

| 入口 | 练习内容 |
| --- | --- |
| [Linux 基础](https://kryiyi-lab.github.io/linux-trail-lab/basic.html) | 12 关，练习目录切换、文件操作与文本处理 |
| [生产值班](https://kryiyi-lab.github.io/linux-trail-lab/#lab) | 20 张模拟工单，覆盖容器、网络、存储、发布、数据与 Web 防护 |
| [脚本工坊](https://kryiyi-lab.github.io/linux-trail-lab/#code) | 4 道 Bash 题、20 组测试，另有可下载的 Python 练习 |
| [容量推演](https://kryiyi-lab.github.io/linux-trail-lab/#sim) | 通过 3 个交互模型比较吞吐、成本和数据保护要求 |
| [学习复盘](https://kryiyi-lab.github.io/linux-trail-lab/#stats) | 分别查看跟练与独立考核记录，导出 Markdown 报告 |

第一次值班可以跟着分步提示收集证据。第二次切换到**独立考核**，隐藏提示，尝试自己说明故障影响、处置依据和验收标准。

> 终端使用虚拟文件系统，支持部分 Bash 语法。服务、集群和监控数据来自模拟场景。请勿输入真实凭据或客户数据。进度、答案和草稿保存在当前浏览器中，换设备、浏览器或域名后不会自动同步。

## 本地开发

想修改课程或调试终端时，在 Linux、macOS 或 WSL 中准备好 Git 和 Python 3.7+，然后执行以下命令。仓库已包含浏览器依赖，启动网站无需安装 Node.js。

```bash
git clone https://github.com/kryiyi-lab/linux-trail-lab.git
cd linux-trail-lab
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在本机浏览器打开 <http://127.0.0.1:8000/>，在终端按 `Ctrl+C` 停止服务。如果端口已被占用，把命令和网址中的 `8000` 同时换成 `18080`。请通过 HTTP 访问，直接双击 HTML 文件可能导致浏览器拦截 ES 模块或 Web Worker。

### 测试与部署

使用 Node.js 22 或更高版本，在项目根目录运行回归测试：

```bash
npm test
```

仅当需要重新打包浏览器终端依赖时，执行以下命令：

```bash
npm ci --ignore-scripts
npm run build:vendor
npm test
```

每次推送到 `main`，[GitHub Actions](.github/workflows/pages.yml) 都会运行测试。测试通过后，工作流将 `dist/` 发布到 GitHub Pages。可在[部署记录](https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml)查看每次运行结果。

### 参与贡献

| 想修改的内容 | 从这里开始 |
| --- | --- |
| 工单、场景与提示 | [cases.js](dist/cases.js)、[scenarios.js](dist/scenarios.js)、[coach.js](dist/coach.js) |
| 模拟终端与证据判定 | [terminal.js](dist/terminal.js)、[engine.js](dist/engine.js) |
| 脚本题与判题逻辑 | [problems.js](dist/problems.js)、[grade.js](dist/grade.js) |
| 容量模型 | [simulator.js](dist/simulator.js) |

欢迎提交修复或新练习。新增工单请使用合成数据，在 [tests/](tests/) 补充测试，并在 PR 中说明如何复现问题、如何验证结果。

## 许可证

原创代码和课程采用 [MIT 许可证](LICENSE)。[just-bash](https://github.com/vercel-labs/just-bash) 等第三方组件保留[各自的许可与声明](dist/vendor/LICENSE.txt)。
