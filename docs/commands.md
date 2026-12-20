# Linux 命令速查 · 36 个值班示例

[在线搜索](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/commands) · [按故障找命令](https://kryiyi-lab.github.io/linux-trail-lab/#handbook) · [每日一练](https://kryiyi-lab.github.io/linux-trail-lab/#handbook/daily)

示例使用 Linux 小径的模拟服务与样本文件。点击「去练习」可打开预填命令的自由终端，按 Enter 才会运行。

**磁盘与资源**　[`df`](#df) · [`du`](#du) · [`free`](#free) · [`uptime`](#uptime) · [`nproc`](#nproc) · [`vmstat`](#vmstat) · [`iostat`](#iostat) · [`lsblk`](#lsblk)

**文件与权限**　[`pwd`](#pwd) · [`ls`](#ls) · [`stat`](#stat) · [`id`](#id) · [`find`](#find) · [`tree`](#tree) · [`cat`](#cat)

**日志与统计**　[`head`](#head) · [`tail`](#tail) · [`grep`](#grep) · [`awk`](#awk) · [`sort`](#sort) · [`uniq`](#uniq) · [`wc`](#wc) · [`sed`](#sed) · [`cut`](#cut)

**服务与网络**　[`ps`](#ps) · [`systemctl`](#systemctl) · [`journalctl`](#journalctl) · [`ss`](#ss) · [`curl`](#curl) · [`ip`](#ip) · [`docker`](#docker)

**脚本与环境**　[`bash`](#bash) · [`pipefail`](#pipefail) · [`date`](#date) · [`uname`](#uname) · [`which`](#which)

## 磁盘与资源

### df

**分区还有多少空间**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/df)

```bash
df -h /
```

-h 让容量带上易读单位。/ 只查根目录所在的文件系统。

先核对 Mounted on，再看 Avail 和 Use%。还有空间却创建不了文件时，再看 df -i / 的 inode 使用率。

### du

**逐层找出大目录**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/du)

```bash
du -xh --max-depth=1 /var | sort -hr
```

-x 不跨文件系统，--max-depth=1 只展示下一层。sort -hr 按容量从大到小排。

/var 已包含子目录，用量不能重复相加。对准最大的子目录继续查，先确认归档策略再做清理。

### free

**判断内存还有多少余量**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/free)

```bash
free -h
```

-h 自动选择容量单位。Mem 行描述物理内存，Swap 行描述交换空间。

看 available 估算应用还能获得多少内存。Linux 会利用空闲内存做缓存，free 很小也可能很正常。

### uptime

**看负载是突增还是持续升高**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/uptime)

```bash
uptime
```

load average 后三个数依次对应过去 1、5、15 分钟。

结合 nproc 读负载。阻塞等待 I/O 的任务也会影响平均负载，不能把它直接当成 CPU 百分比。

### nproc

**核对可用处理器数量**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/nproc)

```bash
nproc
```

默认输出当前进程可用的处理器数量。

结合 CPU 利用率、运行队列和容器配额一起判断。不能仅凭核数推断每秒能处理多少请求。

### vmstat

**区分等 CPU 和等 I/O**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/vmstat)

```bash
vmstat 1 2
```

每秒采一次，共两次。真实主机上的第一行通常是开机以来的统计，优先看后续采样。

r 是可运行任务数，b 是阻塞任务数，wa 表示 CPU 等 I/O 的时间占比。结合 iostat 找设备。本站显示静态样本。

### iostat

**找出响应变慢的磁盘**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/iostat)

```bash
iostat -xz 1 2
```

-x 展开设备指标，-z 略过没有活动的设备。1 2 表示采样间隔和次数。

先找 await 与队列同时升高的设备。并行设备即使 %util 很高也未必饱和，还要对比延迟基线。本站显示静态样本。

### lsblk

**把挂载点对应到磁盘**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/lsblk)

```bash
lsblk
```

树形缩进表示磁盘和分区之间的关系，MOUNTPOINT 给出挂载位置。

先用 df 看文件系统，再用 lsblk 找块设备。不要把整块盘和其中的分区加在一起。

