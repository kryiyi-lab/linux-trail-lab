[![Linux 小径 · Linux Trail Lab](docs/images/banner.svg)](https://kryiyi-lab.github.io/linux-trail-lab/)

<p align="center"><strong>简体中文</strong> · <a href="README_EN.md">English</a></p>

<h1 align="center">Linux 小径 · 在浏览器里练习值班排障</h1>

<p align="center">
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/"><img src="docs/images/open-zh.svg" width="184" alt="在线体验"></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/"><strong>https://kryiyi-lab.github.io/linux-trail-lab/</strong></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/playground.html"><strong>直接打开自由终端 ↗</strong></a>　·　无需注册或安装<br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/?lang=en">Open in English ↗</a>　·　点击页面顶部的 <strong>EN / 中文</strong> 即可切换语言，浏览器会记住你的选择。
</p>

<p align="center">
  <a href="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml"><img alt="测试与部署" src="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/License-MIT-267354"></a>
</p>

[**值班手册**](https://kryiyi-lab.github.io/linux-trail-lab/#handbook)　·　[36 条 Linux 命令速查](docs/commands.md)　·　[每日一练](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/daily)　·　[面试自测](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/interview)　·　[我的收藏与错题](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/saved)

**凌晨 02:14，订单库所在的根分区已用 98%。你敢直接删掉最大的日志吗？**

打开[第 1 张工单](https://kryiyi-lab.github.io/linux-trail-lab/?case=1)，在模拟终端里输入 `df -h /`。你需要找出哪些文件占用了空间，确认哪些可以安全移走，最后核对磁盘用量和订单写入是否恢复。整个过程在浏览器内完成。

[![第 1 题终端实录。依次检查分区、目录和日志，按策略移走已校验的归档副本，再次检查，使用率从 98% 降至 63%](docs/images/disk.gif)](https://kryiyi-lab.github.io/linux-trail-lab/?case=1)

[接着做第二阶段 · 日志轮转与告警](https://kryiyi-lab.github.io/linux-trail-lab/#rotation)。先查明为什么定时器执行成功却没有及时轮转，再编写 logrotate 策略和 systemd 定时器配置，对比 24 小时的日志增长。配置两条 Prometheus 告警，模拟失败与恢复，最后导出 Markdown 复盘。所有变更只作用于浏览器演练，配置校验仅覆盖本题涉及的指令。

## 学习账号

[使用 GitHub 登录](https://kryiyi-lab.github.io/linux-trail-lab/?account=login) 后可在不同设备上继续学习。也可以直接以游客身份完成全部课程。游客记录默认留在本机，首次授权时自动创建学习账号，仅在云端为空时才会询问是否复制本机学习记录。同一浏览器会记住登录，共享设备上请用完退出。登录后「我的练习」自动展示已保存的工单、证据、回答、基础课和脚本记录。可选「补入游客记录」找回本机练习。[账号与同步说明](docs/accounts.md)

## 从哪里开始

| 想练什么 | 打开练习 | 试着回答 |
| --- | --- | --- |
| Linux 命令入门 | [12 关基础课](https://kryiyi-lab.github.io/linux-trail-lab/basic.html) | 怎样从文件中筛出符合条件的行？ |
| 自由练习 | [独立终端](https://kryiyi-lab.github.io/linux-trail-lab/playground.html) | 怎样用一条管道统计日志里每种 HTTP 状态码的次数？ |
| 运维与 SRE 值班 | [20 张模拟工单](https://kryiyi-lab.github.io/linux-trail-lab/#lab) | Nginx 报 502 时，怎么判断上游服务是否在监听正确的端口？ |
| Bash 自动化 | [4 道脚本题 · 20 组测试](https://kryiyi-lab.github.io/linux-trail-lab/#code) | 新版没有收到请求，脚本该放行还是报告样本不足？ |
| 容量规划 | [3 个交互模型](https://kryiyi-lab.github.io/linux-trail-lab/#sim) | 加了应用副本，支付服务为什么仍然过载？ |
| Web 安全防护 | [从第 15 题开始](https://kryiyi-lab.github.io/linux-trail-lab/?case=15) | 修复授权回归后，怎样同时验证允许与拒绝两类请求？ |
| 面试与复盘 | [练习记录与 Markdown 导出](https://kryiyi-lab.github.io/linux-trail-lab/#stats) | 哪条证据支持你的判断？什么情况下应该回退？ |

初次练习可以点击「查什么」「拆参数」「看示例」。再次挑战时，在取证前开启**独立考核**。脚本工坊还提供 Python 练习包，可下载到本地练习相同的需求。

| [值班实战](https://kryiyi-lab.github.io/linux-trail-lab/?case=7) | [脚本工坊](https://kryiyi-lab.github.io/linux-trail-lab/#code) | [容量推演](https://kryiyi-lab.github.io/linux-trail-lab/#sim) |
| :---: | :---: | :---: |
| [![Kubernetes 就绪探针工单](docs/images/on-call.png)](docs/images/on-call.png) | [![灰度发布门禁脚本编辑器](docs/images/scripts.png)](docs/images/scripts.png) | [![调节应用副本和重试预算](docs/images/capacity.png)](docs/images/capacity.png) |

## 值班手册 · 遇到问题时，从现象开始查

- **值班排障**　打开[网关 502](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/cases/2)，从错误日志到实际监听地址，逐步核对命令、输出和判断依据。20 份手册都能跳转到对应工单。
- **命令速查**　搜「端口」或 [awk](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/commands/awk)，点击「带到自由终端」，确认命令后按 Enter。也可以直接在 GitHub 查阅[命令速查表](docs/commands.md)。
- **每日一练**　[20 道值班判断题](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/daily)按本地日期轮换。每天保留首次回答，答错可以重练。试试[总吞吐有余量，Kafka 为什么还在积压？](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/quiz/13)
- **面试自测**　用 60 秒回答[就绪探针与存活探针](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/interview/7)的追问。先作答再对照，拿不准的题可以加入错题本。

[![命令速查示例，从 awk 参数解释进入自由终端练习](docs/images/handbook.png)](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/commands/awk)

手册可以导出 Markdown，也可以只导出[自己收藏的条目](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/saved)。换设备时，在[能力复盘](https://kryiyi-lab.github.io/linux-trail-lab/#stats)点「备份进度」，再在新浏览器导入 JSON。确认导入会替换当前进度，登录时也会更新云端记录，建议先备份。文件含演练命令、输出片段、脚本草稿和个人回答，请妥善保管。自由终端文件不随备份迁移。

## 自由终端 · 给访问日志做一次统计

[打开自由终端](https://kryiyi-lab.github.io/linux-trail-lab/playground.html)后，先看 5 条模拟访问记录，数一数有几次请求返回 503。再运行脚本，核对自己的答案。

```bash
cat ~/projects/access.log
bash ~/scripts/status.sh
nano ~/scripts/status.sh
```

想加点难度，可以把脚本改成按请求路径统计。用 `Ctrl+O` 保存、`Ctrl+X` 退出，再点顶部的 `+` 新建一个标签运行脚本。各标签共享文件，当前目录、变量和历史记录各自独立。按 `Tab` 补全命令、路径和常用参数，连按两次查看候选，用 `Ctrl+R` 搜索历史。

[![自由终端实景，显示模拟 Ubuntu 系统信息、命令提示符和常用快捷键](docs/images/playground.png)](https://kryiyi-lab.github.io/linux-trail-lab/playground.html)

这是浏览器里的 Ubuntu 24.04 与 WSL2 模拟环境，支持部分 Bash 语法和 Nano、Vim 基础编辑。服务和网络使用模拟数据，无法访问你的本机文件。浏览器允许存储时，刷新后保留 `/home/student` 下的文件和外观设置。清除站点数据会删除这些文件。设置里的「重置练习环境」可恢复示例文件，不影响课程进度。

## 进阶挑战 · 6 个 Pod 都在运行，为什么只有 2 个能接单？

午餐高峰前，订单服务正在滚动更新。发布平台暂停了放量。打开[第 7 张工单](https://kryiyi-lab.github.io/linux-trail-lab/?case=7)，在**网页终端**逐条执行下面的命令。先对照 `READY` 和 `STATUS`，再用事件和发布记录解释两列的差异。

```bash
kubectl get pods
kubectl describe pod orders-c
cat ~/incident/release.diff
```

<details>
<summary>展开排查思路与验收标准</summary>

4 个 Pod 显示 `Running`，但就绪状态为 `0/1`。就绪探针请求 `/health` 时收到 HTTP 404，而发布记录显示新镜像在 `/ready` 提供就绪检查。延长等待时间无法修正路径。

先在一个新副本上验证正确路径，再继续滚动更新。验收时核对 6 个副本是否全部就绪、网关是否有 6 个可用后端，以及最近 5 分钟的合成订单是否全部成功。

</details>

## 运行原理

```mermaid
flowchart LR
    UI["浏览器界面"] <-->|命令与输出| Lab["终端 Worker"]
    Lab <--> FS["just-bash · 虚拟文件系统"]
    Lab <--> Cases["工单快照与证据判定"]
    UI <-->|脚本与测试结果| Grade["判题 Worker"]
    UI <--> Storage["本地进度与草稿"]
    UI <-->|登录后| Cloud["Supabase Auth 和 PostgreSQL 行级权限"]
```

终端支持部分 Bash 语法，Docker、Kubernetes 和监控数据由练习场景模拟。命令不会提交给真实生产主机。请勿粘贴真实凭据或客户数据。游客进度保存在当前浏览器。登录后，学习快照通过 Supabase 按账号保存。自由终端文件留在本地。

## 本地开发

准备 Git 和 Python 3.7+。仓库已包含浏览器依赖，启动课堂无需 Node.js。

```bash
git clone https://github.com/kryiyi-lab/linux-trail-lab.git
cd linux-trail-lab
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在本机打开 <http://127.0.0.1:8000/>，按 `Ctrl+C` 停止服务。端口被占用时，把命令和网址中的 `8000` 同时换成 `18080`。直接双击 HTML 文件可能导致浏览器拦截模块和 Web Worker。

**测试与部署**　使用 Node.js 22+ 在项目根目录运行 `npm test`。推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 会先运行测试，通过后将 `dist/` 发布到 GitHub Pages。[查看部署记录](https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml)

## 路线图与贡献

下面是近期方向与进展，欢迎在 [Issues](https://github.com/kryiyi-lab/linux-trail-lab/issues) 提供场景或反馈。

- [ ] 为同一工单提供多组故障样本，让复练时的指标和日志发生变化。
- [ ] 给容量推演增加分区负载不均的场景，观察平均吞吐掩盖的积压。
- [x] 备份并恢复学习记录、收藏、错题和脚本草稿。

第一次贡献可以从补一条等价排查命令的测试开始。[贡献指南](CONTRIBUTING.md) 列出了代码入口、样本要求和验证步骤。

如果这些练习对你有用，可以点 **Star** 收藏。想接收版本通知，可选择 **Watch → Custom → Releases**。[查看 Star 历史](https://star-history.com/#kryiyi-lab/linux-trail-lab&Date)

## 许可证

原创代码和课程采用 [MIT 许可证](LICENSE)。[just-bash](https://github.com/vercel-labs/just-bash) 等第三方组件保留[各自的许可与声明](dist/vendor/LICENSE.txt)。