## 文件与权限

### pwd

**确认脚本在哪个目录执行**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/pwd)

```bash
pwd
```

输出当前工作目录的完整路径。

相对路径都从这里开始解析。手动执行成功、定时任务失败时，先比较工作目录。

### ls

**按大小列出文件并查看属主**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/ls)

```bash
ls -lhS ~/scripts
```

-l 显示权限和属主，-h 使用易读单位，-S 按大小降序排列。

权限串第一个字符标识类型，后面三组对应属主、属组和其他人。目录项的大小不等于目录内文件总量。

### stat

**核对权限位和修改时间**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/stat)

```bash
stat ~/scripts/status.sh
```

直接传入文件路径，查看 Access、Modify 等元数据。

0755 指属主可读写执行，组和其他人可读执行。文件可读还要求运行账号可穿过路径中的父目录。

### id

**核对当前账号及用户组**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/id)

```bash
id
```

uid 是用户编号，gid 是主组编号，groups 还会列出附加组。

当前 Shell 和服务可能使用不同身份。排查服务读不到配置时，再核对服务的 User 和 Group。

### find

**按文件名筛选日志**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/find)

```bash
find /var/log -type f -name "*.log"
```

-type f 只选普通文件。给通配符加引号，让 find 自己匹配。

没有输出也可能是起始目录不对或后缀变了。先缩小路径，避免在繁忙主机上遍历整盘。

### tree

**快速了解项目目录结构**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/tree)

```bash
tree -L 2 ~/projects
```

-L 2 最多显示两层。

适合快速定位脚本、输入和配置目录。默认通常不显示隐藏文件，也不代表拥有读取权限。

### cat

**读取短配置或样本日志**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/cat)

```bash
cat ~/projects/access.log
```

按顺序输出文件内容。这里每行依次是时间、方法、状态码、路径。

先确认每一列的语义再统计。大日志先用 head 或 tail，避免一次把所有内容刷到终端。

## 日志与统计

### head

**确认日志的字段顺序**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/head)

```bash
head -n 3 ~/projects/access.log
```

-n 3 只展示前 3 行。

检查是否有表头、分隔符和空字段。真实日志可能在一次发版后更换格式，还要对照末尾样本。

### tail

**查看最近的服务日志**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/tail)

```bash
tail -n 5 /var/log/syslog
```

-n 5 从末尾取 5 行。

先核对时间和主机，再看告警前后发生了什么。模拟文件是快照，不会持续产生新日志。

### grep

**定位返回 503 的请求**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/grep)

```bash
grep -n " 503 " ~/projects/access.log
```

-n 带上行号。两边的空格减少误匹配，精确判断状态码列可用 awk。

样本中两次 503 都落在 /pay。只看错误条数不等于错误率，还要统计同一时间窗口内的总请求数。

### awk

**按状态码统计请求量**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/awk)

```bash
awk '{print $3}' ~/projects/access.log | sort | uniq -c
```

$3 是按空白切分后的第三列。单引号让 Shell 保留 $3，再排序并计数。

左边是次数，右边是状态码。样本中 5 次请求有 2 次返回 503，所以 503 占比为 40%。

### sort

**按数值找出最大的三项**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/sort)

```bash
printf 'api 9\njob 100\nweb 30\n' | sort -k2,2nr | head -n 3
```

-k2,2 只以第二列为键，n 按数字比较，r 倒序。

最大值应是 100。去掉 n 再观察顺序，字符串排序会把首字符 9 排到 1 前。

### uniq

**统计每条路径的访问次数**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/uniq)

```bash
awk '{print $4}' ~/projects/access.log | sort | uniq -c | sort -nr
```

uniq -c 合并相邻的相同行并计数，最后按次数倒序排列。

少了第一次 sort，同一路径可能分散在好几段，结果里就会出现重复的路径。

### wc

**计算日志行数**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/wc)

```bash
wc -l ~/projects/access.log
```

-l 统计换行符。通过管道输入时可以省去输出中的文件名。

样本每次请求对应一行。遇到多行异常堆栈，行数就不能代表请求数了。

### sed

**打印命中行附近的上下文**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/sed)

```bash
sed -n '2,4p' ~/projects/access.log
```

-n 关闭默认打印，2,4p 输出第 2 到第 4 行，含两个端点。

先用 grep -n 获得行号再取上下文。这里并不会改写原日志。

### cut

**从固定分隔符中取列**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/cut)

```bash
cut -d: -f1 /etc/passwd
```

-d: 指定冒号为分隔符，-f1 取第一列。

适合固定格式。若字段之间有不定数量的空格，用 awk 更稳妥。

## 服务与网络

### ps

**核对进程及启动参数**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/ps)

```bash
ps aux | grep nginx
```

a、u、x 组合展示进程、账号和资源信息，再按服务名筛选。

进程存在只说明还活着。还需要确认端口、健康检查和真实业务链路。

### systemctl

**检查服务实时状态**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/systemctl)

```bash
systemctl status nginx
```

status 展示单元状态。is-active 更适合脚本按退出码判断。

enabled 表示配置了开机启动。看 Active 才知道当前状态，失败时用 journalctl 查看退出前的错误。

### journalctl

**只看本次启动的服务日志**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/journalctl)

```bash
journalctl -u nginx -b -n 5
```

-u 选单元，-b 限本次启动，-n 5 取末尾 5 条。

先找最早出现的根因，再看后续重试。只有启动成功日志也不能证明业务路径正常。

### ss

**确认本机监听端口和进程**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/ss)

```bash
ss -lntp
```

-l 只列监听，-n 显示数字端口，-t 选 TCP，-p 显示权限允许查看的进程。

对照服务配置中的地址和端口。127.0.0.1 仅接受本机连接，监听成功仍需应用层验收。

### curl

**查看模拟网关的健康响应**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/curl)

```bash
curl -i http://localhost/pay/health
```

-i 把 HTTP 响应头和正文一起显示。这里的 localhost 指模拟网关。

核对状态码和正文。一个健康检查返回 200 不能证明所有业务已恢复，仍需核对用户路径和错误率。

### ip

**检查本机的默认路由**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/ip)

```bash
ip route
```

route 展示路由表。default 表示没有更具体匹配时的默认路径。

via 表示下一跳，dev 表示出口接口。有默认路由不代表域名解析或应用一定正常。

### docker

**查看包含已退出容器的列表**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/docker)

```bash
docker ps -a
```

-a 把停止的容器也列出来。

重点看 STATUS 以及退出时间。退出码 137 可能来自强制终止，需再结合 OOMKilled 和内存限制。

## 脚本与环境

### bash

**运行状态码统计脚本**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/bash)

```bash
bash ~/scripts/status.sh
```

bash 读取脚本，在子 Shell 中运行。~ 展开为家目录。

把输出和原始日志核对。可用 nano ~/scripts/status.sh 改成按路径统计，再运行一遍。

### pipefail

**识别管道中被忽略的失败**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/pipefail)

```bash
(set -o pipefail; false | true; echo $?)
```

括号把选项限制在子 Shell 内。$? 是上一条管道的退出码。

应输出 1。开启 pipefail 后取最右侧非零退出码，备份脚本还需要验证产物和恢复流程。

### date

**用统一时区记录故障时间**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/date)

```bash
date -u '+%Y-%m-%d %H:%M:%S UTC'
```

-u 采用 UTC。%m 表示月，%M 表示分钟。

跨地区核对日志时，先把时区、日期和时间窗口对齐，再判断异常发生顺序。

### uname

**确认内核版本**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/uname)

```bash
uname -r
```

-r 只显示内核发行号，-a 展示更完整的信息。

内核号与 Ubuntu 发行版版本不同。查看发行版可读 /etc/os-release。本站返回模拟环境信息。

### which

**确认命令从哪里加载**　[去练习](https://kryiyi-lab.github.io/linux-trail-lab/playground.html#cmd/which)

```bash
which bash
```

在 PATH 中寻找命令对应的可执行文件。

交互终端与服务的 PATH 可能不同。对 Shell 内建命令或别名，可再用 type 判断。
